import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'

const MODEL = 'gpt-6-luna'
const MAX_BODY = 32_000
const MAX_MESSAGES = 12
const WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 20
const rateLimit = new Map<string, { count: number; resetAt: number }>()
const promptPath = resolve(process.cwd(), 'public/santa-system-prompt.txt')

type ChatMessage = { role: 'user' | 'assistant'; content: string }

type ChatBody = { messages?: ChatMessage[]; profile?: { name?: string; age?: string } }

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function readBody(req: IncomingMessage): Promise<string> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY) throw new Error('payload_too_large')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function apiEndpoint() {
  const base = process.env.MANUS_API_URL || process.env.BUILT_IN_FORGE_API_URL
  if (!base) return null
  return `${base.replace(/\/$/, '')}/v1/chat/completions`
}

function apiKey() { return process.env.MANUS_API_KEY || process.env.BUILT_IN_FORGE_API_KEY }

function clientKey(req: IncomingMessage) {
  const forwarded = req.headers['x-forwarded-for']
  return typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress || 'unknown'
}

function isRateLimited(req: IncomingMessage) {
  const now = Date.now()
  const key = clientKey(req)
  const current = rateLimit.get(key)
  if (!current || current.resetAt <= now) { rateLimit.set(key, { count: 1, resetAt: now + WINDOW_MS }); return false }
  current.count += 1
  return current.count > MAX_REQUESTS_PER_WINDOW
}

export async function handleChat(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') { sendJson(res, 405, { error: 'method_not_allowed' }); return }
  if (isRateLimited(req)) { sendJson(res, 429, { error: 'rate_limited', message: 'A oficina precisa respirar um pouquinho antes da próxima pergunta.' }); return }
  try {
    const endpoint = apiEndpoint()
    const key = apiKey()
    if (!endpoint || !key) { sendJson(res, 503, { error: 'ai_unavailable', message: 'A IA server-side ainda não está disponível neste ambiente.' }); return }
    const body = JSON.parse(await readBody(req)) as ChatBody
    const incoming = Array.isArray(body.messages) ? body.messages : []
    const messages = incoming.filter((item) => (item?.role === 'user' || item?.role === 'assistant') && typeof item.content === 'string').slice(-MAX_MESSAGES).map((item) => ({ role: item.role, content: item.content.trim().slice(0, 900) })).filter((item) => item.content)
    if (!messages.length || messages[messages.length - 1].role !== 'user') { sendJson(res, 400, { error: 'invalid_messages' }); return }
    const prompt = await readFile(promptPath, 'utf8')
    const name = body.profile?.name?.trim().slice(0, 32)
    const age = body.profile?.age?.trim().slice(0, 2)
    const context = [name ? `A criança prefere ser chamada de ${name}.` : '', age ? `A idade informada é ${age} anos; use linguagem apropriada.` : '', 'Responda em 2 ou 3 frases curtas, em português brasileiro. Faça uma pergunta gentil quando fizer sentido. Nunca peça dados pessoais sensíveis.'] .filter(Boolean).join(' ')
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: `${prompt}\n\nContexto seguro da sessão: ${context}` }, ...messages], max_completion_tokens: 300, reasoning: { effort: 'low' } }),
      signal: AbortSignal.timeout(25_000),
    })
    const result = await upstream.json() as { error?: { message?: string }; choices?: Array<{ message?: { content?: string } }> }
    if (!upstream.ok || result.error) { sendJson(res, upstream.status || 502, { error: 'ai_request_failed', message: result.error?.message || 'A resposta da IA não ficou disponível.' }); return }
    const text = result.choices?.[0]?.message?.content?.trim()
    if (!text) { sendJson(res, 502, { error: 'empty_ai_response', message: 'A IA retornou uma resposta vazia.' }); return }
    sendJson(res, 200, { text: text.slice(0, 900), model: MODEL })
  } catch (error) {
    const message = error instanceof Error && error.message === 'payload_too_large' ? 'A mensagem ficou grande demais.' : 'Não consegui falar com a IA agora. Tente novamente.'
    sendJson(res, message === 'A mensagem ficou grande demais.' ? 413 : 500, { error: 'chat_failed', message })
  }
}

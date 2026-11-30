import type { IncomingMessage, ServerResponse } from 'node:http'

const MAX_BODY = 16 * 1024 * 1024

function sendJson(res: ServerResponse, status: number, body: Record<string, unknown>) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function readBody(req: IncomingMessage) {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY) throw new Error('payload_too_large')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}

function apiEndpoint() {
  const base = process.env.MANUS_API_URL || process.env.BUILT_IN_FORGE_API_URL
  return base ? `${base.replace(/\/$/, '')}/v1/audio/transcriptions` : null
}

function apiKey() { return process.env.MANUS_API_KEY || process.env.BUILT_IN_FORGE_API_KEY }

export async function handleTranscribe(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') { sendJson(res, 405, { error: 'method_not_allowed' }); return }
  try {
    const endpoint = apiEndpoint()
    const key = apiKey()
    const contentType = req.headers['content-type']
    if (!endpoint || !key) { sendJson(res, 503, { error: 'transcription_unavailable', message: 'A transcrição server-side não está disponível neste ambiente.' }); return }
    if (typeof contentType !== 'string' || !contentType.toLowerCase().startsWith('multipart/form-data')) { sendJson(res, 400, { error: 'invalid_audio_upload' }); return }
    const body = await readBody(req)
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': contentType },
      body,
      signal: AbortSignal.timeout(30_000),
    })
    const result = await upstream.json().catch(() => ({})) as { text?: string; error?: { message?: string }; message?: string }
    if (!upstream.ok || result.error) {
      sendJson(res, upstream.status || 502, { error: 'transcription_failed', message: result.error?.message || result.message || 'Não consegui entender o áudio.' })
      return
    }
    const text = typeof result.text === 'string' ? result.text.trim().slice(0, 900) : ''
    if (!text) { sendJson(res, 422, { error: 'empty_transcription', message: 'Não consegui entender palavras no áudio.' }); return }
    sendJson(res, 200, { text })
  } catch (error) {
    const message = error instanceof Error && error.message === 'payload_too_large' ? 'A gravação ficou grande demais.' : 'Não consegui enviar o áudio para transcrição.'
    sendJson(res, message === 'A gravação ficou grande demais.' ? 413 : 500, { error: 'transcription_failed', message })
  }
}

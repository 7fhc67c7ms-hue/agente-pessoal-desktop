import type { IncomingMessage, ServerResponse } from 'node:http'

const MAX_BODY = 8_000
const MAX_TEXT = 900
const DEFAULT_MODEL = 'gpt-4o-mini-tts'
const DEFAULT_VOICE = 'onyx'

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
  return Buffer.concat(chunks).toString('utf8')
}

function speechEndpoint() {
  const configured = process.env.MANUS_TTS_API_URL || process.env.BUILT_IN_FORGE_TTS_API_URL
  if (!configured) return null
  const base = configured.replace(/\/$/, '')
  return base.endsWith('/v1/audio/speech') ? base : `${base}/v1/audio/speech`
}

function speechKey() {
  return process.env.MANUS_TTS_API_KEY || process.env.BUILT_IN_FORGE_TTS_API_KEY
}

export async function handleSpeech(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') { sendJson(res, 405, { error: 'method_not_allowed' }); return }
  try {
    const endpoint = speechEndpoint()
    const key = speechKey()
    if (!endpoint || !key) {
      sendJson(res, 503, { error: 'tts_unavailable', message: 'A voz dedicada ainda não está configurada; usando a voz local.' })
      return
    }
    const body = JSON.parse(await readBody(req)) as { text?: unknown }
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT) : ''
    if (!text) { sendJson(res, 400, { error: 'invalid_text' }); return }
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.MANUS_TTS_MODEL || DEFAULT_MODEL,
        voice: process.env.MANUS_TTS_VOICE || DEFAULT_VOICE,
        input: text,
        instructions: 'Fale em português brasileiro, com voz masculina grave, calorosa e acolhedora, como um Papai Noel gentil.',
        response_format: 'wav',
      }),
      signal: AbortSignal.timeout(25_000),
    })
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '')
      sendJson(res, upstream.status || 502, { error: 'tts_request_failed', message: detail.slice(0, 240) || 'A voz dedicada não respondeu.' })
      return
    }
    const audio = Buffer.from(await upstream.arrayBuffer())
    if (!audio.length) { sendJson(res, 502, { error: 'empty_tts_response' }); return }
    res.statusCode = 200
    res.setHeader('content-type', upstream.headers.get('content-type') || 'audio/wav')
    res.setHeader('cache-control', 'no-store')
    res.end(audio)
  } catch (error) {
    const message = error instanceof Error && error.message === 'payload_too_large' ? 'O texto ficou grande demais.' : 'Não consegui gerar a voz dedicada.'
    sendJson(res, message === 'O texto ficou grande demais.' ? 413 : 500, { error: 'tts_failed', message })
  }
}

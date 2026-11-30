export type ConversationMessage = { role: 'user' | 'assistant'; content: string }

export async function askSanta(messages: ConversationMessage[], profile: { name?: string; age?: string }) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages, profile }),
  })
  const payload = await response.json().catch(() => ({})) as { text?: string; message?: string }
  if (!response.ok || !payload.text) throw new Error(payload.message || 'A conversa com o Papai Noel está indisponível.')
  return payload.text
}

export async function requestSantaSpeech(text: string): Promise<Blob> {
  const response = await fetch('/api/speech', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok) throw new Error('A voz dedicada não está disponível.')
  const blob = await response.blob()
  if (!blob.size || !blob.type.startsWith('audio/')) throw new Error('O áudio dedicado ficou indisponível.')
  return blob
}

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

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'talking'

export interface VoiceAdapter {
  supported: boolean
  start(onText: (text: string) => void, onEnd: () => void, onError: (message: string) => void): void
  stop(): void
}

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }

export function createSpeechAdapter(): VoiceAdapter {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
  if (!Constructor) return { supported: false, start: () => undefined, stop: () => undefined }
  let recognition: SpeechRecognitionLike | null = null
  return {
    supported: true,
    start(onText, onEnd, onError) {
      recognition = new Constructor()
      recognition.lang = 'pt-BR'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.onresult = (event) => onText(event.results[0][0].transcript)
      recognition.onend = onEnd
      recognition.onerror = () => onError('Não consegui ouvir agora. Tente novamente.')
      recognition.start()
    },
    stop() { recognition?.stop(); recognition = null },
  }
}

export function speakLocal(text: string, onStart: () => void, onEnd: () => void) {
  if (!('speechSynthesis' in window)) { onEnd(); return }
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'pt-BR'
  utterance.rate = 0.9
  utterance.pitch = 0.85
  utterance.onstart = onStart
  utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
}

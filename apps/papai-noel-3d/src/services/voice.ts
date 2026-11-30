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

export function chooseSantaVoice(): SpeechSynthesisVoice | undefined {
  if (!('speechSynthesis' in window)) return undefined
  const voices = window.speechSynthesis.getVoices()
  const brazilian = voices.filter((voice) => voice.lang.toLowerCase().startsWith('pt-br'))
  return brazilian.find((voice) => /daniel|felipe|google|brasil/i.test(voice.name)) || brazilian[0] || voices.find((voice) => voice.lang.toLowerCase().startsWith('pt'))
}

export function speakLocal(text: string, onStart: () => void, onEnd: () => void) {
  if (!('speechSynthesis' in window)) { onEnd(); return }
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'pt-BR'
  utterance.rate = 0.88
  utterance.pitch = 0.82
  const voice = chooseSantaVoice()
  if (voice) utterance.voice = voice
  utterance.onstart = onStart
  utterance.onend = onEnd
  utterance.onerror = onEnd
  window.speechSynthesis.speak(utterance)
}

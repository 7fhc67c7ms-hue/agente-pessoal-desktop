import { transcribeAudio } from './chat'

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
  onerror: ((event?: { error?: string }) => void) | null
  start: () => void
  stop: () => void
}

type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }

export function createSpeechAdapter(): VoiceAdapter {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
  let recognition: SpeechRecognitionLike | null = null
  let recorder: MediaRecorder | null = null
  let recorderStream: MediaStream | null = null
  let recorderTimer = 0
  const recorderSupported = Boolean(typeof navigator.mediaDevices?.getUserMedia === 'function' && 'MediaRecorder' in window)
  const supported = Boolean(Constructor || recorderSupported)
  const stopRecorder = () => {
    window.clearTimeout(recorderTimer)
    recorderStream?.getTracks().forEach((track) => track.stop())
    recorderStream = null
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }
  const startRecorder = (onText: (text: string) => void, onEnd: () => void, onError: (message: string) => void) => {
    if (!recorderSupported) { onError('Este navegador não oferece reconhecimento de voz.'); return }
    void navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((stream) => {
      recorderStream = stream
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((type) => MediaRecorder.isTypeSupported(type))
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      const chunks: Blob[] = []
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
      recorder.onerror = () => onError('A gravação do microfone falhou. Tente novamente.')
      recorder.onstop = async () => {
        const audio = new Blob(chunks, { type: recorder?.mimeType || mime || 'audio/webm' })
        recorder = null
        try { onText(await transcribeAudio(audio)) } catch (error) { onError(error instanceof Error ? error.message : 'Não consegui entender o áudio.') }
        onEnd()
      }
      recorder.start()
      recorderTimer = window.setTimeout(stopRecorder, 8_000)
    }).catch(() => onError('Não consegui acessar o microfone. Toque em Permitir no Safari e tente novamente.'))
  }
  return {
    supported,
    start(onText, onEnd, onError) {
      if (Constructor) {
        try {
          recognition = new Constructor()
          recognition.lang = 'pt-BR'
          recognition.continuous = false
          recognition.interimResults = false
          let nativeFailed = false
          recognition.onresult = (event) => onText(event.results[0][0].transcript)
          recognition.onend = () => { if (!nativeFailed) onEnd() }
          recognition.onerror = (event) => {
            nativeFailed = true
            recognition = null
            const error = event?.error
            if (recorderSupported) { startRecorder(onText, onEnd, onError); return }
            onError(error === 'not-allowed' || error === 'service-not-allowed' ? 'O microfone foi bloqueado. Libere o microfone nas configurações do Safari e tente novamente.' : 'Não consegui ouvir agora. Tente novamente.')
          }
          recognition.start()
          return
        } catch {
          recognition = null
        }
      }
      startRecorder(onText, onEnd, onError)
    },
    stop() { recognition?.stop(); recognition = null; stopRecorder() },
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

export function playAudioAsset(src: string, onStart: () => void, onAmplitude: (value: number) => void, onEnd: () => void) {
  const audio = new Audio(src)
  audio.preload = 'auto'
  let context: AudioContext | undefined
  let analyser: AnalyserNode | undefined
  let source: MediaElementAudioSourceNode | undefined
  let frame = 0
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    cancelAnimationFrame(frame)
    onAmplitude(0)
    context?.close().catch(() => undefined)
    onEnd()
  }
  audio.onended = finish
  audio.onerror = finish
  const sample = () => {
    if (!analyser || finished) return
    const data = new Uint8Array(analyser.fftSize)
    analyser.getByteTimeDomainData(data)
    let sum = 0
    for (const value of data) { const normalized = (value - 128) / 128; sum += normalized * normalized }
    onAmplitude(Math.min(1, Math.sqrt(sum / data.length) * 2.8))
    frame = requestAnimationFrame(sample)
  }
  const start = async () => {
    try {
      context = new AudioContext()
      analyser = context.createAnalyser()
      analyser.fftSize = 256
      source = context.createMediaElementSource(audio)
      source.connect(analyser)
      analyser.connect(context.destination)
      await context.resume()
      await audio.play()
      onStart()
      sample()
    } catch { finish() }
  }
  void start()
  return () => { audio.pause(); audio.currentTime = 0; finish() }
}

export function playAudioBlob(blob: Blob, onStart: () => void, onAmplitude: (value: number) => void, onEnd: () => void) {
  const src = URL.createObjectURL(blob)
  let stopped = false
  const stop = playAudioAsset(src, onStart, onAmplitude, () => {
    if (!stopped) { stopped = true; URL.revokeObjectURL(src) }
    onEnd()
  })
  return () => {
    if (!stopped) { stopped = true; URL.revokeObjectURL(src) }
    stop()
  }
}

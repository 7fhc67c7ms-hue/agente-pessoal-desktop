import { useEffect, useRef, useState } from 'react'
import { WorkshopScene } from './scenes/workshop'
import { askSanta, requestSantaSpeech } from './services/chat'
import { createSpeechAdapter, playAudioAsset, playAudioBlob, speakLocal, type VoiceState } from './services/voice'
import './styles/app.css'

type SantaState = 'idle' | 'greeting' | 'listening' | 'thinking' | 'talking' | 'happy' | 'surprised' | 'nod' | 'farewell'
type Profile = { name: string; age: string; memoryEnabled: boolean }
type LogEntry = { role: 'child' | 'santa'; text: string }
const greetings = ['Ho, ho, ho! Que alegria ter você aqui na minha oficina.', 'A oficina está quentinha… quer me contar uma coisa?', 'Eu estava mesmo esperando uma visita especial hoje!']
const replies = ['Que bonito! Me conta mais um pouquinho.', 'Ho, ho, ho! Isso deixou meu coração quentinho. O que mais você gosta de fazer?', 'Vou guardar essa história com carinho. Você tem alguma brincadeira favorita?', 'Que maravilha! As renas também adoram ouvir histórias assim.']
const defaultProfile: Profile = { name: '', age: '', memoryEnabled: true }

function loadProfile(): Profile {
  try { return { ...defaultProfile, ...JSON.parse(localStorage.getItem('santa-profile') || '{}') } } catch { return defaultProfile }
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<WorkshopScene | null>(null)
  const speechRef = useRef(createSpeechAdapter())
  const startedRef = useRef(false)
  const mutedRef = useRef(false)
  const autoListenRef = useRef(true)
  const assetStopRef = useRef<(() => void) | null>(null)
  const speechRequestRef = useRef(0)
  const [state, setState] = useState<SantaState>('idle')
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [autoListen, setAutoListen] = useState(true)
  const [lowEffects, setLowEffects] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profile, setProfile] = useState<Profile>(loadProfile)
  const [message, setMessage] = useState('Quando você estiver pronto, eu estou aqui.')
  const [history, setHistory] = useState<LogEntry[]>(() => { try { return JSON.parse(localStorage.getItem('santa-history') || '[]') } catch { return [] } })
  const [supported, setSupported] = useState(true)

  useEffect(() => { startedRef.current = started }, [started])
  useEffect(() => { mutedRef.current = muted }, [muted])
  useEffect(() => { autoListenRef.current = autoListen }, [autoListen])
  useEffect(() => {
    if (!canvasRef.current) return
    const scene = new WorkshopScene(canvasRef.current)
    sceneRef.current = scene
    const resize = () => scene.resize(canvasRef.current!.clientWidth, canvasRef.current!.clientHeight)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvasRef.current)
    let last = performance.now(); let frame = 0
    const loop = (now: number) => { scene.render(Math.min((now - last) / 1000, 0.05)); last = now; frame = requestAnimationFrame(loop) }
    frame = requestAnimationFrame(loop)
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); scene.renderer.dispose() }
  }, [])
  useEffect(() => { sceneRef.current?.setState(state) }, [state])
  useEffect(() => { sceneRef.current?.setLowEffects(lowEffects) }, [lowEffects])

  const addHistory = (entry: LogEntry) => {
    if (!profile.memoryEnabled) return
    setHistory((current) => { const next = [...current, entry].slice(-20); localStorage.setItem('santa-history', JSON.stringify(next)); return next })
  }
  const beginListeningAfter = () => { if (autoListenRef.current && startedRef.current) window.setTimeout(() => startListening(), 450) }
  const respond = async (reply: string) => {
    const requestId = ++speechRequestRef.current
    addHistory({ role: 'santa', text: reply }); setMessage(reply)
    if (mutedRef.current) { setState('happy'); setVoiceState('idle'); beginListeningAfter(); return }
    try {
      const blob = await requestSantaSpeech(reply)
      if (requestId !== speechRequestRef.current || mutedRef.current) return
      assetStopRef.current?.()
      assetStopRef.current = playAudioBlob(blob, () => { setState('talking'); setVoiceState('talking') }, (value) => sceneRef.current?.setMouthAmplitude(value), () => { setState('happy'); setVoiceState('idle'); beginListeningAfter() })
    } catch {
      if (requestId !== speechRequestRef.current) return
      speakLocal(reply, () => { setState('talking'); setVoiceState('talking') }, () => { setState('happy'); setVoiceState('idle'); beginListeningAfter() })
    }
  }
  const respondToChild = async (cleanText: string) => {
    const context = profile.memoryEnabled ? history.map((entry) => ({ role: entry.role === 'child' ? 'user' as const : 'assistant' as const, content: entry.text })) : []
    try {
      const reply = await askSanta([...context, { role: 'user', content: cleanText }], profile)
      respond(reply)
    } catch {
      respond(replies[Math.floor(Math.random() * replies.length)])
    }
  }
  const startListening = () => {
    if (voiceState === 'listening') { speechRef.current.stop(); setState('idle'); setVoiceState('idle'); setMessage('Parei de ouvir.'); return }
    window.speechSynthesis?.cancel()
    assetStopRef.current?.(); assetStopRef.current = null; sceneRef.current?.setMouthAmplitude(0)
    speechRef.current.stop()
    const adapter = speechRef.current
    setSupported(adapter.supported)
    if (!adapter.supported) { setState('listening'); setVoiceState('listening'); setMessage('Seu navegador não liberou o microfone automático. Tente usar o Safari atualizado.'); return }
    setState('listening'); setVoiceState('listening'); setMessage(adapter === speechRef.current && !('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window) ? 'Gravando… fale por até 8 segundos e toque novamente para parar.' : 'Estou ouvindo…')
    adapter.start((text) => {
      const cleanText = text.trim(); if (!cleanText) return
      addHistory({ role: 'child', text: cleanText }); setState('thinking'); setVoiceState('thinking'); setMessage(`Você disse: “${cleanText}”`)
      window.setTimeout(() => { void respondToChild(cleanText) }, 650)
    }, () => { setVoiceState((current) => current === 'listening' ? 'idle' : current) }, (error) => { setState('idle'); setVoiceState('idle'); setMessage(error) })
  }
  const beginGreeting = () => {
    speechRequestRef.current += 1
    setStarted(true); startedRef.current = true; setState('greeting')
    const greeting = profile.name ? `Ho, ho, ho! Olá, ${profile.name}! Que alegria falar com você.` : greetings[Math.floor(Math.random() * greetings.length)]
    addHistory({ role: 'santa', text: greeting }); setMessage(greeting)
    if (mutedRef.current) { setState('happy'); beginListeningAfter(); return }
    if (!profile.name) {
      assetStopRef.current?.()
      assetStopRef.current = playAudioAsset('/audio/santa-greeting.wav', () => { setState('talking'); setVoiceState('talking') }, (value) => sceneRef.current?.setMouthAmplitude(value), () => { setState('happy'); setVoiceState('idle'); beginListeningAfter() })
      return
    }
    speakLocal(greeting, () => { setState('talking'); setVoiceState('talking') }, () => { setState('happy'); setVoiceState('idle'); beginListeningAfter() })
  }
  const endConversation = () => { speechRequestRef.current += 1; speechRef.current.stop(); assetStopRef.current?.(); assetStopRef.current = null; window.speechSynthesis?.cancel(); sceneRef.current?.setMouthAmplitude(0); startedRef.current = false; setStarted(false); setState('farewell'); setVoiceState('idle'); const goodbye = 'Até logo, amiguinho. A oficina estará esperando por você!'; setMessage(goodbye); if (!mutedRef.current) speakLocal(goodbye, () => setState('talking'), () => setState('idle')) }
  const saveProfile = () => { localStorage.setItem('santa-profile', JSON.stringify(profile)); setProfileOpen(false); setMessage(profile.name ? `Perfeito. Vou lembrar de chamar você de ${profile.name}.` : 'Tudo bem, conversaremos sem um nome salvo.') }
  const clearHistory = () => { setHistory([]); localStorage.removeItem('santa-history'); setMessage('Prontinho. A memória local foi limpa neste dispositivo.') }
  const toggleMuted = () => { const next = !muted; setMuted(next); mutedRef.current = next; if (next) { speechRequestRef.current += 1; window.speechSynthesis?.cancel(); assetStopRef.current?.(); assetStopRef.current = null; sceneRef.current?.setMouthAmplitude(0) } }
  const statusLabel = state === 'listening' ? 'Ouvindo você' : state === 'thinking' ? 'Pensando com carinho' : state === 'talking' ? 'Falando' : state === 'happy' ? 'Feliz de te ver' : started ? 'Com você agora' : 'Prontinho para conversar'

  return <main className="app-shell">
    <section className="stage" aria-label="Oficina de Natal em 3D">
      <canvas ref={canvasRef} className="scene-canvas" /><div className="stage-vignette" />
      <header className="topbar"><div className="brand"><span className="brand-mark">✦</span><div><strong>Papai Noel</strong><small>Oficina de Natal</small></div></div><button className="icon-button" aria-label="Abrir perfil" onClick={() => setProfileOpen(true)}>⚙</button></header>
      <div className="scene-copy"><span className="eyebrow">ENCONTRO ESPECIAL</span><h1>Um cantinho<br /><em>para conversar</em></h1></div>
      <div className={`status-pill status-${state}`}><span className="status-dot" />{statusLabel}</div>
      <div className="message-card"><span className="quote-mark">“</span><p>{message}</p></div>
      <div className="controls">
        {!started ? <button className="start-button" onClick={beginGreeting}><span className="play-icon">▶</span><span><b>Começar conversa</b><small>Fale com o Papai Noel</small></span></button> : <div className="conversation-controls"><button className={`mic-button ${voiceState === 'listening' ? 'active' : ''}`} onClick={startListening} aria-label="Falar com Papai Noel"><span>●</span></button><button className="secondary-button" onClick={toggleMuted} aria-label={muted ? 'Ativar som' : 'Silenciar'}>{muted ? 'Som off' : 'Som on'}</button><button className="secondary-button end" onClick={endConversation}>Encerrar</button></div>}
        <div className="utility-row"><button onClick={() => setAutoListen(!autoListen)}>{autoListen ? 'Escuta automática on' : 'Escuta automática off'}</button><button onClick={() => setLowEffects(!lowEffects)}>{lowEffects ? 'Efeitos reduzidos' : 'Efeitos completos'}</button><button onClick={() => document.documentElement.requestFullscreen?.()}>Tela cheia</button></div>
      </div>
      <footer className="safe-note">Experiência infantil • sem anúncios • memória local opcional</footer>
    </section>
    {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><section className="profile-modal" onClick={(event) => event.stopPropagation()}><span className="eyebrow">CONFIGURAÇÃO DA FAMÍLIA</span><h2>Personalize o encontro</h2><p>Essas informações ficam apenas neste dispositivo e são opcionais.</p><label>Nome ou apelido<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Ex.: Miguel" maxLength={32} /></label><label>Idade (opcional)<input value={profile.age} onChange={(event) => setProfile({ ...profile, age: event.target.value.replace(/[^0-9]/g, '').slice(0, 2) })} inputMode="numeric" placeholder="Ex.: 7" maxLength={2} /></label><label className="switch-row"><span><b>Memória local</b><small>{history.length} registro(s) guardado(s) neste dispositivo</small></span><input type="checkbox" checked={profile.memoryEnabled} onChange={(event) => setProfile({ ...profile, memoryEnabled: event.target.checked })} /></label><button className="clear-history" onClick={clearHistory}>Limpar memória local</button><div className="modal-actions"><button className="secondary-button" onClick={() => setProfileOpen(false)}>Cancelar</button><button className="start-button compact" onClick={saveProfile}>Salvar perfil</button></div></section></div>}
    {!supported && started && <div className="browser-note">O reconhecimento automático de voz ainda não é compatível neste navegador. O cenário e a fala local continuam funcionando.</div>}
  </main>
}

export default App

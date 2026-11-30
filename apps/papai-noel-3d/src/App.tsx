import { useEffect, useRef, useState } from 'react'
import { WorkshopScene } from './scenes/workshop'
import { createSpeechAdapter, speakLocal, type VoiceState } from './services/voice'
import './styles/app.css'

type SantaState = 'idle' | 'greeting' | 'listening' | 'thinking' | 'talking' | 'happy' | 'surprised' | 'nod' | 'farewell'
const greetings = ['Ho, ho, ho! Que alegria ter você aqui na minha oficina.', 'A oficina está quentinha… quer me contar uma coisa?', 'Eu estava mesmo esperando uma visita especial hoje!']
const replies = ['Que bonito! Me conta mais um pouquinho.', 'Ho, ho, ho! Isso deixou meu coração quentinho. O que mais você gosta de fazer?', 'Vou guardar essa história com carinho. Você tem alguma brincadeira favorita?', 'Que maravilha! As renas também adoram ouvir histórias assim.']

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<WorkshopScene | null>(null)
  const speechRef = useRef(createSpeechAdapter())
  const [state, setState] = useState<SantaState>('idle')
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [lowEffects, setLowEffects] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [name, setName] = useState(() => localStorage.getItem('santa-child-name') || '')
  const [message, setMessage] = useState('Quando você estiver pronto, eu estou aqui.')
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    if (!canvasRef.current) return
    const scene = new WorkshopScene(canvasRef.current)
    sceneRef.current = scene
    const resize = () => scene.resize(canvasRef.current!.clientWidth, canvasRef.current!.clientHeight)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvasRef.current)
    let last = performance.now()
    let frame = 0
    const loop = (now: number) => { scene.render(Math.min((now - last) / 1000, 0.05)); last = now; frame = requestAnimationFrame(loop) }
    frame = requestAnimationFrame(loop)
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); scene.renderer.dispose() }
  }, [])

  useEffect(() => { sceneRef.current?.setState(state) }, [state])
  useEffect(() => { sceneRef.current?.setLowEffects(lowEffects) }, [lowEffects])

  const beginGreeting = () => {
    setStarted(true)
    setState('greeting')
    const greeting = name ? `Ho, ho, ho! Olá, ${name}! Que alegria falar com você.` : greetings[Math.floor(Math.random() * greetings.length)]
    setMessage(greeting)
    if (!muted) speakLocal(greeting, () => { setState('talking'); setVoiceState('talking') }, () => { setState('happy'); setVoiceState('idle') })
    window.setTimeout(() => { if (state !== 'talking') setState('happy') }, 1600)
  }

  const startListening = () => {
    speechRef.current.stop()
    const adapter = speechRef.current
    setSupported(adapter.supported)
    if (!adapter.supported) { setState('listening'); setVoiceState('listening'); setMessage('Seu navegador não liberou o microfone automático. Você pode falar comigo na próxima etapa.'); return }
    setState('listening'); setVoiceState('listening'); setMessage('Estou ouvindo…')
    adapter.start((text) => {
      setState('thinking'); setVoiceState('thinking'); setMessage(`Você disse: “${text}”`)
      window.setTimeout(() => {
        const reply = replies[Math.floor(Math.random() * replies.length)]
        setMessage(reply)
        if (!muted) speakLocal(reply, () => { setState('talking'); setVoiceState('talking') }, () => { setState('happy'); setVoiceState('idle') })
        else setState('happy')
      }, 700)
    }, () => { if (voiceState === 'listening') setVoiceState('idle') }, (error) => { setState('idle'); setVoiceState('idle'); setMessage(error) })
  }

  const endConversation = () => { speechRef.current.stop(); window.speechSynthesis?.cancel(); setStarted(false); setState('farewell'); setVoiceState('idle'); setMessage('Até logo, amiguinho. A oficina estará esperando por você!'); if (!muted) speakLocal('Até logo, amiguinho. A oficina estará esperando por você!', () => setState('talking'), () => setState('idle')) }
  const saveProfile = () => { localStorage.setItem('santa-child-name', name.trim()); setProfileOpen(false); setMessage(name ? `Perfeito. Vou lembrar de chamar você de ${name}.` : 'Tudo bem, conversaremos sem um nome salvo.') }
  const statusLabel = state === 'listening' ? 'Ouvindo você' : state === 'thinking' ? 'Pensando com carinho' : state === 'talking' ? 'Falando' : state === 'happy' ? 'Feliz de te ver' : started ? 'Com você agora' : 'Prontinho para conversar'

  return <main className="app-shell">
    <section className="stage" aria-label="Oficina de Natal em 3D">
      <canvas ref={canvasRef} className="scene-canvas" />
      <div className="stage-vignette" />
      <header className="topbar">
        <div className="brand"><span className="brand-mark">✦</span><div><strong>Papai Noel</strong><small>Oficina de Natal</small></div></div>
        <button className="icon-button" aria-label="Abrir perfil" onClick={() => setProfileOpen(true)}>⚙</button>
      </header>
      <div className="scene-copy"><span className="eyebrow">ENCONTRO ESPECIAL</span><h1>Um cantinho<br /><em>para conversar</em></h1></div>
      <div className={`status-pill status-${state}`}><span className="status-dot" />{statusLabel}</div>
      <div className="message-card"><span className="quote-mark">“</span><p>{message}</p></div>
      <div className="controls">
        {!started ? <button className="start-button" onClick={beginGreeting}><span className="play-icon">▶</span><span><b>Começar conversa</b><small>Fale com o Papai Noel</small></span></button> : <div className="conversation-controls"><button className={`mic-button ${voiceState === 'listening' ? 'active' : ''}`} onClick={startListening} aria-label="Falar com Papai Noel"><span>●</span></button><button className="secondary-button" onClick={() => { setMuted(!muted); window.speechSynthesis?.cancel() }} aria-label={muted ? 'Ativar som' : 'Silenciar'}>{muted ? 'Som off' : 'Som on'}</button><button className="secondary-button end" onClick={endConversation}>Encerrar</button></div>}
        <div className="utility-row"><button onClick={() => setLowEffects(!lowEffects)}>{lowEffects ? 'Efeitos reduzidos' : 'Efeitos completos'}</button><button onClick={() => document.documentElement.requestFullscreen?.()}>Tela cheia</button></div>
      </div>
      <footer className="safe-note">Experiência infantil • sem anúncios • sem pedir dados sensíveis</footer>
    </section>
    {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><section className="profile-modal" onClick={(event) => event.stopPropagation()}><span className="eyebrow">CONFIGURAÇÃO DA FAMÍLIA</span><h2>Como devo chamar a criança?</h2><p>O nome fica salvo apenas neste dispositivo e é opcional.</p><label>Nome ou apelido<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Miguel" maxLength={32} /></label><div className="modal-actions"><button className="secondary-button" onClick={() => setProfileOpen(false)}>Cancelar</button><button className="start-button compact" onClick={saveProfile}>Salvar perfil</button></div></section></div>}
    {!supported && started && <div className="browser-note">O reconhecimento automático de voz ainda não é compatível neste navegador. O cenário continua funcionando, e a integração completa de voz/IA será adicionada em uma próxima etapa.</div>}
  </main>
}

export default App

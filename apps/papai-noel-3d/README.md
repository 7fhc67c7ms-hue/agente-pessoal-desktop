# Papai Noel 3D — Assistente de Natal

Aplicativo PWA mobile-first para uma criança conversar com o Papai Noel dentro de uma oficina natalina em 3D. O cenário e o personagem são renderizados em tempo real com Three.js, sem depender de um modelo 3D de terceiros nesta base.

## Executar localmente

```bash
pnpm install
pnpm dev
```

O build de produção é validado com `pnpm build`.

## Implementado

A interface apresenta uma oficina 3D persistente com lareira, árvore iluminada, janela com neve, presentes e partículas. O enquadramento principal é um plano fechado de chamada de vídeo, com Papai Noel humanoide texturizado, iluminação quente, respiração, movimento sutil de cabeça e um celular em primeiro plano. O modelo GLB é gratuito sob CC0 e possui fallback para o personagem procedural se o carregamento falhar. Também há PWA, perfil infantil local, redução de efeitos, tela cheia, controle de som, reconhecimento nativo em português, interrupção da fala e escuta automática.

A conversa usa `POST /api/chat` no servidor. O endpoint lê o prompt separado de `public/santa-system-prompt.txt`, mantém o modelo `gpt-6-luna` apenas no backend, aplica limite de payload/contexto e rate limit simples por endereço. O teste real da rota respondeu em português com personalização de perfil, sem expor credenciais ao frontend.

A saudação inicial sem nome usa o asset [santa-greeting.wav](public/audio/santa-greeting.wav), gerado com a voz masculina Algieba em `pt-BR`. Respostas dinâmicas tentam primeiro `POST /api/speech`, que encaminha para um provedor TTS configurado apenas no servidor; quando o provedor não está disponível, o app usa automaticamente `SpeechSynthesis` local. O `AudioContext` e o `AnalyserNode` medem a amplitude do áudio dedicado e modulam a abertura da boca durante a reprodução.

## Limitações e próxima integração

O reconhecimento e a voz local dependem do navegador e do dispositivo. A integração server-side de TTS está pronta como adaptador opcional, usando `MANUS_TTS_API_URL`/`MANUS_TTS_API_KEY` ou os aliases `BUILT_IN_FORGE_TTS_API_URL`/`BUILT_IN_FORGE_TTS_API_KEY`; este runtime não fornece esses valores e o endpoint padrão respondeu 404, portanto o fallback local permanece ativo. Ainda não há timestamps de visemas fonêmicos.

A arquitetura de IA está em `docs/ai-architecture.md`, a arquitetura de áudio em `docs/audio-architecture.md` e a origem/licença do modelo em `docs/asset-sources.md`. Nenhuma chave de API deve ser colocada no frontend ou versionada.

## Arquitetura

Os contratos de voz ficam em `src/services/voice.ts`, o cliente de conversa em `src/services/chat.ts`, o handler server-side em `server/chat-handler.ts` e a cena em `src/scenes/workshop.ts`. Isso permite trocar reconhecimento, IA, síntese, memória e modelo 3D sem reescrever a interface. Assets GLB/VRM futuros devem ser adicionados apenas com licença compatível e registrados nesta documentação.

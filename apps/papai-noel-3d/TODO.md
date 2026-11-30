# TODO — Papai Noel 3D

## Etapa 1 — base visual

A oficina 3D, o personagem procedural animado, os estados visuais, a interface mobile-first, o manifesto PWA, o service worker, o prompt separado e a documentação foram implementados e validados com build.

## Etapa 2 — voz e memória local

O app usa reconhecimento nativo em `pt-BR` quando disponível e, quando ele falha no Safari/iPhone, grava até oito segundos com `MediaRecorder` e envia para `POST /api/transcribe` com `scribe_v2`. Também cancela a fala ao tocar no microfone, permite tocar novamente para parar a gravação, oferece escuta automática após a resposta, seleciona voz local em português, oferece controle de som, reduz efeitos e mantém o personagem visível. O perfil local aceita nome/apelido, idade opcional e ativação de memória. O histórico pode ser apagado explicitamente.

## Etapa 3 — IA server-side

A interface envia mensagens para `POST /api/chat` sem credenciais no frontend. O servidor lê `public/santa-system-prompt.txt`, injeta somente contexto seguro do perfil, limita payload e histórico, aplica rate limit simples e chama `gpt-6-luna` com saída curta. O fallback local permanece ativo quando a IA está indisponível. O endpoint foi testado com mensagens reais e respondeu em português.

## Etapa 4 — áudio e sincronização

### Implementado

A saudação inicial sem nome usa `public/audio/santa-greeting.wav`, gerado com a voz masculina Algieba em `pt-BR`. O serviço `playAudioAsset` analisa a amplitude com Web Audio API e envia o nível para a cena, que modula a abertura da boca durante o áudio. A documentação está em `docs/audio-architecture.md`.

### Integração concluída

- O endpoint `POST /api/speech` aceita texto curto, usa credenciais exclusivamente server-side e encaminha para um provedor compatível configurado por `MANUS_TTS_API_URL`/`MANUS_TTS_API_KEY`.
- Respostas da IA tentam a voz dedicada, reproduzem o áudio com análise de amplitude e voltam automaticamente para `SpeechSynthesis` local quando a configuração ou o provedor não está disponível.
- O runtime atual não fornece um endpoint TTS compatível; o teste em `/v1/audio/speech` retornou HTTP 404, então o fallback local é o caminho ativo neste ambiente.
- A transcrição server-side foi validada com o áudio real de saudação e retornou texto em português; erros de permissão agora exibem uma orientação específica para o Safari.

### Pendente

- Usar timestamps de fonemas/visemas quando o TTS fornecer esses metadados.
- Testar permissões de microfone, autoplay, interrupção e instalação no Safari/iPhone físico.

## Etapa 5 — personagem realista em chamada de vídeo

O personagem procedural foi complementado por `public/models/santa-claus-rigged.glb`, um modelo humanoide texturizado do Grab3D sob licença CC0 1.0. A cena usa `GLTFLoader`, enquadramento fechado, respiração e micro movimentos de cabeça; mantém o procedural como fallback de carregamento. A fonte e os avisos estão documentados em `docs/asset-sources.md` e `public/models/`.

### Pendente

- Testar enquadramento e desempenho do GLB no Safari/iPhone físico.
- Mapear ossos faciais ou blendshapes do modelo se uma futura versão fornecer boca/visemas animáveis.

## Preservação

O código está em `7fhc67c7ms-hue/agente-pessoal-desktop`, público, na branch `feat/papai-noel-3d`, em `apps/papai-noel-3d`. A `main` existente não foi alterada.

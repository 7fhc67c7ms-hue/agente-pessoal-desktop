# TODO — Papai Noel 3D

## Etapa 1 — base visual

A oficina 3D, o personagem procedural animado, os estados visuais, a interface mobile-first, o manifesto PWA, o service worker, o prompt separado e a documentação foram implementados e validados com build.

## Etapa 2 — voz e memória local

O app usa reconhecimento nativo em `pt-BR` quando disponível, cancela a fala ao tocar no microfone, permite escuta automática após a resposta, seleciona voz local em português, oferece controle de som, reduz efeitos e mantém o personagem visível. O perfil local aceita nome/apelido, idade opcional e ativação de memória. O histórico pode ser apagado explicitamente.

## Etapa 3 — IA server-side

A interface envia mensagens para `POST /api/chat` sem credenciais no frontend. O servidor lê `public/santa-system-prompt.txt`, injeta somente contexto seguro do perfil, limita payload e histórico, aplica rate limit simples e chama `gpt-6-luna` com saída curta. O fallback local permanece ativo quando a IA está indisponível. O endpoint foi testado com mensagens reais e respondeu em português.

## Etapa 4 — áudio e sincronização

### Implementado

A saudação inicial sem nome usa `public/audio/santa-greeting.wav`, gerado com a voz masculina Algieba em `pt-BR`. O serviço `playAudioAsset` analisa a amplitude com Web Audio API e envia o nível para a cena, que modula a abertura da boca durante o áudio. A documentação está em `docs/audio-architecture.md`.

### Pendente

- Integrar TTS masculino dedicado para cada resposta dinâmica da IA, com fallback para voz local.
- Usar timestamps de fonemas/visemas quando o TTS fornecer esses metadados.
- Testar permissões de microfone, autoplay, interrupção e instalação no Safari/iPhone físico.
- Avaliar um modelo 3D GLB/VRM com licença compatível para substituir ou complementar o personagem procedural.

## Preservação

O código está em `7fhc67c7ms-hue/agente-pessoal-desktop`, público, na branch `feat/papai-noel-3d`, em `apps/papai-noel-3d`. A `main` existente não foi alterada.

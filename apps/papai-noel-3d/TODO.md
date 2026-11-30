# TODO — Papai Noel 3D

## Etapa 1 — base visual

A oficina 3D, o personagem procedural animado, os estados visuais, a interface mobile-first, o manifesto PWA, o service worker, o prompt separado e a documentação foram implementados e validados com build.

## Etapa 2 — voz e memória local

O app usa reconhecimento nativo em `pt-BR` quando disponível, cancela a fala ao tocar no microfone, permite escuta automática após a resposta, seleciona voz local em português, oferece controle de som, reduz efeitos e mantém o personagem visível. O perfil local aceita nome/apelido, idade opcional e ativação de memória. O histórico pode ser apagado explicitamente.

## Etapa 3 — IA server-side

### Implementado

A interface envia mensagens para `POST /api/chat` sem qualquer credencial no frontend. O servidor lê `public/santa-system-prompt.txt`, injeta somente contexto seguro do perfil, limita payload e histórico, aplica rate limit simples e chama `gpt-6-luna` com saída curta. O fallback local permanece ativo quando a IA está indisponível. O endpoint foi testado com uma mensagem real e respondeu em português com personalização de perfil.

### Parcialmente funcional

A IA generativa já está conectada no ambiente Manus, mas publicação fora dele precisa preservar as variáveis server-side documentadas em `docs/ai-architecture.md`. O histórico semântico ainda é local e opcional.

## Etapa 4 — áudio dedicado e sincronização

- Integrar TTS masculino caloroso em português brasileiro com fallback para voz local.
- Associar o áudio real ao estado `talking` e usar amplitude/visemas quando o provedor entregar metadados.
- Testar permissões de microfone, autoplay, interrupção e instalação no Safari/iPhone físico.
- Avaliar um modelo 3D GLB/VRM com licença compatível para substituir ou complementar o personagem procedural.

## Preservação

O código está em `7fhc67c7ms-hue/agente-pessoal-desktop`, público, na branch `feat/papai-noel-3d`, em `apps/papai-noel-3d`. A `main` existente não foi alterada.

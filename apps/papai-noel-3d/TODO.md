# TODO — Papai Noel 3D

## Etapa 1 — base visual

A oficina 3D, o personagem procedural animado, os estados visuais, a interface mobile-first, o manifesto PWA, o service worker, o prompt separado e a documentação foram implementados e validados com build.

## Etapa 2 — voz e memória local

### Implementado

A aplicação usa reconhecimento nativo em `pt-BR` quando o navegador oferece a Web Speech API, cancela a fala quando a criança toca no microfone, permite escuta automática após a resposta, seleciona voz local em português, oferece controle de som, reduz efeitos e mantém o personagem visível. O perfil local aceita nome/apelido, idade opcional e ativação de memória. O histórico local pode ser apagado explicitamente.

### Parcialmente funcional

A voz local, o reconhecimento e a interrupção dependem do suporte real do navegador e do dispositivo. As respostas ainda são um adaptador local determinístico; não são respostas geradas por IA e não devem ser marcadas como conversa completa.

## Etapa 3 — IA e áudio dedicado

- Criar endpoint server-side para conversar com um modelo LLM usando o prompt de personalidade, sem expor credenciais no frontend.
- Integrar TTS masculino caloroso em português brasileiro, com fallback para voz local.
- Associar o áudio real ao estado `talking` e preparar sincronização por amplitude/visemas.
- Testar permissões de microfone, autoplay, interrupção e instalação no Safari/iPhone físico.

## Preservação

O código está em `7fhc67c7ms-hue/agente-pessoal-desktop`, público, na branch `feat/papai-noel-3d`, em `apps/papai-noel-3d`. A `main` existente não foi alterada.

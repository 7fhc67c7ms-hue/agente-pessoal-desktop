# Papai Noel 3D — Assistente de Natal

Aplicativo PWA mobile-first para uma criança conversar com o Papai Noel dentro de uma oficina natalina em 3D. O cenário e o personagem são renderizados em tempo real com Three.js, sem depender de um modelo 3D de terceiros nesta base.

## Executar localmente

```bash
pnpm install
pnpm dev
```

O build de produção é validado com `pnpm build`.

## Implementado

A interface apresenta uma oficina 3D persistente com lareira, árvore iluminada, janela com neve, presentes e partículas. O Papai Noel tem corpo, barba, gorro, olhos, boca, braços e respiração animados. Os estados incluem preparação, escuta, pensamento, fala, alegria e despedida. Também há PWA, perfil infantil local, redução de efeitos, tela cheia, controle de som, reconhecimento nativo em português, interrupção da fala e escuta automática.

A conversa agora usa `POST /api/chat` no servidor. O endpoint lê o prompt separado de `public/santa-system-prompt.txt`, mantém o modelo `gpt-6-luna` apenas no backend, aplica limite de payload/contexto e rate limit simples por endereço. O teste real da rota respondeu com saudação personalizada usando o perfil de uma criança, sem expor credenciais ao frontend.

## Limitações e próxima integração

O reconhecimento e a voz local dependem do navegador e do dispositivo. O TTS atual seleciona uma voz `pt-BR` local; TTS masculino dedicado de Papai Noel, amplitude real e sincronização labial por fonemas/visemas ainda dependem de um provedor de áudio que disponibilize metadados ou stream. A boca já reage ao estado de fala, mas isso não deve ser descrito como lip sync fonêmico concluído.

A arquitetura e os limites da IA estão em `docs/ai-architecture.md`. Nenhuma chave de API deve ser colocada no frontend ou versionada.

## Arquitetura

Os contratos de voz ficam em `src/services/voice.ts`, o cliente de conversa em `src/services/chat.ts`, o handler server-side em `server/chat-handler.ts` e a cena em `src/scenes/workshop.ts`. Isso permite trocar reconhecimento, IA, síntese, memória e modelo 3D sem reescrever a interface. Assets GLB/VRM futuros devem ser adicionados apenas com licença compatível e registrados nesta documentação.

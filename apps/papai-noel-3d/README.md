# Papai Noel 3D — Assistente de Natal

Primeira etapa de um aplicativo PWA mobile-first para uma criança conversar com o Papai Noel dentro de uma oficina natalina em 3D. O cenário e o personagem são renderizados em tempo real com Three.js, sem depender de um modelo 3D de terceiros nesta base.

## Executar localmente

```bash
pnpm install
pnpm dev
```

O build de produção é validado com `pnpm build`.

## O que está funcionando

A interface já apresenta uma oficina 3D persistente com lareira, árvore iluminada, janela com neve, presentes e partículas. O Papai Noel tem corpo, barba, gorro, olhos, boca, braços e respiração animados. Os estados visuais incluem preparação, escuta, pensamento, fala, alegria e despedida. O botão de conversa usa a Web Speech API quando o navegador oferece reconhecimento em português brasileiro e o fallback de síntese de voz local, sem fingir que isso substitui uma integração de IA.

Também estão implementados o perfil opcional local por nome/apelido, limpeza implícita pelo armazenamento do navegador, controle de som, tela cheia, redução de efeitos, manifesto PWA, ícone e service worker.

## Limitações desta etapa

A conversa bidirecional natural com memória, TTS masculino de Papai Noel, interrupção de áudio e sincronização labial por amplitude/fonemas ainda dependem da próxima integração de STT, LLM e TTS. A compatibilidade final de microfone, autoplay e instalação deve ser validada em Safari/iPhone físico.

## Arquitetura futura

Os contratos de voz ficam em `src/services/voice.ts`; o prompt editável está em `public/santa-system-prompt.txt`. Isso permite trocar reconhecimento, IA, síntese, memória e modelo 3D sem reescrever a cena. Nenhuma chave de API deve ser colocada no frontend.

## Licença de assets

A primeira versão não incorpora modelos, texturas ou áudios externos. O personagem é procedural e os elementos do cenário são geometrias locais. Assets GLB/VRM futuros devem ser adicionados apenas com licença compatível e registrados nesta documentação.

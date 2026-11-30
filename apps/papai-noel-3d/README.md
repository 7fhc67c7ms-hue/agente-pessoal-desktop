# Papai Noel 3D — Assistente de Natal

Aplicativo PWA mobile-first para uma criança conversar com o Papai Noel dentro de uma oficina natalina em 3D. O cenário e o personagem são renderizados em tempo real com Three.js, sem depender de um modelo 3D de terceiros nesta base.

## Executar localmente

```bash
pnpm install
pnpm dev
```

O build de produção é validado com `pnpm build`.

## Implementado na Etapa 1

A interface apresenta uma oficina 3D persistente com lareira, árvore iluminada, janela com neve, presentes e partículas. O Papai Noel tem corpo, barba, gorro, olhos, boca, braços e respiração animados. Os estados visuais incluem preparação, escuta, pensamento, fala, alegria e despedida. Também há PWA, perfil infantil local, redução de efeitos, tela cheia e controle de som.

## Implementado na Etapa 2 — voz no navegador

O app usa reconhecimento nativo em português brasileiro quando disponível, permite interromper a síntese ao tocar no microfone, inicia a escuta automaticamente após uma resposta quando essa opção está ativa e seleciona uma voz `pt-BR` disponível para a fala local. O histórico pode ser memorizado ou limpo localmente, e o perfil aceita nome, apelido e idade opcional.

Essa etapa funciona sem uma chave paga obrigatória, mas a disponibilidade da Web Speech API e da voz do dispositivo varia entre Safari/iOS, Chrome e outros navegadores. O fallback continua explicando a limitação sem marcar a conversa como IA completa.

## Limitações e próxima integração

A conversa generativa com personalidade completa, memória contextual semântica, TTS masculino dedicado de Papai Noel e sincronização labial por fonemas/amplitude ainda dependem de um adaptador de IA/TTS no backend. O prompt editável está em `public/santa-system-prompt.txt`; nenhuma chave de API deve ser colocada no frontend.

## Arquitetura

Os contratos de voz ficam em `src/services/voice.ts`; a cena está em `src/scenes/workshop.ts`. Isso permite trocar reconhecimento, IA, síntese, memória e modelo 3D sem reescrever a interface. Assets GLB/VRM futuros devem ser adicionados apenas com licença compatível e registrados nesta documentação.

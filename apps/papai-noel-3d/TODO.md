# TODO — Papai Noel 3D

## Entregas da Etapa 1

### 1. Cena natalina 3D e personagem persistente — concluído na base visual

O Papai Noel permanece presente na tela durante a conversa e ocupa a maior parte da experiência. A oficina inclui árvore iluminada, lareira, presentes, janela com neve, luzes natalinas, profundidade e pequenos elementos animados. O personagem tem barba, roupa vermelha, olhos, rosto, braços e corpo modelados em 3D. A opção de reduzir efeitos visuais diminui pixel ratio e sombras para aparelhos mais fracos.

### 2. Estados e animações de interação — concluído na base visual

Os estados `idle`, `greeting`, `listening`, `thinking`, `talking`, `happy`, `surprised`, `nod` e `farewell` estão representados pela máquina de estado da aplicação e pelo renderer. As transições são suaves, há respiração contínua e a boca/corpo se movimentam durante a fala local. A sincronização fina por fonemas ou amplitude de áudio real permanece pendente de TTS.

### 3. Interface mobile-first — concluído

A tela principal tem botão grande de iniciar conversa, microfone, indicador de estado, silenciar, encerrar, volume por síntese local, tela cheia e controle de efeitos. O layout se adapta a orientação vertical e telas maiores, com alvos de toque grandes e meta tags do Safari/iOS.

### 4. Base de voz substituível — parcialmente funcional

Os contratos de voz estão separados em `src/services/voice.ts`. O app usa reconhecimento nativo em português brasileiro quando disponível e síntese local como fallback; a conversa com IA, a interrupção de áudio e o TTS de Papai Noel ainda dependem da próxima integração real.

### 5. Perfil infantil e privacidade — parcialmente funcional

A área de configuração permite nome/apelido opcional, salvo apenas no dispositivo. O app não solicita endereço, escola, telefone, localização, senha ou outros dados sensíveis. Campos de idade, memória contextual e limpeza explícita do histórico ficam para a etapa seguinte.

### 6. PWA e documentação — concluído para a base

Manifesto instalável, ícone, meta tags iOS, service worker do shell, `README.md`, `plan.md`, prompt separado e `public/manus-routes.json` estão presentes. Instalação e áudio precisam de confirmação em Safari/iPhone físico.

### 7. Git e preservação — branch pronta no GitHub

O repositório selecionado é `7fhc67c7ms-hue/agente-pessoal-desktop`. A integração será adicionada em `apps/papai-noel-3d` na branch `feat/papai-noel-3d`, sem modificar a raiz ou a `main`.

## Próxima etapa

Integrar microfone real com detecção de fala, reconhecimento em português brasileiro, um adaptador de IA com o prompt próprio e TTS masculino em português. Depois implementar sincronização labial por amplitude/visemas e testes reais no Safari/iPhone.

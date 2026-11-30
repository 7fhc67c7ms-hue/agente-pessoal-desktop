# Papai Noel 3D — Plano da Etapa 1

## Escopo desta entrega

Construir uma primeira versão funcional, navegável e mobile-first do aplicativo: oficina natalina em 3D renderizada no navegador, Papai Noel estilizado e animado em tempo real, estados visuais de conversa, controles de áudio acessíveis, PWA instalável e uma camada de serviços modular preparada para microfone, IA e síntese de voz. A voz bidirecional e a IA real ficam explicitamente como parcialmente funcionais/pendentes de integração de provedor e validação em iPhone físico; não serão simuladas como concluídas.

## Abordagem

- **Stack:** React + TypeScript + Vite + Three.js + React Three Fiber + Drei.
- **Cena 3D:** oficina com piso, paredes, janela com neve, árvore iluminada, lareira, presentes, luzes e partículas leves; qualidade reduzida desativa partículas, sombras e densidade de elementos.
- **Personagem:** Papai Noel procedural com corpo, casaco, gorro, barba, olhos e mãos; grupos animáveis permitem respiração, balanço, aceno, escuta, pensamento, alegria, surpresa e despedida.
- **Estado de conversa:** máquina de estados `idle`, `greeting`, `listening`, `thinking`, `talking`, `happy`, `surprised`, `nod` e `farewell`, com transições suaves e indicadores visuais.
- **Áudio/voz:** interfaces em `src/services` desacoplam captura, transcrição, resposta e síntese. A primeira entrega inclui controle manual de microfone e fallback amigável quando APIs do Safari não estiverem disponíveis.
- **PWA:** manifesto próprio, ícones locais, meta tags para iOS e service worker simples para cache do shell.
- **Privacidade:** sem chaves no frontend, sem coleta de dados sensíveis e perfil local limitado a nome, idade e apelido opcionais.

## Estrutura

```text
src/
  app/                 composição da aplicação e máquina de estados
  components/          controles, badges e painéis da interface
  character/           modelo procedural e movimentos do Papai Noel
  scenes/              oficina 3D, iluminação e partículas
  audio/               contratos e estado do microfone/áudio
  ai/                  prompt e contrato futuro de conversa
  services/             adaptadores substituíveis de voz e IA
  styles/              tokens e estilos globais
public/
  icons/               ícones PWA
  models/              reservado para GLB/VRM licenciado
  manus-routes.json    manifesto de rotas exigido pelo runtime
  manifest.webmanifest manifesto PWA da aplicação
  santa-system-prompt.txt personalidade ajustável do Papai Noel
  sw.js                cache mínimo do shell
```

## Direção visual

### Alternativas

1. **Lareira Cinemática de Conto de Natal** — 0,06
2. **Livro Pop-up Encantado** — 0,04
3. **Brinquedoteca Candy de Inverno** — 0,08

### Escolha: Lareira Cinemática de Conto de Natal

- **Movimento:** um filme de Natal em miniatura, com enquadramento de palco e calor de lareira.
- **Princípios:** acolhedor sem ser infantilizado, mágico mas legível, foco no rosto e na voz, controles discretos.
- **Cores:** vinho e verde pinheiro ancoram a cena; âmbar e marfim dão sensação de fogo; azul noturno cria profundidade na janela.
- **Layout:** a interface flutua sobre a cena como cartões de papel iluminados; o personagem ocupa o centro e as ações ficam numa faixa inferior adaptável.
- **Assinaturas:** halo de luz quente, partículas de neve com brilho suave e cartão de estado com selo dourado.
- **Interação:** iniciar conversa é uma ação grande e única; estados ficam visíveis sem exigir leitura; ações podem ser repetidas.
- **Animação:** easing suave, respiração contínua e microvariações; nunca congelar o personagem durante uma resposta.
- **Tipografia:** `Baloo 2` para títulos e `Nunito` para interface, com fallback de sistema para performance/offline.
- **Essência:** “um encontro de Natal que parece acontecer dentro da oficina do Papai Noel”; caloroso, brincalhão, mágico.
- **Voz de marca:** “A oficina está quentinha… quer me contar uma coisa?” e “Ho, ho, ho! Estou ouvindo você.”
- **Cor proprietária:** âmbar de lareira `#FFC85A`, usado como foco de atenção.

## Limitações honestas

- O personagem procedural é uma base visual real, não um modelo de captura facial cinematográfica.
- A boca se movimenta no estado `talking`, mas sincronização por fonemas/amplitude depende da integração de TTS.
- O reconhecimento de fala usa a capacidade nativa quando suportada; sem backend/provedor, o app não promete transcrição universal nem IA conversacional.
- A instalação e o áudio precisam ser confirmados em Safari/iPhone físico.

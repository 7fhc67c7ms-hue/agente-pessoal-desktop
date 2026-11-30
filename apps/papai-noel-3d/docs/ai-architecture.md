# IA do Papai Noel — arquitetura da Etapa 3

A conversa agora passa por `POST /api/chat`. O navegador envia apenas mensagens e o perfil opcional; a chave server-side nunca chega ao bundle frontend. O handler lê `public/santa-system-prompt.txt`, limita o contexto a 12 mensagens e o payload a 32 KB, valida a última mensagem como fala da criança e chama o modelo `gpt-6-luna` com baixa intensidade de raciocínio e saída curta.

O modelo foi escolhido após consultar o catálogo vivo: é o modelo de menor custo por tarefa entre as opções não depreciadas adequadas a chat, com contexto amplo e suporte a instruções. A chamada usa os recursos server-side fornecidos pelo ambiente, sem exigir uma conta separada de provedor na aplicação.

A rota tem fallback seguro para indisponibilidade, resposta vazia, payload grande e limite de 20 requisições por minuto por endereço. O frontend mantém o fallback local para que a criança não fique diante de uma tela quebrada quando a IA estiver fora do ar. O histórico semântico continua opcional e local ao dispositivo.

## Variáveis de ambiente

O servidor usa, nesta ordem, `MANUS_API_URL` + `MANUS_API_KEY` ou os nomes compatíveis `BUILT_IN_FORGE_API_URL` + `BUILT_IN_FORGE_API_KEY`, injetados pelo ambiente Manus. Nunca colocar esses valores em `.env` versionado, no código React ou no prompt público.

## Voz e sincronização

A fala atual usa a voz local `pt-BR` selecionada pelo navegador e anima a boca durante o evento de fala. TTS masculino dedicado, amplitude real e visemas ainda exigem um provedor de áudio que entregue um stream ou arquivo com metadados; a arquitetura deixa essa troca isolada no serviço de voz para a próxima etapa.

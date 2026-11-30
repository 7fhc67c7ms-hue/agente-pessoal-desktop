# Áudio e sincronização do Papai Noel

A interface mantém dois caminhos de fala. Respostas dinâmicas usam `SpeechSynthesis` local, escolhendo uma voz `pt-BR` disponível no dispositivo. A saudação inicial sem nome personalizado usa `public/audio/santa-greeting.wav`, um asset gerado com a voz de estúdio masculina Algieba e direção calorosa de contador de histórias.

Quando um asset toca, `playAudioAsset` cria `AudioContext`, `MediaElementAudioSourceNode` e `AnalyserNode`. A energia RMS da forma de onda é normalizada e enviada para `WorkshopScene.setMouthAmplitude`, que modula a abertura da boca. Isso é sincronização por amplitude real para o asset; não é sincronização fonêmica nem visemas.

O endpoint `POST /api/speech` foi adicionado como adaptador server-side opcional. Ele aceita apenas texto curto, nunca recebe credenciais do navegador e encaminha para `${MANUS_TTS_API_URL}/v1/audio/speech` (ou para uma URL já terminada nesse caminho), usando `MANUS_TTS_API_KEY`, `MANUS_TTS_MODEL` e `MANUS_TTS_VOICE`. Os aliases `BUILT_IN_FORGE_TTS_*` também são aceitos para ambientes legados.

Quando o endpoint não está configurado ou falha, o frontend volta para `SpeechSynthesis` local. O runtime atual não publicou TTS nessa superfície: o probe do endpoint OpenAI-compatible retornou 404. A arquitetura, portanto, está pronta para ativação sem nova mudança no frontend assim que um provedor compatível for configurado.

Para entrada de voz, `createSpeechAdapter` tenta `SpeechRecognition` em `pt-BR`. Se o navegador não oferece a API ou dispara erro de serviço/permissão, o adapter muda para `MediaRecorder`, captura até oito segundos e envia multipart para `POST /api/transcribe`. O handler encaminha o áudio para `/v1/audio/transcriptions` com `scribe_v2` e mantém a chave somente no servidor. Esse caminho foi validado com o WAV de saudação e retornou uma transcrição em português.

O serviço de voz foi mantido isolado para que a troca não exija reescrever o cenário ou a interface. Ainda faltam timestamps de fonemas/visemas; a animação do áudio dedicado continua sendo por amplitude RMS.

# Áudio e sincronização do Papai Noel

A interface mantém dois caminhos de fala. Respostas dinâmicas usam `SpeechSynthesis` local, escolhendo uma voz `pt-BR` disponível no dispositivo. A saudação inicial sem nome personalizado usa `public/audio/santa-greeting.wav`, um asset gerado com a voz de estúdio masculina Algieba e direção calorosa de contador de histórias.

Quando um asset toca, `playAudioAsset` cria `AudioContext`, `MediaElementAudioSourceNode` e `AnalyserNode`. A energia RMS da forma de onda é normalizada e enviada para `WorkshopScene.setMouthAmplitude`, que modula a abertura da boca. Isso é sincronização por amplitude real para o asset; não é sincronização fonêmica nem visemas.

O áudio é um fallback demonstrável e não substitui TTS dinâmico para cada resposta da IA. A próxima integração deve devolver áudio e, idealmente, timestamps de fonemas/visemas por resposta. O serviço de voz foi mantido isolado para que essa troca não exija reescrever o cenário ou a interface.

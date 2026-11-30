# Áudio do Papai Noel

`santa-greeting.wav` é um asset de boas-vindas gerado para este projeto com a voz de estúdio masculina **Algieba**, em `pt-BR`, com direção calorosa e narrativa. O arquivo é usado quando a criança inicia a conversa sem nome personalizado.

A aplicação analisa a forma de onda com `AudioContext` e `AnalyserNode` para alimentar o movimento da boca. Isso é sincronização por amplitude, não visemas fonêmicos. Respostas dinâmicas tentam o endpoint server-side `/api/speech` e usam `SpeechSynthesis` local como fallback quando o provedor dedicado não está configurado.

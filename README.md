# Agente Pessoal Desktop — Fase 1

Protótipo nativo em Python/PySide6 para Windows, com interface em português brasileiro. Não é um site nem uma aplicação web.

## O que já está implementado

A Fase 1 inclui iniciar/parar manualmente, histórico, painel de tarefas, modo simulação, permissões por programa e diretório, criação de pastas, listagem de arquivos, abertura de programas autorizados e integração opcional com Ollama. Ações destrutivas não são habilitadas por padrão.

O `config.json` começa com `simulation_mode: true`. Nesse modo, o agente mostra o que faria sem modificar o computador e aceita somente a pasta `workspace`.

## Como executar no Windows

Abra um terminal na pasta do projeto e execute:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py -m agente_desktop.main
```

Caso a política do PowerShell impeça a ativação, execute diretamente:

```powershell
.venv\Scripts\python.exe -m agente_desktop.main
```

## Comandos de teste

- `listar arquivos`
- `criar pasta pedidos`
- `abrir calculadora`
- `abrir bloco de notas`

## Ativar Ollama

Edite `config.json`, altere `ollama.enabled` para `true` e indique um modelo instalado. O Ollama deve estar disponível em `http://127.0.0.1:11434`. O planejador limita o modelo a três ações seguras nesta fase: listar arquivos, criar pasta e abrir programa.

## Cuidados

Não desative o modo simulação antes de testar numa pasta de amostra. Não adicione programas ou diretórios que não sejam necessários. A integração com sites, Photoshop, planilhas reais, exclusão de arquivos, envio de mensagens e instalador `.exe` pertence às fases seguintes.

## Estrutura

- `agente_desktop/main.py`: interface PySide6.
- `agente_desktop/planner.py`: interpretação local e Ollama opcional.
- `agente_desktop/tools.py`: ferramentas com permissões.
- `agente_desktop/config.py`: carregamento e validação de caminhos.
- `config.json`: configuração local.
- `workspace/`: pasta de testes autorizada.

## Versionamento e GitHub

O projeto é versionado com Git. O ficheiro `config.json` é ignorado porque pode conter preferências locais; use `config.example.json` como modelo. A pasta `.venv` e os ficheiros gerados também ficam fora do repositório.

Para sincronizar uma alteração aprovada:

```powershell
git add .
git commit -m "Descrever a alteração"
git push origin main
```

Nas próximas alterações deste projeto, a atualização deve ser feita no código, validada localmente e enviada para o mesmo repositório GitHub. O repositório inicial será privado por padrão.

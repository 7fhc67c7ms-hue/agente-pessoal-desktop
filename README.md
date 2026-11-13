# Agente Pessoal Desktop — Fase 2

Protótipo nativo em Python/PySide6 para Windows, com interface em português brasileiro. Não é um site nem uma aplicação web.

## O que já está implementado

A Fase 2 inclui tudo da Fase 1 e acrescenta ensino explícito de rotinas, confirmação antes de guardar uma rotina, armazenamento local e execução de procedimentos salvos. Ações destrutivas não são habilitadas por padrão.

O `config.json` começa com `simulation_mode: true`. Nesse modo, o agente mostra o que faria sem modificar o computador e aceita somente a pasta `workspace`.

## Como executar no Windows

### Início por duplo clique

Depois de copiar o projeto para o computador, dê duplo clique em `Iniciar_Agente.bat`. Na primeira execução, o lançador cria o ambiente virtual e instala as dependências. Nas execuções seguintes, ele abre o agente diretamente, sem exigir PowerShell ou navegação manual até à pasta.

Para criar um atalho no Desktop, clique com o botão direito em `Iniciar_Agente.bat`, escolha **Mostrar mais opções > Enviar para > Área de trabalho (criar atalho)** e use o atalho criado.

### Execução pelo terminal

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

## Ensinar rotinas

O agente agora pode aprender procedimentos explícitos e guardá-los localmente. O ensino não monitora o computador: você informa os passos em linguagem natural e confirma antes de salvar.

Exemplo:

```text
ensinar rotina organizar pedidos
adicionar passo listar arquivos
adicionar passo criar pasta pedidos
mostrar passos
salvar rotina
```

Depois de confirmar a gravação, execute a rotina com:

```text
listar rotinas
executar rotina organizar pedidos
```

As rotinas ficam no ficheiro local `routines.json`, que não é enviado ao GitHub. Elas continuam sujeitas ao modo simulação e às permissões das ferramentas. Para cancelar um ensino em andamento, use `cancelar ensino`.

### Variáveis nas rotinas

Para reutilizar uma rotina com dados diferentes, coloque campos entre chaves ao adicionar um passo:

```text
ensinar rotina organizar cliente
adicionar passo criar pasta {cliente}
salvar rotina
```

Ao executar `executar rotina organizar cliente`, o agente perguntará o valor de `cliente` antes de iniciar. Os valores são usados apenas naquela execução e não alteram a rotina salva.

### Modo de demonstração

Também é possível gravar os comandos que você delega ao agente durante uma tarefa:

```text
iniciar demonstração organizar pedidos
listar arquivos
criar pasta pedidos
parar demonstração
```

O agente pedirá confirmação antes de salvar os passos como rotina. Esta primeira versão grava somente os comandos enviados na interface do agente; ela não observa globalmente mouse, teclado, tela ou outros programas. Isso evita monitoramento contínuo e será necessário para uma futura integração controlada com automação do Windows.

## Ativar Ollama

Edite `config.json`, altere `ollama.enabled` para `true` e indique um modelo instalado. O Ollama deve estar disponível em `http://127.0.0.1:11434`. O planejador limita o modelo a três ações seguras nesta fase: listar arquivos, criar pasta e abrir programa.

## Cuidados

Não desative o modo simulação antes de testar numa pasta de amostra. Não adicione programas ou diretórios que não sejam necessários. A integração com sites, Photoshop, planilhas reais, exclusão de arquivos e envio de mensagens pertence às fases seguintes.

## Gerar o executável Windows

O repositório inclui `agente_pessoal.spec`, `build_windows.ps1` e um workflow do GitHub Actions. Num computador Windows, execute `build_windows.ps1` para gerar `AgentePessoal-Windows.zip` com o executável portátil. O pacote pode ser extraído numa pasta e iniciado por duplo clique em `AgentePessoal.exe`.

Também é possível abrir a aba **Actions** do GitHub e executar manualmente **Build Windows**. A compilação ocorre numa máquina Windows do GitHub e o pacote aparece como artefato para download. Cada push na branch `main` também dispara essa compilação automaticamente.

O executável portátil é a primeira distribuição para uso no PC. Um instalador tradicional com atalho e desinstalação será acrescentado depois de validar o pacote em Windows real.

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

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path '.venv\Scripts\python.exe')) {
    py -3 -m venv .venv
}

.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install -r requirements.txt pyinstaller

if (Test-Path 'build') { Remove-Item -Recurse -Force 'build' }
if (Test-Path 'dist') { Remove-Item -Recurse -Force 'dist' }

.venv\Scripts\pyinstaller.exe --noconfirm --clean agente_pessoal.spec
Copy-Item 'config.example.json' 'dist\config.example.json'
Copy-Item 'README.md' 'dist\README.md'
Compress-Archive -Path 'dist\AgentePessoal.exe', 'dist\config.example.json', 'dist\README.md' -DestinationPath 'AgentePessoal-Windows.zip' -Force
Write-Host 'Pacote criado: AgentePessoal-Windows.zip'

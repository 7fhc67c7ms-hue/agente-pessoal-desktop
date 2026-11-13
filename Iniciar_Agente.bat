@echo off
setlocal
cd /d "%~dp0"
title Agente Pessoal Desktop

if not exist ".venv\Scripts\python.exe" (
    echo Primeira execução: criando o ambiente do agente...
    py -3 -m venv .venv
    if errorlevel 1 (
        echo Não foi possível criar o ambiente Python.
        echo Verifique se o Python 3 está instalado e disponível no comando py.
        pause
        exit /b 1
    )
    echo Instalando as dependências...
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    if errorlevel 1 (
        echo Não foi possível instalar as dependências.
        pause
        exit /b 1
    )
)

start "Agente Pessoal" ".venv\Scripts\pythonw.exe" -m agente_desktop.main
endlocal

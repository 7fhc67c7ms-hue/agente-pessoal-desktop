from __future__ import annotations

import os
import platform
import shutil
import subprocess
from pathlib import Path
from typing import Callable

from .config import allowed_path


class ToolError(Exception):
    pass


class LocalTools:
    def __init__(self, config: dict, log: Callable[[str], None], confirm: Callable[[str], bool]):
        self.config = config
        self.log = log
        self.confirm = confirm
        self.simulation = bool(config.get("simulation_mode", True))

    def _check_program(self, program: str) -> str:
        allowed = {str(item).lower() for item in self.config.get("allowed_programs", [])}
        name = Path(program).name.lower()
        if name not in allowed:
            raise ToolError(f"O programa '{name}' não está autorizado.")
        return name

    def open_program(self, program: str) -> str:
        name = self._check_program(program)
        if self.simulation:
            return f"[simulação] Eu abriria o programa autorizado: {name}"
        if platform.system() != "Windows":
            raise ToolError("A abertura de programas está implementada para Windows.")
        subprocess.Popen([name], shell=False)
        return f"Programa aberto: {name}"

    def list_files(self, directory: str = "./workspace") -> str:
        base = allowed_path(directory, self.config)
        if not base.exists():
            return f"A pasta ainda não existe: {base}"
        entries = sorted(base.iterdir(), key=lambda item: (not item.is_dir(), item.name.lower()))
        if not entries:
            return f"A pasta está vazia: {base}"
        lines = [f"{'[pasta]' if item.is_dir() else '[arquivo]'} {item.name}" for item in entries]
        return f"Conteúdo de {base}:\n" + "\n".join(lines)

    def create_folder(self, directory: str) -> str:
        target = allowed_path(directory, self.config)
        if target.exists():
            return f"A pasta já existe: {target}"
        if self.simulation:
            return f"[simulação] Eu criaria a pasta: {target}"
        target.mkdir(parents=True, exist_ok=False)
        return f"Pasta criada: {target}"

    def organize_copy(self, source: str, destination: str) -> str:
        src = allowed_path(source, self.config)
        dst = allowed_path(destination, self.config)
        if not src.exists():
            raise ToolError(f"Arquivo de origem não encontrado: {src}")
        if dst.exists() and self.config.get("confirmations", {}).get("overwrite", True):
            if not self.confirm(f"O destino já existe. Substituir '{dst.name}'?"):
                return "Operação cancelada pelo utilizador."
        if self.simulation:
            return f"[simulação] Eu copiaria '{src.name}' para '{dst}'."
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        return f"Arquivo copiado para: {dst}"

    def delete_file(self, path: str) -> str:
        target = allowed_path(path, self.config)
        if not target.exists():
            return f"Arquivo não encontrado: {target}"
        if not self.confirm(f"Excluir permanentemente '{target.name}'? Esta ação não pode ser desfeita."):
            return "Exclusão cancelada pelo utilizador."
        if self.simulation:
            return f"[simulação] Eu excluiria: {target}"
        if target.is_dir():
            raise ToolError("A exclusão de pastas não está habilitada nesta versão.")
        target.unlink()
        return f"Arquivo excluído: {target}"

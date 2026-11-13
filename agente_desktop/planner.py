from __future__ import annotations

import json
import re
import urllib.request
from dataclasses import dataclass
from typing import Any

from .tools import LocalTools, ToolError


@dataclass
class PlanResult:
    text: str
    steps: list[str]


class Planner:
    def __init__(self, config: dict[str, Any], tools: LocalTools):
        self.config = config
        self.tools = tools

    def _ollama_plan(self, command: str) -> list[dict[str, str]] | None:
        settings = self.config.get("ollama", {})
        if not settings.get("enabled"):
            return None
        prompt = (
            "Converta o comando em JSON puro, sem markdown. Use somente ações: "
            "listar_arquivos, criar_pasta, abrir_programa. Formato: "
            "[{\"action\":\"...\",\"value\":\"...\"}]. "
            f"Comando: {command}"
        )
        payload = json.dumps({"model": settings.get("model"), "prompt": prompt, "stream": False}).encode()
        request = urllib.request.Request(
            settings.get("url", "http://127.0.0.1:11434").rstrip("/") + "/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                raw = json.loads(response.read().decode())
            match = re.search(r"\[.*\]", raw.get("response", ""), re.S)
            return json.loads(match.group(0)) if match else None
        except Exception:
            return None

    def _local_plan(self, command: str) -> list[dict[str, str]]:
        text = command.strip()
        lower = text.lower()
        if any(word in lower for word in ("listar", "listar arquivos", "mostrar arquivos", "ver arquivos")):
            return [{"action": "listar_arquivos", "value": "./workspace"}]
        match = re.search(r"(?:crie|criar|faça|fazer)\s+(?:a\s+)?pasta\s+(.+)", text, re.I)
        if match:
            value = match.group(1).strip().strip('"')
            if not value.startswith(("/", "\\", ".")):
                value = "./workspace/" + value
            return [{"action": "criar_pasta", "value": value}]
        match = re.search(r"(?:abra|abrir|inicie|iniciar)\s+(.+)", text, re.I)
        if match:
            return [{"action": "abrir_programa", "value": match.group(1).strip().strip('"') }]
        return []

    def execute(self, command: str) -> PlanResult:
        plan = self._ollama_plan(command) or self._local_plan(command)
        if not plan:
            return PlanResult(
                "Ainda não reconheço esse comando na Fase 1. Tente: 'listar arquivos', 'criar pasta testes' ou 'abrir calculadora'.",
                [],
            )
        outputs: list[str] = []
        steps: list[str] = []
        for item in plan:
            action, value = item.get("action", ""), item.get("value", "")
            try:
                if action == "listar_arquivos":
                    outputs.append(self.tools.list_files(value or "./workspace"))
                    steps.append("Listar arquivos")
                elif action == "criar_pasta":
                    outputs.append(self.tools.create_folder(value))
                    steps.append(f"Criar pasta: {value}")
                elif action == "abrir_programa":
                    aliases = {"calculadora": "calc.exe", "bloco de notas": "notepad.exe", "paint": "mspaint.exe"}
                    outputs.append(self.tools.open_program(aliases.get(value.lower(), value)))
                    steps.append(f"Abrir programa: {value}")
                else:
                    outputs.append(f"Ação não permitida: {action}")
            except (ToolError, PermissionError, OSError) as exc:
                outputs.append(f"Erro controlado: {exc}")
        return PlanResult("\n\n".join(outputs), steps)

from __future__ import annotations

import json
import re
import urllib.request
from dataclasses import dataclass
from typing import Any

from .routines import RoutineStore
from .tools import LocalTools, ToolError


@dataclass
class PlanResult:
    text: str
    steps: list[str]
    pending_save: tuple[str, list[str]] | None = None
    pending_run: tuple[str, list[str]] | None = None


class Planner:
    def __init__(self, config: dict[str, Any], tools: LocalTools, routines: RoutineStore):
        self.config = config
        self.tools = tools
        self.routines = routines
        self.teaching_name: str | None = None
        self.teaching_steps: list[str] = []
        self.recording_name: str | None = None
        self.recording_steps: list[str] = []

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

    def _routine_command(self, command: str) -> PlanResult | None:
        text = command.strip()
        lower = text.casefold()
        if lower.startswith("ensinar rotina "):
            self.teaching_name = text[len("ensinar rotina "):].strip().strip('"')
            self.teaching_steps = []
            return PlanResult(f"Modo de ensino iniciado para '{self.teaching_name}'. Adicione passos com: adicionar passo <comando>.", [])
        if lower in {"cancelar ensino", "cancelar rotina"} and self.teaching_name:
            name = self.teaching_name
            self.teaching_name, self.teaching_steps = None, []
            return PlanResult(f"Ensino cancelado para '{name}'.", [])
        if lower.startswith("adicionar passo ") and self.teaching_name:
            step = text[len("adicionar passo "):].strip()
            if not step:
                return PlanResult("Informe o comando que deve ser adicionado como passo.", [])
            self.teaching_steps.append(step)
            return PlanResult(f"Passo {len(self.teaching_steps)} registrado: {step}", [])
        if lower in {"mostrar passos", "ver passos"} and self.teaching_name:
            body = "\n".join(f"{i}. {step}" for i, step in enumerate(self.teaching_steps, 1)) or "Nenhum passo registrado."
            return PlanResult(f"Rotina em ensino: {self.teaching_name}\n{body}", [])
        if lower in {"salvar rotina", "concluir ensino"} and self.teaching_name:
            if not self.teaching_steps:
                return PlanResult("Adicione pelo menos um passo antes de salvar a rotina.", [])
            return PlanResult(
                f"A rotina '{self.teaching_name}' está pronta para ser salva. Confirme para guardar.",
                list(self.teaching_steps),
                pending_save=(self.teaching_name, list(self.teaching_steps)),
            )
        if lower in {"listar rotinas", "mostrar rotinas"}:
            names = self.routines.names()
            return PlanResult("Rotinas salvas:\n" + ("\n".join(f"- {name}" for name in names) if names else "Nenhuma rotina salva."), [])
        match = re.match(r"(?:executar|rodar|iniciar) rotina (.+)$", text, re.I)
        if match:
            name = match.group(1).strip().strip('"')
            routine = self.routines.get(name)
            if routine is None:
                return PlanResult(f"Não encontrei a rotina '{name}'.", [])
            variables = self.routines.variables(name)
            if variables:
                return PlanResult(
                    f"A rotina '{name}' precisa de dados antes de ser executada: {', '.join(variables)}.",
                    [],
                    pending_run=(name, variables),
                )
            return self.execute_routine(name, {})
        return None

    def execute_routine(self, name: str, values: dict[str, str]) -> PlanResult:
        routine = self.routines.get(name)
        if routine is None:
            return PlanResult(f"Não encontrei a rotina '{name}'.", [])
        outputs = [f"Executando rotina: {name}"]
        done: list[str] = []
        for step in routine:
            try:
                rendered = step.format(**values)
            except KeyError as exc:
                return PlanResult(f"Falta preencher a variável: {exc.args[0]}", done)
            result = self._execute_command(rendered)
            outputs.append(f"Passo: {rendered}\n{result.text}")
            done.extend(result.steps)
        return PlanResult("\n\n".join(outputs), done)

    def _execute_command(self, command: str) -> PlanResult:
        plan = self._ollama_plan(command) or self._local_plan(command)
        if not plan:
            return PlanResult(f"Passo não reconhecido: {command}", [])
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

    def execute(self, command: str) -> PlanResult:
        text = command.strip()
        lower = text.casefold()
        if lower.startswith("iniciar demonstração ") or lower.startswith("iniciar demonstracao "):
            self.recording_name = text.split(" ", 2)[2].strip().strip('"')
            self.recording_steps = []
            return PlanResult(f"Demonstração iniciada para '{self.recording_name}'. Execute os comandos normalmente; eles serão registrados.", [])
        if lower in {"parar demonstração", "parar demonstracao"}:
            if not self.recording_name:
                return PlanResult("Não há uma demonstração em andamento.", [])
            if not self.recording_steps:
                return PlanResult("A demonstração terminou sem comandos registrados.", [])
            return PlanResult(
                f"Demonstração concluída com {len(self.recording_steps)} passo(s). Confirme para salvar como '{self.recording_name}'.",
                list(self.recording_steps),
                pending_save=(self.recording_name, list(self.recording_steps)),
            )
        if self.recording_name and lower not in {"mostrar passos", "ver passos"}:
            self.recording_steps.append(text)
        routine_result = self._routine_command(command)
        if routine_result is not None:
            return routine_result
        result = self._execute_command(command)
        if not result.steps and result.text.startswith("Passo não reconhecido"):
            return PlanResult("Ainda não reconheço esse comando. Tente listar arquivos, criar pasta testes, abrir calculadora ou ensinar rotina organizar pedidos.", [])
        return result

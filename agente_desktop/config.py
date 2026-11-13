from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any


if getattr(sys, "frozen", False):
    ROOT = Path(sys.executable).resolve().parent
else:
    ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config.json"

DEFAULT_CONFIG: dict[str, Any] = {
    "app_name": "Agente Pessoal",
    "language": "pt-BR",
    "simulation_mode": True,
    "ollama": {"enabled": False, "url": "http://127.0.0.1:11434", "model": "llama3.2:3b"},
    "allowed_programs": ["notepad.exe", "calc.exe", "mspaint.exe"],
    "allowed_directories": ["./workspace"],
    "confirmations": {"delete": True, "overwrite": True, "external_send": True, "system_commands": True},
}


def load_config(path: Path = CONFIG_PATH) -> dict[str, Any]:
    if not path.exists():
        path.write_text(json.dumps(DEFAULT_CONFIG, indent=2, ensure_ascii=False), encoding="utf-8")
    data = json.loads(path.read_text(encoding="utf-8"))
    merged = json.loads(json.dumps(DEFAULT_CONFIG))
    merged.update(data)
    merged["ollama"] = {**DEFAULT_CONFIG["ollama"], **data.get("ollama", {})}
    merged["confirmations"] = {**DEFAULT_CONFIG["confirmations"], **data.get("confirmations", {})}
    return merged


def allowed_path(path_value: str | Path, config: dict[str, Any]) -> Path:
    candidate = Path(path_value).expanduser()
    if not candidate.is_absolute():
        candidate = (ROOT / candidate).resolve()
    else:
        candidate = candidate.resolve()
    allowed = []
    for item in config.get("allowed_directories", []):
        base = Path(item).expanduser()
        if not base.is_absolute():
            base = (ROOT / base).resolve()
        else:
            base = base.resolve()
        allowed.append(base)
    if not any(candidate == base or base in candidate.parents for base in allowed):
        raise PermissionError("O caminho está fora das pastas autorizadas.")
    return candidate

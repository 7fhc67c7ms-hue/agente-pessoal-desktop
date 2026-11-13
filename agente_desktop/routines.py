from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any


class RoutineStore:
    def __init__(self, path: Path):
        self.path = path
        self.data: dict[str, list[str]] = self._load()

    def _load(self) -> dict[str, list[str]]:
        if not self.path.exists():
            return {}
        try:
            raw = json.loads(self.path.read_text(encoding="utf-8"))
            return {str(name): [str(step) for step in steps] for name, steps in raw.items()}
        except (OSError, json.JSONDecodeError):
            return {}

    def save(self, name: str, steps: list[str]) -> None:
        clean_name = name.strip()
        if not clean_name or not steps:
            raise ValueError("Uma rotina precisa de nome e pelo menos um passo.")
        self.data[clean_name] = list(steps)
        self.path.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), encoding="utf-8")

    def get(self, name: str) -> list[str] | None:
        for saved_name, steps in self.data.items():
            if saved_name.casefold() == name.strip().casefold():
                return list(steps)
        return None

    def names(self) -> list[str]:
        return sorted(self.data)

    def variables(self, name: str) -> list[str]:
        steps = self.get(name) or []
        found: list[str] = []
        for step in steps:
            for variable in re.findall(r"\{([A-Za-z_][A-Za-z0-9_]*)\}", step):
                if variable not in found:
                    found.append(variable)
        return found

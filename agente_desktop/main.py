from __future__ import annotations

import sys
from datetime import datetime
from pathlib import Path

from .config import ROOT, load_config
from .planner import Planner
from .routines import RoutineStore
from .tools import LocalTools

try:
    from PySide6.QtCore import QObject, QThread, Signal, Slot
    from PySide6.QtGui import QFont
    from PySide6.QtWidgets import (
        QApplication, QHBoxLayout, QLabel, QLineEdit, QListWidget, QMainWindow,
        QMessageBox, QPushButton, QPlainTextEdit, QVBoxLayout, QWidget, QInputDialog,
    )
except ImportError as exc:  # pragma: no cover
    raise SystemExit("PySide6 não está instalado. Execute: pip install -r requirements.txt") from exc


class Worker(QObject):
    finished = Signal(str, list, object, object)

    def __init__(self, planner: Planner, command: str):
        super().__init__()
        self.planner, self.command = planner, command

    @Slot()
    def run(self):
        result = self.planner.execute(self.command)
        self.finished.emit(result.text, result.steps, result.pending_save, result.pending_run)


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.config = load_config()
        self.active = False
        self.thread = None
        self.worker = None
        self.routines = RoutineStore(ROOT / "routines.json")
        self.tools = LocalTools(self.config, self._log, self.confirm)
        self.planner = Planner(self.config, self.tools, self.routines)
        self.setWindowTitle(self.config.get("app_name", "Agente Pessoal"))
        self.resize(980, 680)
        self._build_ui()
        self._log("Aplicação pronta. O agente está parado.")

    def _build_ui(self):
        self.setStyleSheet("""
            QWidget { background: #101722; color: #e8f0f7; font-size: 14px; }
            QLineEdit, QPlainTextEdit, QListWidget { background: #172333; border: 1px solid #2d4963; border-radius: 6px; padding: 8px; }
            QPushButton { background: #176b87; border: 0; border-radius: 6px; padding: 10px 18px; font-weight: bold; }
            QPushButton:hover { background: #218eab; }
            QPushButton:disabled { background: #30404c; color: #8b9aa5; }
        """)
        root = QWidget()
        layout = QVBoxLayout(root)
        title = QLabel("AGENTE PESSOAL  //  CONTROLE DESKTOP")
        title.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        layout.addWidget(title)
        self.status = QLabel("● PARADO")
        self.status.setStyleSheet("color: #f0b45b; font-weight: bold;")
        layout.addWidget(self.status)

        buttons = QHBoxLayout()
        self.start_btn = QPushButton("INICIAR AGENTE")
        self.stop_btn = QPushButton("PARAR AGENTE")
        self.stop_btn.setEnabled(False)
        self.start_btn.clicked.connect(self.start_agent)
        self.stop_btn.clicked.connect(self.stop_agent)
        buttons.addWidget(self.start_btn)
        buttons.addWidget(self.stop_btn)
        buttons.addStretch()
        layout.addLayout(buttons)

        layout.addWidget(QLabel("Comando em português"))
        command_row = QHBoxLayout()
        self.command = QLineEdit()
        self.command.setPlaceholderText("Ex.: listar arquivos, ensinar rotina organizar pedidos ou listar rotinas")
        self.command.returnPressed.connect(self.submit)
        self.send_btn = QPushButton("EXECUTAR")
        self.send_btn.setEnabled(False)
        self.send_btn.clicked.connect(self.submit)
        command_row.addWidget(self.command)
        command_row.addWidget(self.send_btn)
        layout.addLayout(command_row)

        panels = QHBoxLayout()
        self.history = QPlainTextEdit()
        self.history.setReadOnly(True)
        self.tasks = QListWidget()
        panels.addWidget(self.history, 2)
        panels.addWidget(self.tasks, 1)
        layout.addLayout(panels)
        self.setCentralWidget(root)

    def _log(self, message: str):
        stamp = datetime.now().strftime("%H:%M:%S")
        self.history.appendPlainText(f"[{stamp}] {message}")

    def start_agent(self):
        self.active = True
        self.status.setText("● ATIVO")
        self.status.setStyleSheet("color: #65d18b; font-weight: bold;")
        self.start_btn.setEnabled(False)
        self.stop_btn.setEnabled(True)
        self.send_btn.setEnabled(True)
        self._log("Agente iniciado. Modo simulação: " + ("ATIVO" if self.config.get("simulation_mode") else "INATIVO"))

    def stop_agent(self):
        self.active = False
        self.status.setText("● PARADO")
        self.status.setStyleSheet("color: #f0b45b; font-weight: bold;")
        self.start_btn.setEnabled(True)
        self.stop_btn.setEnabled(False)
        self.send_btn.setEnabled(False)
        self._log("Agente parado. Nenhuma nova tarefa será executada.")

    def confirm(self, message: str) -> bool:
        answer = QMessageBox.question(self, "Confirmação necessária", message, QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No)
        return answer == QMessageBox.StandardButton.Yes

    def submit(self):
        if not self.active:
            return
        text = self.command.text().strip()
        if not text:
            return
        self.command.clear()
        self._log(f"> {text}")
        self.tasks.addItem(text)
        self.send_btn.setEnabled(False)
        self.thread = QThread()
        self.worker = Worker(self.planner, text)
        self.worker.moveToThread(self.thread)
        self.thread.started.connect(self.worker.run)
        self.worker.finished.connect(self.on_finished)
        self.worker.finished.connect(self.thread.quit)
        self.thread.finished.connect(self.thread.deleteLater)
        self.thread.start()

    def on_finished(self, result: str, steps: list, pending_save: object, pending_run: object):
        self._log(result)
        for step in steps:
            self.tasks.addItem("Concluído: " + step)
        if pending_save:
            name, routine_steps = pending_save
            if self.confirm(f"Salvar a rotina '{name}' com {len(routine_steps)} passo(s)?"):
                self.routines.save(name, routine_steps)
                self.planner.teaching_name = None
                self.planner.teaching_steps = []
                self.planner.recording_name = None
                self.planner.recording_steps = []
                self._log(f"Rotina salva com sucesso: {name}")
            else:
                self._log("Rotina não salva. O modo de ensino continua ativo.")
        if pending_run:
            name, variables = pending_run
            values = {}
            for variable in variables:
                value, accepted = QInputDialog.getText(self, "Dados da rotina", f"Informe {variable.replace('_', ' ').capitalize()}:")
                if not accepted or not value.strip():
                    self._log("Execução cancelada: faltou informar todos os dados da rotina.")
                    self.send_btn.setEnabled(self.active)
                    return
                values[variable] = value.strip()
            follow_up = self.planner.execute_routine(name, values)
            self._log(follow_up.text)
            for step in follow_up.steps:
                self.tasks.addItem("Concluído: " + step)
        self.send_btn.setEnabled(self.active)


def main():
    app = QApplication(sys.argv)
    window = MainWindow()
    window.show()
    return app.exec()


if __name__ == "__main__":
    main()

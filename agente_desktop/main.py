from __future__ import annotations

import sys
from datetime import datetime
from pathlib import Path

from .config import load_config
from .planner import Planner
from .tools import LocalTools

try:
    from PySide6.QtCore import QObject, QThread, Signal, Slot
    from PySide6.QtGui import QFont
    from PySide6.QtWidgets import (
        QApplication, QHBoxLayout, QLabel, QLineEdit, QListWidget, QMainWindow,
        QMessageBox, QPushButton, QPlainTextEdit, QVBoxLayout, QWidget,
    )
except ImportError as exc:  # pragma: no cover
    raise SystemExit("PySide6 não está instalado. Execute: pip install -r requirements.txt") from exc


class Worker(QObject):
    finished = Signal(str, list)

    def __init__(self, planner: Planner, command: str):
        super().__init__()
        self.planner, self.command = planner, command

    @Slot()
    def run(self):
        result = self.planner.execute(self.command)
        self.finished.emit(result.text, result.steps)


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.config = load_config()
        self.active = False
        self.thread = None
        self.worker = None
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
        self.command.setPlaceholderText("Ex.: listar arquivos, criar pasta pedidos ou abrir calculadora")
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
        tools = LocalTools(self.config, self._log, self.confirm)
        planner = Planner(self.config, tools)
        self.thread = QThread()
        self.worker = Worker(planner, text)
        self.worker.moveToThread(self.thread)
        self.thread.started.connect(self.worker.run)
        self.worker.finished.connect(self.on_finished)
        self.worker.finished.connect(self.thread.quit)
        self.thread.finished.connect(self.thread.deleteLater)
        self.thread.start()

    def on_finished(self, result: str, steps: list):
        self._log(result)
        for step in steps:
            self.tasks.addItem("Concluído: " + step)
        self.send_btn.setEnabled(self.active)


def main():
    app = QApplication(sys.argv)
    window = MainWindow()
    window.show()
    return app.exec()


if __name__ == "__main__":
    main()

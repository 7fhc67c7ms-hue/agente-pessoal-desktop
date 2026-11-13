from pathlib import Path
from tempfile import TemporaryDirectory

from agente_desktop.config import load_config
from agente_desktop.planner import Planner
from agente_desktop.routines import RoutineStore
from agente_desktop.tools import LocalTools


def make_planner(tmp_path: Path) -> Planner:
    config = load_config()
    store = RoutineStore(tmp_path / 'routines.json')
    tools = LocalTools(config, lambda _: None, lambda _: False)
    return Planner(config, tools, store)


def test_basic_commands(tmp_path):
    planner = make_planner(tmp_path)
    assert planner.execute('listar arquivos').steps == ['Listar arquivos']
    assert 'simulação' in planner.execute('abrir calculadora').text


def test_demo_creates_routine(tmp_path):
    planner = make_planner(tmp_path)
    planner.execute('iniciar demonstração organizar pedidos')
    planner.execute('listar arquivos')
    planner.execute('criar pasta pedidos')
    result = planner.execute('parar demonstração')
    assert result.pending_save == ('organizar pedidos', ['listar arquivos', 'criar pasta pedidos'])


def test_variables(tmp_path):
    planner = make_planner(tmp_path)
    planner.routines.save('organizar cliente', ['criar pasta {cliente}'])
    result = planner.execute('executar rotina organizar cliente')
    assert result.pending_run == ('organizar cliente', ['cliente'])
    assert 'Maria' in planner.execute_routine('organizar cliente', {'cliente': 'Maria'}).text

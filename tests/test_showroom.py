import subprocess
import time
import urllib.request
from pathlib import Path
import pytest
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]


def wait_for_server(url, timeout=10):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1):
                return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError(f"Server at {url} did not start")


@pytest.fixture(scope='module')
def server():
    proc = subprocess.Popen(
        ['python3', '-m', 'http.server', '8123'],
        cwd=REPO / 'site',
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        wait_for_server('http://localhost:8123/')
        yield 'http://localhost:8123'
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def test_page_loads_and_projects_json_fetchable(server):
    # Verify projects.json is fetchable
    with urllib.request.urlopen(f'{server}/projects.json') as resp:
        assert resp.status == 200
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(server)
        assert page.is_visible('text=AI Project Trophy Room')
        assert page.is_visible('text=Click to enter')
        browser.close()

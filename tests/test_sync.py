import json
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]


def test_sync_copies_html_files():
    site = REPO / "site"
    if site.exists():
        shutil.rmtree(site)
    import sync
    sync.SITE = site
    sync.sync()
    projects = json.loads((REPO / "projects.json").read_text())["projects"]
    assert (site / "projects.json").exists(), "missing projects.json in site"
    for p in projects:
        assert (site / f"{p['id']}.html").exists(), f"missing {p['id']}.html"

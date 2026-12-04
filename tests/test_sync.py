import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]


def test_sync_copies_html_files():
    site = REPO / "docs"
    site.mkdir(exist_ok=True)

    projects = json.loads((REPO / "projects.json").read_text())["projects"]
    # Remove only project HTMLs and projects.json that sync.py generates
    for p in projects:
        f = site / f"{p['id']}.html"
        if f.exists():
            f.unlink()
    projects_json = site / "projects.json"
    if projects_json.exists():
        projects_json.unlink()

    import sync
    sync.SITE = site
    sync.sync()

    assert (site / "projects.json").exists(), "missing projects.json in docs"
    for p in projects:
        assert (site / f"{p['id']}.html").exists(), f"missing {p['id']}.html"
    # Skeleton files should remain untouched
    assert (site / "index.html").exists(), "docs skeleton index.html was removed"
    assert (site / "app.js").exists(), "docs skeleton app.js was removed"
    assert (site / "style.css").exists(), "docs skeleton style.css was removed"
    assert (site / "textures.js").exists(), "docs skeleton textures.js was removed"

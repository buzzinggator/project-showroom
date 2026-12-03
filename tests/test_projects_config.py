import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]


def test_projects_json_exists_and_is_valid():
    path = REPO / "projects.json"
    assert path.exists(), f"{path} not found"
    data = json.loads(path.read_text())
    assert "projects" in data
    assert len(data["projects"]) > 0
    for p in data["projects"]:
        assert "id" in p, "project missing id"
        assert "source" in p, f"project {p.get('id')} missing source"
        src = Path(p["source"])
        assert src.exists(), f"missing source for {p['id']}: {src}"

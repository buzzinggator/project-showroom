#!/usr/bin/env python3
"""Copy project interface files into the static site."""
import json
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parent
SITE = REPO / "site"
PROJECTS_JSON = REPO / "projects.json"


def sync():
    SITE.mkdir(exist_ok=True)
    shutil.copy2(PROJECTS_JSON, SITE / "projects.json")
    data = json.loads(PROJECTS_JSON.read_text())
    copied = []
    for project in data["projects"]:
        src = Path(project["source"])
        if not src.exists():
            raise FileNotFoundError(f"Missing source for {project['id']}: {src}")
        dest = SITE / f"{project['id']}.html"
        shutil.copy2(src, dest)
        copied.append((project["id"], dest))
    print(f"Synced {len(copied)} projects and projects.json to {SITE}")
    print(f"  projects.json -> {SITE / 'projects.json'}")
    for pid, path in copied:
        print(f"  {pid} -> {path}")


if __name__ == "__main__":
    sync()

#!/usr/bin/env python3
"""Copy project interface files into the static site."""
import json
import re
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parent
SITE = REPO / "docs"
PROJECTS_JSON = REPO / "projects.json"

DARK_MODE_CSS = """
:root { color-scheme: dark; }
body { background: #111; color: #eee; font-family: sans-serif; margin: 24px; }
h1, h2, h3, h4, h5, h6 { color: #fff; }
a { color: #6af; text-decoration: none; }
a:hover { text-decoration: underline; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; }
th, td { border: 1px solid #555; padding: 6px 10px; font-size: 13px; }
th { background: #222; color: #ddd; }
tr:nth-child(even) { background: #1a1a1a; }
tr:hover { background: #252525; }
hr { border-color: #444; }
"""


def _inject_dark_mode_and_base(html: str, base_href: str) -> str:
    # Ensure the page renders correctly inside the dark trophy-room overlay.
    base_tag = f'<base href="{base_href}">'
    style_tag = f'<style>{DARK_MODE_CSS}</style>'

    head_match = re.search(r'</head>', html, re.IGNORECASE)
    if head_match:
        insert_pos = head_match.start()
        return html[:insert_pos] + '\n' + base_tag + '\n' + style_tag + '\n' + html[insert_pos:]

    # Fallback: no </head> tag, prepend to the whole document.
    return base_tag + '\n' + style_tag + '\n' + html


def sync():
    SITE.mkdir(exist_ok=True)
    shutil.copy2(PROJECTS_JSON, SITE / "projects.json")
    data = json.loads(PROJECTS_JSON.read_text())
    copied = []
    for project in data["projects"]:
        src = Path(project["source"])
        if not src.exists():
            raise FileNotFoundError(f"Missing source for {project['id']}: {src}")
        dest_html = SITE / f"{project['id']}.html"
        excludes = set(project.get("exclude", []))

        if src.is_dir():
            # Multi-file project site (e.g. Alternate History epochs)
            dest_dir = SITE / project["id"]
            if dest_dir.exists():
                shutil.rmtree(dest_dir)
            shutil.copytree(
                src, dest_dir,
                ignore=lambda src_dir, names: [n for n in names if n in excludes]
            )
            index_path = dest_dir / "index.html"
            if not index_path.exists():
                raise FileNotFoundError(
                    f"Directory source for {project['id']} has no index.html: {src}"
                )
            html = index_path.read_text()
            html = _inject_dark_mode_and_base(html, f"{project['id']}/")
            dest_html.write_text(html)
        else:
            shutil.copy2(src, dest_html)

        copied.append((project["id"], dest_html))

    print(f"Synced {len(copied)} projects and projects.json to {SITE}")
    print(f"  projects.json -> {SITE / 'projects.json'}")
    for pid, path in copied:
        print(f"  {pid} -> {path}")


if __name__ == "__main__":
    sync()

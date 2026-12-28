#!/usr/bin/env python3
"""Copy project interface files into the static site."""
import json
import re
import shutil
from pathlib import Path, PurePosixPath

REPO = Path(__file__).resolve().parent
SITE = REPO / "docs"
PROJECTS_JSON = REPO / "projects.json"

DARK_MODE_CSS = """
:root { color-scheme: dark; }
body { background: #111 !important; color: #eee !important; font-family: sans-serif; margin: 16px !important; }
h1, h2, h3, h4, h5, h6 { color: #fff !important; }
a { color: #6af !important; text-decoration: none !important; }
a:hover { text-decoration: underline !important; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; }
th, td { border: 1px solid #555 !important; padding: 6px 10px !important; font-size: 13px; }
th { background: #222 !important; color: #ddd !important; }
tr:nth-child(even) { background: #1a1a1a !important; }
tr:hover { background: #252525 !important; }
.kpi { display: inline-block; background: #1a1a1a !important; border: 1px solid #555 !important; border-radius: 6px; padding: 6px 10px !important; margin: 3px; font-size: 13px; color: #eee !important; }
hr { border-color: #444; }
img, svg { max-width: 100%; height: auto; }
"""


def _inject_dark_mode(html: str, base_href: str = "", inject_style: bool = True) -> str:
    """Inject optional <base> and/or dark-mode CSS into the <head>."""
    # Idempotent: if style already injected, return as-is.
    style_already = DARK_MODE_CSS.strip()[:40] in html
    if style_already and inject_style:
        inject_style = False

    # Insert <base> immediately after <head> so relative links below use it.
    if base_href and f'<base href="{base_href}"' not in html:
        head_match = re.search(r"(<head[^\u003e]*>)", html, re.IGNORECASE)
        if head_match:
            insert_pos = head_match.end()
            html = html[:insert_pos] + f'\n<base href="{base_href}">\n' + html[insert_pos:]
        else:
            html = f'<base href="{base_href}">\n' + html

    if inject_style:
        style_tag = f'<style>{DARK_MODE_CSS}</style>'
        head_end_match = re.search(r"</head>", html, re.IGNORECASE)
        if head_end_match:
            insert_pos = head_end_match.start()
            html = html[:insert_pos] + "\n" + style_tag + "\n" + html[insert_pos:]
        else:
            html = style_tag + "\n" + html

    return html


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
        skip_dark = project.get("skip_dark_mode", False)

        if src.is_dir():
            # Multi-file project site (e.g. Alternate History epochs)
            dest_dir = SITE / project["id"]
            if dest_dir.exists():
                shutil.rmtree(dest_dir)
            shutil.copytree(
                src, dest_dir,
                ignore=lambda src_dir, names: [n for n in names if n in excludes]
            )

            # Ensure an index exists and create the top-level wrapper iframe target.
            index_path = dest_dir / "index.html"
            if not index_path.exists():
                raise FileNotFoundError(
                    f"Directory source for {project['id']} has no index.html: {src}"
                )

            # Inject dark-mode CSS into every HTML file so nested epoch pages are readable.
            if not skip_dark:
                for html_path in dest_dir.rglob("*.html"):
                    rel_dir = html_path.parent.relative_to(dest_dir)
                    base_href = str(PurePosixPath(project["id"]) / rel_dir)
                    if base_href and not base_href.endswith("/"):
                        base_href += "/"
                    html = html_path.read_text()
                    html_path.write_text(_inject_dark_mode(html, base_href))

            # Wrapper page for the overlay iframe.
            # Read from the original source so dark-mode injection into dest_dir/index.html
            # does not cause double-injection here.
            wrapper_html = _inject_dark_mode(
                (src / "index.html").read_text(),
                f"{project['id']}/",
                inject_style=not skip_dark
            )
            dest_html.write_text(wrapper_html)
        else:
            html = src.read_text()
            if not skip_dark:
                html = _inject_dark_mode(html)
            dest_html.write_text(html)

        copied.append((project["id"], dest_html))

    print(f"Synced {len(copied)} projects and projects.json to {SITE}")
    print(f"  projects.json -> {SITE / 'projects.json'}")
    for pid, path in copied:
        print(f"  {pid} -> {path}")


if __name__ == "__main__":
    sync()

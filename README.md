# AI Project Trophy Room

A first-person browser gallery of our AI/project interactive interfaces.

## Run locally

```bash
cd /home/jhd/.hermes/projects/project-showroom/docs
python3 -m http.server 8080
```

Open http://localhost:8080.

## Add or update a project

1. Edit `projects.json` to point `source` to the latest HTML file or project directory.
2. Run `python3 sync.py` to copy files into `docs/`.
3. Commit and push. GitHub Pages redeploys automatically.

For multi-file project sites (like Alternate History), set `source` to the directory containing `index.html`. You can optionally add `"exclude": ["filename"]` to skip large generated files that the HTML doesn't need.

## Tests

```bash
cd /home/jhd/.hermes/projects/project-showroom
python3 -m pytest tests/ -v
```

## Hosting

Currently deployed to GitHub Pages for preview; custom domain will be configured via `CNAME` after approval.

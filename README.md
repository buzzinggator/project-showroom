# AI Project Trophy Room

A first-person browser gallery of our AI/project interactive interfaces.

## Run locally

```bash
cd /home/jhd/.hermes/projects/project-showroom/site
python3 -m http.server 8080
```

Open http://localhost:8080.

## Add or update a project

1. Edit `projects.json` to point `source` to the latest HTML file.
2. Run `python3 sync.py` to copy files into `site/`.
3. Commit and push. GitHub Pages redeploys automatically.

## Tests

```bash
cd /home/jhd/.hermes/projects/project-showroom
python3 -m pytest tests/ -v
```

## Hosting

Currently deployed to GitHub Pages for preview; custom domain will be configured via `CNAME` after approval.

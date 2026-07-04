# Antigravity GUI

A self-contained interface that replicates the **Antigravity** (Google's VS Code
fork) look & feel, built to match the [OpenGravity](https://github.com/ab-613/OpenGravity)
reference recreation.

> **Two deliverables live in this repo:**
> 1. **This standalone prototype** (`antigravity/`) — a fast, dependency-light
>    mockup of the look & feel that runs in any browser. Good for iterating on
>    the design.
> 2. **A real workbench integration** — an `Antigravity Dark` color theme
>    (`extensions/theme-antigravity/`) and a real **Antigravity Chat** panel
>    contributed to the auxiliary bar
>    (`src/vs/workbench/contrib/antigravity/`). This is the "built directly on
>    VS Code" path: the editor, terminal and file system are the real ones, and
>    the chat panel is a genuine workbench view. Build/run VS Code
>    (`npm i && npm run watch`, then launch) and pick *Antigravity Dark* +
>    *Show Antigravity Chat* to see it.

It reproduces the full workbench chrome — title bar, activity bar, explorer,
editor tabs, a bottom terminal panel and the status bar — plus Antigravity's
signature **agentic chat panel** on the right, with its thought-process
disclosures, planner checklists, ran-command blocks and edited-file diff pills.

## Run

```bash
python3 antigravity/serve.py
# then open http://localhost:8000
```

Any static file server works; `serve.py` is just a convenience. The page loads
codicons from the jsDelivr CDN, so an internet connection makes the product
icons render — everything else is local.

## Layout

```
antigravity/
├── index.html            # shell
├── styles/
│   ├── theme.css         # Antigravity palette & design tokens
│   └── workbench.css     # layout + every component
├── js/
│   ├── workspace.js      # sample project tree + file contents + icon mapping
│   └── app.js            # DOM builder + interactions
├── assets/
│   └── seti.woff         # file icons, taken from vscode's theme-seti extension
└── serve.py
```

## What's interactive

- **Explorer** — expand/collapse folders, click a file to open it in a tab.
- **Editor tabs** — switch, close, dirty indicator (`src/app.ts` starts dirty).
- **Panels** — drag the dividers between the side bar, terminal and chat panel.
- **Antigravity Chat** — a pre-seeded conversation demonstrates every component;
  typing a new message runs a short scripted agent sequence
  (thinking → plan → answer).
- **Settings** — the account/gear icons open a BYOK settings modal.

## Using vscode source

- File icons come from the real `extensions/theme-seti/icons/seti.woff` shipped
  in this repository.
- Product icons use the same codicon set VS Code ships
  (`src/vs/base/browser/ui/codicons`).
- The palette matches VS Code's default dark theme values as reskinned by
  Antigravity (`#181818` chrome, `#1e1e1e` editor, `#007acc` accent).

## Making the chat real

`js/app.js → submitQuery()` currently plays a scripted sequence. Point it at a
model endpoint (BYOK via the settings modal) and stream real tool calls into the
same `statusLine` / `progressBlock` / `commandBlock` / `editedFile` / `markdown`
render helpers to turn this from a look-&-feel demo into a working agent.

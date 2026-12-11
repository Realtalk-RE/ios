# RealTalk iOS

The hub `AGENTS.md` (`../../AGENTS.md` from this repo root, or https://github.com/Realtalk-RE/realtalk) is the master copy of the shared rules and production warnings. This file carries what Codex and Gemini need when they are opened inside this repo alone.

SwiftUI iPhone app. `Sources/RealTalkDesign/` is the Swift design package; its files are
symlinks into the `systems/design` submodule. Use `RTColor.*`, `RTFont.*`, `RTRadius.*` and
`RTShadow.*`, never `Color(...)`, `Font.custom/system(...)`, literal `cornerRadius:` or literal
`.shadow(radius:...)`.

## No code comments

Code carries no comments: no line, block or doc comments, no `// MARK:` dividers, no
commented-out code. Name things so the code explains itself, put the why in the commit message
or PR description, and delete dead code. Machine-read directives such as
`// swift-tools-version` are allowed. A `PreToolUse` hook in `.claude/hooks/` blocks comments
in new writes.

## Design system is the only source of UI

All UI here comes from the `Realtalk-RE/design` repo, mounted as the `systems/design` git
submodule. Never hand-roll a color, font, radius, shadow, or a one-off version of a primitive
that already exists there. Rule 05 is "no new tokens". A `PreToolUse` hook blocks raw values.

- Only import, never redefine. Buttons, cards, tags, avatars and inputs already exist.
- Need something new and shared? Add it to the design repo as the per-platform triplet
  (`.svelte`, `.swift`, `.kt`), bump the submodule, then import it.
- `systems/design/README.md` lists the components; `systems/design/tokens/layout.md` holds the
  layout rules.

## Design references live in the design canvas

Any design reference the user names, such as "N11", "the Plus paywall" or "artboard 14", is an
artboard in the RealTalk Design System canvas artifact:
https://claude.ai/artifact/RADipNaw2sQ2ocq4Trebd5. Read the canvas index
(`project/canvas.json`) and the artboard's `.dc.html` source, with its dark and phone variants,
before building or judging anything. Build to the artboard's measurements, copy, states and
behaviour. Never say a reference isn't there until the canvas has been checked.

## Engineering rules

- Build UI from `systems/design` components and tokens. Never hand-roll a color, font, radius or shadow.
- Add no new dependency without a clear need.
- Run the `xcodebuild` command in `README.md` before calling work done.
- Update docs in the same change when behavior changes, and delete docs that become wrong.
- Never expose credentials. Do not read, print, copy or commit them.
- Ask before any destructive action, any production action, and any push.

## Production warnings

Pushing main in apps/web or apps/server deploys to production. Railway builds and ships every push to main automatically, and nothing stages it first. Check lint, tests and git status, commit only the files for the task, and get the owner's yes before pushing.

The local .env in apps/server points at the production database through an SSH tunnel (last confirmed by the owner in November 2026; nobody may open it to re-check), so writes, migrations and authenticated API tests run from a laptop hit production. Treat cargo run -p rt-dev -- migrate and cargo run -p rt-dev -- run as production changes unless the owner has confirmed otherwise. cargo run -p rt-dev -- test is safe: it ignores .env and uses a disposable container.

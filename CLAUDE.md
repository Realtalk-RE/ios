# apps/IOS — design system rule

See `/CLAUDE.md` (repo root) for the full rule: all UI here must be built by importing
components and tokens from `systems/design/` via the `RealTalkDesign` Swift package
(`Sources/RealTalkDesign/`, symlinked in) — never hand-rolled `Color(...)`, `Font.custom/
system(...)`, literal `cornerRadius:`, or literal `.shadow(radius:...)`. Use `RTColor.*`,
`RTFont.*`, `RTRadius.*`, `RTShadow.*` instead. A `PreToolUse` hook in this directory's
`.claude/settings.json` mechanically blocks the raw-value cases; see `systems/design/
README.md` for the component list.

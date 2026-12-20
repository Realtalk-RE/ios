# RealTalk iOS

SwiftUI iPhone app. The hub `AGENTS.md` (`../../AGENTS.md` from this repo root, or https://github.com/Realtalk-RE/realtalk) is the master copy of the engineering rules, production warnings and design canvas link. Read it first. This file holds only what is specific to this repo.

## Layout

- `App/RealTalk.xcodeproj` and `App/RealTalk/` are the app.
- `Sources/RealTalkDesign/` is the Swift design package. Every file in it is a symlink into the `systems/design` submodule (`Realtalk-RE/design`). Change a component in the design repo, then bump the submodule; never edit through the symlinks here.
- `Package.swift` builds the package against COET's map library, as `README.md` explains.

## Tokens

`systems/design/tokens/swiftui/Tokens.swift` is the only definition of the tokens. Use `RTColor.*`, `RTFont.*`, `RTRadius.*`, `RTShadow.*` and `RTState.*`. Never write `Color(...)`, `Font.custom(...)`, `Font.system(...)`, a literal `cornerRadius:` or a literal `.shadow(radius:...)`. `systems/design/README.md` lists the components.

A shared component that does not exist yet is added to the design repo as a `.svelte`, `.swift` and `.kt` triplet, then imported here.

## Hooks

`.claude/hooks/enforce-design-tokens.cjs` blocks raw colors, fonts, radii and shadows under `Sources/`. `.claude/hooks/ban-code-comments.cjs` blocks comments in new writes; `// swift-tools-version` is the one allowed directive.

## Build

Run the `xcodebuild` command in `README.md` before calling work done. There is no automated release.

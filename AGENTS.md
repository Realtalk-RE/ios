# RealTalk iOS

SwiftUI iPhone app. The hub `AGENTS.md` (`../../AGENTS.md` from this repo root, or https://github.com/Realtalk-RE/realtalk) is the master copy of the engineering rules, production warnings and design canvas link. Read it first. This file holds only what is specific to this repo.

## Layout

- `App/RealTalk.xcodeproj` and `App/RealTalk/` are the app (`com.realtalkrealestate.app`, iOS 18+).
- `Sources/RealTalkDesign/` is the Swift design package. Every file in it is a symlink into the `systems/design` submodule (`Realtalk-RE/design`). Change a component in the design repo, then bump the submodule; never edit through the symlinks here.
- `Package.swift` builds the package against COET's map library at `../../../../Libraries/COETMap/ios/COETMap`, so keep this repo at `COET/Projects/RealTalk/apps/ios` beside `COET/Libraries/COETMap`.

## Tokens

`systems/design/tokens/swiftui/Tokens.swift` is the only definition of the tokens. Use `RTColor.*`, `RTFont.*`, `RTRadius.*`, `RTShadow.*` and `RTState.*`. Never write `Color(...)`, `Font.custom(...)`, `Font.system(...)`, a literal `cornerRadius:` or a literal `.shadow(radius:...)`. `systems/design/components/` holds the components.

A shared component that does not exist yet is added to the design repo as a `.svelte`, `.swift` and `.kt` triplet, then imported here.

## Hooks

`.claude/hooks/enforce-design-tokens.cjs` blocks raw colors, fonts, radii and shadows under `Sources/`. `.claude/hooks/ban-code-comments.cjs` blocks comments in new writes; `// swift-tools-version` is the one allowed directive.

## Build

Clone with `--recurse-submodules`. The map library needs Xcode's Metal toolchain, installed once with `xcodebuild -downloadComponent MetalToolchain`. Run this from the repo root before calling work done:

```bash
xcodebuild -project App/RealTalk.xcodeproj -scheme RealTalk -destination 'generic/platform=iOS Simulator' build
```

There is no automated release.

## News

News reads the public feed at `https://www.realtalkrealestate.com/api/v1/articles`. Podcasts, Analyze, Map and You link to the website until their screens are built. Menu shows every section as a tile: Feed, Calculators, Map and Podcasts switch to their tab, and the rest open the website. Article pictures arrive with `api.realtalkrealestate.com` links, which do not load, so the app points them at the website host.

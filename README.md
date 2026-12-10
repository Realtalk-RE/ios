# RealTalk iOS

- `App/RealTalk.xcodeproj` is the iPhone app (`com.realtalkrealestate.app`, iOS 18+).
- `Sources/RealTalkDesign/` is the design system package, symlinked from the `systems/design` submodule (`Realtalk-RE/design`).

The app needs Xcode's Metal toolchain for the map library:

```bash
xcodebuild -downloadComponent MetalToolchain
```

Clone with submodules, then build from the repo root:

```bash
git clone --recurse-submodules https://github.com/Realtalk-RE/ios.git COET/Projects/RealTalk/apps/ios
```

The app builds against COET's map library through `../../../../Libraries/COETMap/ios/COETMap`,
so keep the repo at `COET/Projects/RealTalk/apps/ios` beside `COET/Libraries/COETMap`.

```bash
xcodebuild -project App/RealTalk.xcodeproj -scheme RealTalk -destination 'generic/platform=iOS Simulator' build
```

News reads the public feed at `https://www.realtalkrealestate.com/api/v1/articles`. Podcasts,
Analyze, Map and You link to the website until their screens are built.

Article pictures arrive with `api.realtalkrealestate.com` links, which do not load, so the app
points them at the website host.

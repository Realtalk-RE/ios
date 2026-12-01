# RealTalk iOS

- `App/RealTalk.xcodeproj` is the iPhone app (`com.realtalkrealestate.app`, iOS 18+).
- `Sources/RealTalkDesign/` is the design system package, symlinked from `systems/design`.

The app needs Xcode's Metal toolchain for the map library:

```bash
xcodebuild -downloadComponent MetalToolchain
```

Build it from `apps/IOS`:

```bash
xcodebuild -project App/RealTalk.xcodeproj -scheme RealTalk -destination 'generic/platform=iOS Simulator' build
```

News reads the public feed at `https://www.realtalkrealestate.com/api/v1/articles`. Podcasts,
Analyze, Map and You link to the website until their screens are built.

Article pictures arrive with `api.realtalkrealestate.com` links, which do not load, so the app
points them at the website host.

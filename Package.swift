// swift-tools-version: 6.0
import PackageDescription

let package = Package(
	name: "RealTalkDesign",
	// iOS 18 / macOS 15: the floor of COETMap's ImmersiveMap engine.
	platforms: [.iOS(.v18), .macOS(.v15)],
	products: [
		.library(name: "RealTalkDesign", targets: ["RealTalkDesign"])
	],
	dependencies: [
		// COET's shared map library (~/COET/Libraries/COETMap).
		.package(path: "../../../../Libraries/COETMap/ios/COETMap")
	],
	targets: [
		.target(
			name: "RealTalkDesign",
			dependencies: [.product(name: "COETMap", package: "COETMap")],
			path: "Sources/RealTalkDesign"
		)
	],
	// Tools 6.0 is for the iOS 18 platform floor; the components stay in Swift 5 mode.
	swiftLanguageModes: [.v5]
)

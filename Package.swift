// swift-tools-version: 6.0
import PackageDescription

let coetMapEngineFloor: [SupportedPlatform] = [.iOS(.v18), .macOS(.v15)]
let coetSharedMapLibrary = "../../../../Libraries/COETMap/ios/COETMap"
let componentLanguageModes: [SwiftLanguageMode] = [.v5]

let package = Package(
	name: "RealTalkDesign",
	platforms: coetMapEngineFloor,
	products: [
		.library(name: "RealTalkDesign", targets: ["RealTalkDesign"])
	],
	dependencies: [
		.package(path: coetSharedMapLibrary)
	],
	targets: [
		.target(
			name: "RealTalkDesign",
			dependencies: [.product(name: "COETMap", package: "COETMap")],
			path: "Sources/RealTalkDesign"
		)
	],
	swiftLanguageModes: componentLanguageModes
)

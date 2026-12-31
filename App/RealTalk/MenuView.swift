import RealTalkDesign
import SwiftUI

struct MenuItem: Identifiable {
	let id: String
	let label: String
	let path: String
	var tab: AppTab?

	var art: String { "menu-\(id)" }

	static let all = [
		MenuItem(id: "feed", label: "Feed", path: "/", tab: .today),
		MenuItem(id: "forums", label: "Forums", path: "/forums"),
		MenuItem(id: "calculators", label: "Calculators", path: "/analyze", tab: .analyze),
		MenuItem(id: "deals", label: "Deals", path: "/deals"),
		MenuItem(id: "map", label: "Map", path: "/map", tab: .map),
		MenuItem(id: "learn", label: "Learn", path: "/learn"),
		MenuItem(id: "podcasts", label: "Podcasts", path: "/podcasts", tab: .podcasts),
		MenuItem(id: "guides", label: "Free guides", path: "/guides"),
		MenuItem(id: "ask", label: "Ask David", path: "/ask"),
		MenuItem(id: "mentorship", label: "Mentorship", path: "/mentorship"),
		MenuItem(id: "people", label: "People", path: "/people"),
		MenuItem(id: "prices", label: "What did you pay?", path: "/prices"),
		MenuItem(id: "managers", label: "Manager reviews", path: "/managers"),
		MenuItem(id: "trust", label: "How we check", path: "/trust"),
		MenuItem(id: "plus", label: "RealTalk Plus", path: "/membership"),
		MenuItem(id: "sitemap", label: "Site map", path: "/site-map")
	]
}

struct MenuView: View {
	@Environment(\.openURL) private var openURL
	let openTab: (AppTab) -> Void

	private let columns = [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)]

	var body: some View {
		ScrollView {
			VStack(alignment: .leading, spacing: 0) {
				ScreenTitle("Menu")
				LazyVGrid(columns: columns, spacing: 12) {
					ForEach(MenuItem.all) { item in
						MenuTile(item: item) { open(item) }
					}
				}
				.padding(.horizontal, 20)
				.padding(.vertical, 8)
			}
		}
	}

	private func open(_ item: MenuItem) {
		if let tab = item.tab {
			openTab(tab)
		} else {
			openURL(Site.page(item.path))
		}
	}
}

private struct MenuTile: View {
	@Environment(\.colorScheme) private var scheme
	let item: MenuItem
	let action: () -> Void

	var body: some View {
		let shape = RoundedRectangle(cornerRadius: RTRadius.squircle24, style: .continuous)
		Button(action: action) {
			VStack(alignment: .leading, spacing: 16) {
				Text(item.label)
					.font(RTFont.body)
					.fontWeight(.semibold)
					.foregroundStyle(RTColor.ink(scheme))
					.multilineTextAlignment(.leading)
					.fixedSize(horizontal: false, vertical: true)
				Spacer(minLength: 0)
				Image(item.art)
					.resizable()
					.scaledToFit()
					.frame(width: 40, height: 40)
					.accessibilityHidden(true)
			}
			.frame(maxWidth: .infinity, minHeight: 112, alignment: .topLeading)
			.padding(16)
			.background(RTColor.paper(scheme), in: shape)
			.overlay(shape.strokeBorder(RTColor.line(scheme), lineWidth: 1))
			.contentShape(shape)
		}
		.buttonStyle(MenuTilePress())
		.accessibilityLabel(item.label)
	}
}

private struct MenuTilePress: ButtonStyle {
	func makeBody(configuration: Configuration) -> some View {
		configuration.label
			.scaleEffect(configuration.isPressed ? 0.97 : 1)
			.animation(.easeOut(duration: 0.15), value: configuration.isPressed)
	}
}

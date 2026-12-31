import RealTalkDesign
import SwiftUI

struct RootView: View {
	@Environment(\.colorScheme) private var scheme
	@State private var news = NewsModel()
	@State private var path: [Article] = []
	@State private var activeTab = AppTab.today.rawValue

	private var tab: AppTab {
		AppTab(rawValue: activeTab) ?? .today
	}

	var body: some View {
		NavigationStack(path: $path) {
			screen
				.frame(maxWidth: .infinity, maxHeight: .infinity)
				.background(RTColor.screen(scheme))
				.safeAreaInset(edge: .bottom, spacing: 0) {
					RTTabBar(tabs: AppTab.allCases.map(\.item), active: $activeTab, size: .full)
						.padding(.horizontal, 12)
				}
				.toolbar(.hidden, for: .navigationBar)
				.navigationDestination(for: Article.self) { ArticleView(article: $0) }
		}
		.task { await news.load() }
	}

	@ViewBuilder
	private var screen: some View {
		if tab == .today {
			NewsView(model: news) { path.append($0) }
		} else if tab == .menu {
			MenuView { activeTab = $0.rawValue }
		} else {
			WebOnlyView(tab: tab)
		}
	}
}

private struct WebOnlyView: View {
	@Environment(\.openURL) private var openURL
	let tab: AppTab

	var body: some View {
		VStack(spacing: 0) {
			ScreenTitle(tab.title)
			RTEmptyState(icon: tab.icon, title: "Not in the app yet", note: "Use it on the RealTalk website for now.") {
				RTButton(action: { openURL(Site.page(tab.webPath)) }) { Text("Open the website") }
			}
			Spacer()
		}
	}
}

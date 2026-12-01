import RealTalkDesign
import SwiftUI

struct NewsView: View {
	@Environment(\.colorScheme) private var scheme
	let model: NewsModel
	let open: (Article) -> Void

	var body: some View {
		ScrollView {
			LazyVStack(alignment: .leading, spacing: 0) {
				ScreenTitle("News")
				content
			}
		}
		.refreshable { await model.load() }
	}

	@ViewBuilder
	private var content: some View {
		switch model.state {
		case .loading:
			RTSkeleton(.post, count: 3)
				.padding(20)
		case .failed:
			RTEmptyState(icon: "info", title: "News didn’t load", note: "Check your connection and try again.") {
				RTButton(action: { Task { await model.retry() } }) { Text("Try again") }
			}
		case .loaded(let articles) where articles.isEmpty:
			RTEmptyState(icon: "today", title: "No stories yet")
		case .loaded(let articles):
			ForEach(articles) { article in
				RTStoryCard(
					author: article.author,
					staff: true,
					meta: "\(article.time) · \(article.readTime)",
					headline: article.headline,
					dek: article.dek,
					imageURL: article.coverURL,
					kicker: article.topicLabel,
					onSave: nil,
					onListen: nil,
					action: { open(article) }
				)
			}
		}
	}
}

struct ScreenTitle: View {
	@Environment(\.colorScheme) private var scheme
	private let title: String

	init(_ title: String) {
		self.title = title
	}

	var body: some View {
		Text(title)
			.font(RTFont.display)
			.tracking(RTFont.displayTracking)
			.foregroundStyle(RTColor.ink(scheme))
			.frame(maxWidth: .infinity, alignment: .leading)
			.padding(.horizontal, 20)
			.padding(.vertical, 8)
			.accessibilityAddTraits(.isHeader)
	}
}

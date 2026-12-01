import RealTalkDesign
import SwiftUI

struct ArticleView: View {
	@Environment(\.dismiss) private var dismiss
	@Environment(\.openURL) private var openURL
	let article: Article
	@State private var sharing = false

	var body: some View {
		RTArticleReader(
			variant: .phone,
			headline: article.headline,
			dek: article.dek,
			author: article.author,
			meta: "\(article.date) · \(article.readTime)",
			imageURL: article.coverURL,
			imageAlt: article.cover?.alt ?? "",
			sections: article.readerSections,
			sourcesLabel: article.outlet.isEmpty ? "" : "Source: \(article.outlet)",
			onBack: { dismiss() },
			onSave: nil,
			onShare: { sharing = true },
			onSources: openSource,
			onDownload: nil
		)
		.toolbar(.hidden, for: .navigationBar)
		.sheet(isPresented: $sharing) {
			ShareSheet(url: article.page)
				.presentationDetents([.medium, .large])
		}
	}

	private func openSource() {
		guard let url = URL(string: article.sourcesHref) else { return }
		openURL(url)
	}
}

private struct ShareSheet: UIViewControllerRepresentable {
	let url: URL

	func makeUIViewController(context: Context) -> UIActivityViewController {
		UIActivityViewController(activityItems: [url], applicationActivities: nil)
	}

	func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

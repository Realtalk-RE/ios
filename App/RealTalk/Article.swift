import Foundation
import RealTalkDesign

struct Article: Decodable, Hashable, Identifiable {
	struct Section: Decodable, Hashable {
		let layout: String?
		let parts: [Part]
	}

	struct Part: Decodable, Hashable {
		let heading: String?
		let text: String?
		let image: Picture?
	}

	struct Picture: Decodable, Hashable {
		let url: String
		let alt: String?
		let caption: String?
	}

	let id: String
	let slug: String
	let topicLabel: String
	let headline: String
	let dek: String
	let author: String
	let outlet: String
	let time: String
	let date: String
	let sourcesHref: String
	let readMinutes: Int
	let body: [Section]

	var cover: Picture? {
		body.lazy.flatMap(\.parts).compactMap(\.image).first
	}

	var coverURL: URL? {
		cover.flatMap { Site.picture($0.url) }
	}

	var page: URL {
		Site.page("/news/\(slug)")
	}

	var readTime: String {
		"\(readMinutes) min read"
	}

	var readerSections: [RTArticleSection] {
		let cover = cover
		return body.compactMap { section in
			let parts = section.parts.flatMap { part in
				Self.readerParts(part, skipping: cover)
			}
			guard !parts.isEmpty else { return nil }
			return RTArticleSection(layout: Self.layout(section.layout), parts: parts)
		}
	}

	private static func readerParts(_ part: Part, skipping cover: Picture?) -> [RTArticlePart] {
		var parts: [RTArticlePart] = []
		if let heading = part.heading, !heading.isEmpty {
			parts.append(.heading(heading))
		}
		if let text = part.text, !text.isEmpty {
			parts.append(.paragraph(text))
		}
		if let picture = part.image, picture != cover, let url = Site.picture(picture.url) {
			parts.append(.image(RTArticleImage(url: url, alt: picture.alt ?? "", caption: picture.caption ?? "")))
		}
		return parts
	}

	private static func layout(_ name: String?) -> RTArticleLayout {
		switch name {
		case "image-left": .imageLeft
		case "image-right": .imageRight
		case "text-left": .textLeft
		case "text-right": .textRight
		default: .stack
		}
	}
}

enum ArticleService {
	private struct Feed: Decodable {
		let articles: [Article]
	}

	static func published() async throws -> [Article] {
		let (data, response) = try await URLSession.shared.data(from: Site.page("/api/v1/articles"))
		guard (response as? HTTPURLResponse)?.statusCode == 200 else {
			throw URLError(.badServerResponse)
		}
		let decoder = JSONDecoder()
		decoder.keyDecodingStrategy = .convertFromSnakeCase
		return try decoder.decode(Feed.self, from: data).articles
	}
}

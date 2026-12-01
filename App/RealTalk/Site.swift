import Foundation

enum Site {
	static let origin = URL(string: "https://www.realtalkrealestate.com")!
	static let articlePicturePath = "/api/v1/article-images/"

	static func page(_ path: String) -> URL {
		origin.appending(path: path)
	}

	static func picture(_ link: String) -> URL? {
		guard let url = URL(string: link) else { return nil }
		guard url.path().hasPrefix(articlePicturePath) else { return url }
		return page(url.path())
	}
}

import Observation

@MainActor
@Observable
final class NewsModel {
	enum State {
		case loading
		case failed
		case loaded([Article])
	}

	private(set) var state: State = .loading

	func load() async {
		do {
			state = .loaded(try await ArticleService.published())
		} catch {
			if case .loaded = state { return }
			state = .failed
		}
	}

	func retry() async {
		state = .loading
		await load()
	}
}

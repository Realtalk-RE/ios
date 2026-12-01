import RealTalkDesign

enum AppTab: String, CaseIterable {
	case today, podcasts, analyze, map, you

	var title: String {
		rawValue.capitalized
	}

	var icon: String {
		switch self {
		case .today: "home"
		case .podcasts: "podcasts"
		case .analyze: "analyze"
		case .map: "pin"
		case .you: "account"
		}
	}

	var webPath: String {
		switch self {
		case .today: "/"
		case .podcasts: "/podcasts"
		case .analyze: "/analyze"
		case .map: "/map"
		case .you: "/me"
		}
	}

	var item: RTTabBarItem {
		RTTabBarItem(id: rawValue, icon: icon, label: title)
	}
}

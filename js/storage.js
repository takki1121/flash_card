// storage.js
// localStorageへの保存・復元・リセットを担当するファイル。
(function () {
	var STORAGE_KEY = "flashcard-app-state";
	var STORAGE_VERSION = 1;
	var CARD_STORAGE_KEY = "flashcard-app-cards";
	var ANSWER_UNANSWERED = "unanswered";

	// 未回答で初期化した配列を作る。
	function createEmptyAnswers(totalCount) {
		var answers = [];
		for (var i = 0; i < totalCount; i += 1) {
			answers.push(ANSWER_UNANSWERED);
		}
		return answers;
	}

	// 保存用の状態をそのままJSONにして保存する。
	function saveState(state) {
		if (!state || typeof state.totalCount !== "number") {
			return false;
		}

		var payload = {
			version: STORAGE_VERSION,
			currentIndex: state.currentIndex || 0,
			answers: Array.isArray(state.answers) ? state.answers : createEmptyAnswers(state.totalCount),
			totalCount: state.totalCount,
		};

		localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
		return true;
	}

	// 保存データを読み込み、仕様に合わない場合はnullを返す。
	function loadState(expectedTotalCount) {
		var raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			return null;
		}

		var parsed;
		try {
			parsed = JSON.parse(raw);
		} catch (error) {
			return null;
		}

		if (!parsed || parsed.version !== STORAGE_VERSION) {
			return null;
		}

		if (typeof expectedTotalCount === "number" && parsed.totalCount !== expectedTotalCount) {
			return null;
		}

		if (typeof parsed.totalCount !== "number" || parsed.totalCount <= 0) {
			return null;
		}

		var currentIndex = typeof parsed.currentIndex === "number" ? parsed.currentIndex : 0;
		if (currentIndex < 0 || currentIndex >= parsed.totalCount) {
			currentIndex = 0;
		}

		var answers = Array.isArray(parsed.answers) ? parsed.answers.slice() : createEmptyAnswers(parsed.totalCount);
		if (answers.length !== parsed.totalCount) {
			answers = createEmptyAnswers(parsed.totalCount);
		}

		// 不正な値が混ざっていても安全な値にそろえる。
		for (var i = 0; i < answers.length; i += 1) {
			if (answers[i] !== "correct" && answers[i] !== "incorrect") {
				answers[i] = ANSWER_UNANSWERED;
			}
		}

		return {
			version: parsed.version,
			currentIndex: currentIndex,
			answers: answers,
			totalCount: parsed.totalCount,
		};
	}

	// 問題データ(カード配列)を保存する。
	function saveCards(cards) {
		if (!Array.isArray(cards) || cards.length === 0) {
			return false;
		}

		var normalized = [];
		for (var i = 0; i < cards.length; i += 1) {
			var card = cards[i];
			if (!card || typeof card.question !== "string" || typeof card.answer !== "string") {
				continue;
			}

			var question = card.question.trim();
			var answer = card.answer.trim();
			if (!question || !answer) {
				continue;
			}

			normalized.push({ question: question, answer: answer });
		}

		if (normalized.length === 0) {
			return false;
		}

		var payload = {
			version: STORAGE_VERSION,
			cards: normalized,
		};
		localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(payload));
		return true;
	}

	// 保存済みの問題データを読み込む。
	function loadCards() {
		var raw = localStorage.getItem(CARD_STORAGE_KEY);
		if (!raw) {
			return null;
		}

		var parsed;
		try {
			parsed = JSON.parse(raw);
		} catch (error) {
			return null;
		}

		if (!parsed || parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.cards) || parsed.cards.length === 0) {
			return null;
		}

		var cards = [];
		for (var i = 0; i < parsed.cards.length; i += 1) {
			var card = parsed.cards[i];
			if (!card || typeof card.question !== "string" || typeof card.answer !== "string") {
				continue;
			}

			var question = card.question.trim();
			var answer = card.answer.trim();
			if (!question || !answer) {
				continue;
			}

			cards.push({ question: question, answer: answer });
		}

		if (cards.length === 0) {
			return null;
		}

		return cards;
	}

	// 保存済みの問題データを削除する。
	function resetCards() {
		localStorage.removeItem(CARD_STORAGE_KEY);
	}

	// 保存データを完全に削除する。
	function resetState() {
		localStorage.removeItem(STORAGE_KEY);
	}

	// 他ファイルから使えるようにグローバルへ公開する。
	window.FlashcardStorage = {
		STORAGE_KEY: STORAGE_KEY,
		STORAGE_VERSION: STORAGE_VERSION,
		CARD_STORAGE_KEY: CARD_STORAGE_KEY,
		ANSWER_UNANSWERED: ANSWER_UNANSWERED,
		createEmptyAnswers: createEmptyAnswers,
		saveState: saveState,
		loadState: loadState,
		saveCards: saveCards,
		loadCards: loadCards,
		resetCards: resetCards,
		resetState: resetState,
	};
})();

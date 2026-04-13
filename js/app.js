// app.js
// アプリ全体の初期化と状態管理を担当するファイル。
(function () {
	var root = document.getElementById("app");
	var cards = [];
	var state = null;
	var unbindKeyboardHandlers = null;
	var unbindTapHandler = null;
	var unbindSwipeHandlers = null;

	// 画面用の状態を作る。
	function createState(totalCount, restoredState) {
		var answers = restoredState && Array.isArray(restoredState.answers)
			? restoredState.answers.slice()
			: FlashcardStorage.createEmptyAnswers(totalCount);

		if (answers.length !== totalCount) {
			answers = FlashcardStorage.createEmptyAnswers(totalCount);
		}

		return {
			screen: "study",
			currentIndex: restoredState && typeof restoredState.currentIndex === "number" ? restoredState.currentIndex : 0,
			side: "question",
			answers: answers,
			totalCount: totalCount,
			message: "",
		};
	}

	// 現在のカードを状態に反映する。
	function syncCurrentCard() {
		state.card = cards[state.currentIndex] || null;
	}

	// 現在の状態を保存する。
	function saveCurrentState() {
		FlashcardStorage.saveState({
			currentIndex: state.currentIndex,
			answers: state.answers,
			totalCount: state.totalCount,
		});
	}

	// 現在の画面を描画する。
	function renderCurrentView() {
		if (!root || !state) {
			return;
		}

		if (state.screen === "error") {
			FlashcardView.renderErrorView(root, state.message);
			return;
		}

		if (state.screen === "result") {
			FlashcardView.renderResultView(root, state, {
				onRestart: restartFromBeginning,
			});
			return;
		}

		syncCurrentCard();
		FlashcardView.renderStudyView(root, state, {
			onReset: resetAll,
			onCorrect: function () {
				setAnswer("correct");
			},
			onIncorrect: function () {
				setAnswer("incorrect");
			},
		});
	}

	// 学習画面で問題文と答え文を切り替える。
	function toggleSide() {
		if (!state || state.screen !== "study") {
			return;
		}

		state.side = state.side === "question" ? "answer" : "question";
		renderCurrentView();
	}

	// 次のカードへ進む。
	function goNext() {
		if (!state || state.screen !== "study") {
			return;
		}

		if (state.currentIndex >= state.totalCount - 1) {
			state.screen = "result";
			state.side = "question";
			saveCurrentState();
			renderCurrentView();
			return;
		}

		state.currentIndex += 1;
		state.side = "question";
		syncCurrentCard();
		saveCurrentState();
		renderCurrentView();
	}

	// 前のカードへ戻る。
	function goPrev() {
		if (!state || state.screen !== "study") {
			return;
		}

		if (state.currentIndex <= 0) {
			return;
		}

		state.currentIndex -= 1;
		state.side = "question";
		syncCurrentCard();
		saveCurrentState();
		renderCurrentView();
	}

	// 正解/不正解を設定する。
	function setAnswer(status) {
		if (!state || state.screen !== "study") {
			return;
		}

		if (status !== "correct" && status !== "incorrect") {
			return;
		}

		state.answers[state.currentIndex] = status;
		saveCurrentState();
		renderCurrentView();
	}

	// 最初からやり直す。
	function restartFromBeginning() {
		if (!state) {
			return;
		}

		state.screen = "study";
		state.currentIndex = 0;
		state.side = "question";
		state.answers = FlashcardStorage.createEmptyAnswers(state.totalCount);
		syncCurrentCard();
		FlashcardStorage.resetState();
		saveCurrentState();
		renderCurrentView();
	}

	// 保存データを全部消して初期状態に戻す。
	function resetAll() {
		if (!state) {
			return;
		}

		FlashcardStorage.resetState();
		state.screen = "study";
		state.currentIndex = 0;
		state.side = "question";
		state.answers = FlashcardStorage.createEmptyAnswers(state.totalCount);
		syncCurrentCard();
		renderCurrentView();
	}

	// 入力イベントをまとめて登録する。
	function bindInputHandlers() {
		if (unbindKeyboardHandlers) {
			unbindKeyboardHandlers();
		}
		if (unbindTapHandler) {
			unbindTapHandler();
		}
		if (unbindSwipeHandlers) {
			unbindSwipeHandlers();
		}

		unbindKeyboardHandlers = FlashcardInput.bindKeyboardHandlers({
			getState: function () {
				return state;
			},
			onNext: goNext,
			onPrev: goPrev,
			onToggleSide: toggleSide,
		});

		unbindTapHandler = FlashcardInput.bindTapHandler(root, {
			getState: function () {
				return state;
			},
			onToggleSide: toggleSide,
		});

		unbindSwipeHandlers = FlashcardInput.bindSwipeHandlers(root, {
			getState: function () {
				return state;
			},
			onNext: goNext,
			onPrev: goPrev,
		});
	}

	// 画面サイズ変更時に描画し直す。
	function bindResizeHandler() {
		window.addEventListener("resize", function () {
			renderCurrentView();
		});
	}

	// アプリを初期化する。
	async function initApp() {
		if (!root) {
			return;
		}

		var loadResult = await FlashcardData.loadCards();
		if (!loadResult.ok) {
			state = {
				screen: "error",
				message: loadResult.message,
			};
			FlashcardView.renderErrorView(root, loadResult.message);
			return;
		}

		cards = loadResult.cards;
		var restoredState = FlashcardStorage.loadState(loadResult.totalCount);
		state = createState(loadResult.totalCount, restoredState);
		if (restoredState) {
			state.currentIndex = restoredState.currentIndex;
			state.answers = restoredState.answers.slice();
		}

		syncCurrentCard();
		bindInputHandlers();
		bindResizeHandler();
		renderCurrentView();
	}

	// 他ファイルから使えるようにグローバルへ公開する。
	window.FlashcardApp = {
		initApp: initApp,
		getState: function () {
			return state;
		},
	};

	// 読み込み完了後に開始する。
	initApp();
})();

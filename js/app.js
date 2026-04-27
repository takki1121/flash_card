// app.js
// アプリ全体の初期化と状態管理を担当するファイル。
(function () {
	var root = document.getElementById("app");
	var cards = [];
	var state = null;
	var unbindKeyboardHandlers = null;
	var unbindTapHandler = null;
	var unbindSwipeHandlers = null;

	// 不正解カードの一覧を作る。
	function getIncorrectCardIndexes() {
		var indexes = [];
		for (var i = 0; i < state.answers.length; i += 1) {
			if (state.answers[i] === "incorrect") {
				indexes.push(i);
			}
		}
		return indexes;
	}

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
			displayIndex: 0,
			displayTotalCount: totalCount,
			reviewCardIndexes: [],
			reviewCursor: 0,
			message: "",
		};
	}

	// 表示用の進捗を状態へ反映する。
	function syncDisplayProgress() {
		if (state.screen === "incorrectReview") {
			state.displayIndex = state.reviewCursor;
			state.displayTotalCount = state.reviewCardIndexes.length;
			return;
		}

		state.displayIndex = state.currentIndex;
		state.displayTotalCount = state.totalCount;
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
				onReset: resetAll,
				onReviewIncorrect: startIncorrectReview,
			});
			return;
		}

		if (state.screen === "incorrectReview") {
			syncDisplayProgress();
			FlashcardView.renderStudyView(root, state, {
				onReset: resetAll,
				onRestart: restartFromBeginning,
				onReviewIncorrect: startIncorrectReview,
				onBackToResult: backToResultScreen,
				onCorrect: function () {
					setAnswer("correct");
				},
				onIncorrect: function () {
					setAnswer("incorrect");
				},
			});
			return;
		}

		syncCurrentCard();
		syncDisplayProgress();
		FlashcardView.renderStudyView(root, state, {
			onReset: resetAll,
			onRestart: restartFromBeginning,
			onReviewIncorrect: startIncorrectReview,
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
		if (!state || (state.screen !== "study" && state.screen !== "incorrectReview")) {
			return;
		}

		state.side = state.side === "question" ? "answer" : "question";
		renderCurrentView();
	}

	// 次のカードへ進む。
	function goNext() {
		if (!state || (state.screen !== "study" && state.screen !== "incorrectReview")) {
			return;
		}

		if (state.screen === "incorrectReview") {
			if (state.reviewCursor >= state.reviewCardIndexes.length - 1) {
				backToResultScreen();
				return;
			}

			state.reviewCursor += 1;
			state.currentIndex = state.reviewCardIndexes[state.reviewCursor];
			state.side = "question";
			syncCurrentCard();
			syncDisplayProgress();
			saveCurrentState();
			renderCurrentView();
			return;
		}

		if (state.currentIndex >= state.totalCount - 1) {
			state.screen = "result";
			state.side = "question";
			syncDisplayProgress();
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
		if (!state || (state.screen !== "study" && state.screen !== "incorrectReview")) {
			return;
		}

		if (state.screen === "incorrectReview") {
			if (state.reviewCursor <= 0) {
				return;
			}

			state.reviewCursor -= 1;
			state.currentIndex = state.reviewCardIndexes[state.reviewCursor];
			state.side = "question";
			syncCurrentCard();
			syncDisplayProgress();
			saveCurrentState();
			renderCurrentView();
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
		if (!state || (state.screen !== "study" && state.screen !== "incorrectReview")) {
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
		state.reviewCardIndexes = [];
		state.reviewCursor = 0;
		syncDisplayProgress();
		syncCurrentCard();
		saveCurrentState();
		renderCurrentView();
	}

	// 結果画面へ戻る。
	function backToResultScreen() {
		if (!state) {
			return;
		}

		state.screen = "result";
		state.side = "question";
		syncDisplayProgress();
		renderCurrentView();
	}

	// 不正解カードだけのレビュー画面へ入る。
	function startIncorrectReview() {
		if (!state || state.screen === "error") {
			return;
		}

		var incorrectIndexes = getIncorrectCardIndexes();
		if (incorrectIndexes.length === 0) {
			return;
		}

		state.screen = "incorrectReview";
		state.reviewCardIndexes = incorrectIndexes;
		state.reviewCursor = 0;
		state.currentIndex = incorrectIndexes[0];
		state.side = "question";
		syncCurrentCard();
		syncDisplayProgress();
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
		state.reviewCardIndexes = [];
		state.reviewCursor = 0;
		syncDisplayProgress();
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
		syncDisplayProgress();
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

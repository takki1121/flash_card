// view.js
// 画面描画を担当するファイル。
(function () {
	// 既存の表示を消してから描画する。
	function clearRoot(root) {
		root.innerHTML = "";
	}

	// 1始まりの進捗表示を作る。
	function formatProgress(currentIndex, totalCount) {
		return String(currentIndex + 1) + " / " + String(totalCount);
	}

	// 回答状況の件数をまとめて数える。
	function getAnswerStats(answers) {
		var stats = {
			correct: 0,
			incorrect: 0,
			unanswered: 0,
			answered: 0,
		};

		for (var i = 0; i < answers.length; i += 1) {
			var answer = answers[i];
			if (answer === "correct") {
				stats.correct += 1;
				stats.answered += 1;
			} else if (answer === "incorrect") {
				stats.incorrect += 1;
				stats.answered += 1;
			} else {
				stats.unanswered += 1;
			}
		}

		return stats;
	}

	// 正答率を整数パーセントで返す。
	function getAccuracyPercent(stats) {
		if (stats.answered === 0) {
			return 0;
		}

		return Math.round((stats.correct / stats.answered) * 100);
	}

	// 画面向きに応じてクラスを切り替える。
	function applyOrientationClasses(wrapper) {
		var isLandscape = window.innerWidth > window.innerHeight;
		wrapper.className = isLandscape ? "flex flex-col gap-4 md:flex-row md:items-start" : "flex flex-col gap-4";
	}

	// 共通のカード枠を作る。
	function createPanel() {
		var panel = document.createElement("section");
		panel.className = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200";
		return panel;
	}

	// 共通のボタンを作る。
	function createButton(label, className, onClick, isDisabled) {
		var button = document.createElement("button");
		button.type = "button";
		button.textContent = label;
		button.className = className;
		if (isDisabled) {
			button.disabled = true;
		}
		if (typeof onClick === "function") {
			button.addEventListener("click", onClick);
		}
		return button;
	}

	// 確認モーダルを表示する。
	function openConfirmModal(options) {
		var title = (options && options.title) || "確認";
		var message = (options && options.message) || "この操作を実行しますか？";
		var onConfirm = options && options.onConfirm;

		var overlay = document.createElement("div");
		overlay.className = "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4";

		var dialog = document.createElement("div");
		dialog.className = "w-full max-w-sm rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200";

		var titleEl = document.createElement("h3");
		titleEl.className = "text-base font-bold text-slate-900";
		titleEl.textContent = title;

		var messageEl = document.createElement("p");
		messageEl.className = "mt-2 text-sm text-slate-600";
		messageEl.textContent = message;

		var actions = document.createElement("div");
		actions.className = "mt-4 grid grid-cols-2 gap-2";

		var cancelButton = createButton("キャンセル", "rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200", function () {
			document.body.removeChild(overlay);
		});

		var okButton = createButton("リセットする", "rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700", function () {
			document.body.removeChild(overlay);
			if (typeof onConfirm === "function") {
				onConfirm();
			}
		});

		actions.appendChild(cancelButton);
		actions.appendChild(okButton);

		dialog.appendChild(titleEl);
		dialog.appendChild(messageEl);
		dialog.appendChild(actions);
		overlay.appendChild(dialog);

		overlay.addEventListener("click", function (event) {
			if (event.target === overlay) {
				document.body.removeChild(overlay);
			}
		});

		document.body.appendChild(overlay);
	}

	// 下部固定タブバーを作る。
	function createBottomTabBar(state, actions) {
		var stats = getAnswerStats(state.answers || []);

		var nav = document.createElement("nav");
		nav.className = "fixed inset-x-0 bottom-0 z-40";

		var shell = document.createElement("div");
		shell.className = "mx-auto w-full max-w-3xl px-4 pb-4";

		var bar = document.createElement("div");
		bar.className = "grid grid-cols-5 gap-2 rounded-2xl bg-white/95 p-2 shadow-lg ring-1 ring-slate-200 backdrop-blur";

		// 左端: 進捗表示（学習/レビューは現在/総数、結果画面は総数/総数）
		var progressWrap = document.createElement("div");
		progressWrap.className = "flex items-center justify-center text-sm font-medium text-slate-600 px-2";
		var progressText = document.createElement("span");
		if (state && state.screen === "result") {
			progressText.textContent = String(state.totalCount) + " / " + String(state.totalCount);
		} else {
			var dispIndex = typeof state.displayIndex === "number" ? state.displayIndex : state.currentIndex;
			var dispTotal = typeof state.displayTotalCount === "number" ? state.displayTotalCount : state.totalCount;
			progressText.textContent = formatProgress(dispIndex, dispTotal);
		}
		progressWrap.appendChild(progressText);
		bar.appendChild(progressWrap);

		function createTabButton(iconClass, label, onClick, isDisabled) {
			var button = document.createElement("button");
			button.type = "button";
			button.className =
				"flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold " +
				(isDisabled
					? "cursor-not-allowed text-slate-300"
					: "text-slate-700 hover:bg-slate-100 active:scale-[0.98]");
			button.disabled = !!isDisabled;

			if (!isDisabled && typeof onClick === "function") {
				button.addEventListener("click", onClick);
			}

			var icon = document.createElement("i");
			icon.className = iconClass + " text-base";

			var text = document.createElement("span");
			text.textContent = label;

			button.appendChild(icon);
			button.appendChild(text);
			return button;
		}

		// 再開ボタン
		bar.appendChild(createTabButton("fa-solid fa-rotate-left", "はじめに戻る", actions && actions.onRestart, false));
		// 不正解のみ（中央）
		bar.appendChild(
			createTabButton("fa-solid fa-triangle-exclamation", "不正解のみ", actions && actions.onReviewIncorrect, stats.incorrect === 0)
		);
		// 任意CSVのアップロード
		bar.appendChild(createTabButton("fa-solid fa-file-arrow-up", "問題をアップロード", actions && actions.onUploadCsv, false));
		// リセットは右端に移動。押下時は確認ダイアログを表示する。
		bar.appendChild(
			createTabButton(
				"fa-solid fa-trash",
				"リセット",
				function () {
					if (!actions || typeof actions.onReset !== "function") return;
					openConfirmModal({
						title: "回答をリセット",
						message: "すべての回答をリセットして最初からに戻しますか？",
						onConfirm: actions.onReset,
					});
				},
				false
			)
		);

		shell.appendChild(bar);
		nav.appendChild(shell);
		return nav;
	}

	// 学習画面を描画する。
	function renderStudyView(root, state, actions) {
		clearRoot(root);

		var outer = document.createElement("div");
		outer.className = "space-y-4";
		applyOrientationClasses(outer);

		var header = createPanel();
		header.className += " flex flex-wrap items-center justify-between gap-3";

		var displayIndex = typeof state.displayIndex === "number" ? state.displayIndex : state.currentIndex;
		var displayTotalCount = typeof state.displayTotalCount === "number" ? state.displayTotalCount : state.totalCount;

		var leftHeader = document.createElement("div");
		leftHeader.className = "flex items-center gap-2";



		if (state.screen === "incorrectReview") {
			var reviewBadge = document.createElement("span");
			reviewBadge.className = "rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700";
			reviewBadge.textContent = "不正解のみ";
			leftHeader.appendChild(reviewBadge);
		}

		var rightHeader = document.createElement("div");
		rightHeader.className = "flex items-center gap-2";

		if (state.screen === "incorrectReview" && actions && actions.onBackToResult) {
			var backButton = createButton(
				"結果へ戻る",
				"rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700",
				actions.onBackToResult
			);
			rightHeader.appendChild(backButton);
		}

		header.appendChild(leftHeader);
		header.appendChild(rightHeader);

		var card = createPanel();
		card.className += " min-h-64 flex-1";

		var label = document.createElement("p");
		label.className = "mb-3 text-xs font-bold tracking-widest text-slate-400";
		label.textContent = state.side === "answer" ? "答え" : "問題";

		var content = document.createElement("div");
		content.className = "flex min-h-48 items-center justify-center whitespace-pre-wrap text-center text-2xl font-semibold leading-relaxed text-slate-900";
		content.textContent = state.side === "answer" ? state.card.answer : state.card.question;

		card.appendChild(label);

		// 不正解のみレビュー中はカード内に目立つバッジを表示する
		if (state && state.screen === "incorrectReview") {
			var cardBadge = document.createElement("div");
			cardBadge.className = "mb-3 inline-flex items-center rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700";
			cardBadge.textContent = "不正解のみモード";
			card.appendChild(cardBadge);
		}

		card.appendChild(content);

		var footer = document.createElement("div");
		footer.className = "grid grid-cols-2 gap-3";

		var correctState = state.answers[state.currentIndex] === "correct";
		var incorrectState = state.answers[state.currentIndex] === "incorrect";

		var correctClass = "rounded-2xl px-4 py-3 text-base font-bold text-white ";
		if (correctState) {
			correctClass += "bg-emerald-600";
		} else if (incorrectState) {
			// 相手が選択済みのときは薄く表示
			correctClass += "bg-emerald-500 opacity-40";
		} else {
			correctClass += "bg-emerald-500 hover:bg-emerald-600";
		}

		var incorrectClass = "rounded-2xl px-4 py-3 text-base font-bold text-white ";
		if (incorrectState) {
			incorrectClass += "bg-rose-600";
		} else if (correctState) {
			// 相手が選択済みのときは薄く表示
			incorrectClass += "bg-rose-500 opacity-40";
		} else {
			incorrectClass += "bg-rose-500 hover:bg-rose-600";
		}

		var correctButton = createButton("正解", correctClass, actions && actions.onCorrect);
		var incorrectButton = createButton("不正解", incorrectClass, actions && actions.onIncorrect);

		if (state.side === "answer") {
			footer.appendChild(correctButton);
			footer.appendChild(incorrectButton);
			card.appendChild(footer);
		}

		outer.appendChild(card);

		root.appendChild(outer);
		root.appendChild(createBottomTabBar(state, actions));
	}

	// 結果画面を描画する。
	function renderResultView(root, state, actions) {
		clearRoot(root);

		var stats = getAnswerStats(state.answers);
		var accuracy = getAccuracyPercent(stats);

		var outer = document.createElement("div");
		outer.className = "space-y-4";



		var summary = createPanel();
		summary.className += " space-y-3";

		var accuracyText = document.createElement("p");
		accuracyText.className = "text-lg font-semibold text-slate-900";
		accuracyText.textContent = "正答率: " + String(accuracy) + "%";

		var answeredText = document.createElement("p");
		answeredText.className = "text-sm text-slate-700";
		answeredText.textContent = "回答済み: " + String(stats.answered) + "件";

		var unansweredText = document.createElement("p");
		unansweredText.className = "text-sm text-slate-700";
		unansweredText.textContent = "未回答: " + String(stats.unanswered) + "件";

		summary.appendChild(accuracyText);
		summary.appendChild(answeredText);
		summary.appendChild(unansweredText);

		var incorrectPanel = createPanel();
		incorrectPanel.className += " space-y-3";

		var incorrectTitle = document.createElement("p");
		incorrectTitle.className = "text-sm font-bold text-slate-900";
		incorrectTitle.textContent = "不正解カード番号";

		var incorrectList = document.createElement("div");
		incorrectList.className = "flex flex-wrap gap-2";

		var hasIncorrect = false;
		for (var i = 0; i < state.answers.length; i += 1) {
			if (state.answers[i] === "incorrect") {
				hasIncorrect = true;
				var tag = document.createElement("span");
				tag.className = "rounded-full bg-rose-100 px-3 py-1 text-sm font-medium text-rose-700";
				tag.textContent = String(i + 1);
				incorrectList.appendChild(tag);
			}
		}

		if (!hasIncorrect) {
			var noneText = document.createElement("p");
			noneText.className = "text-sm text-slate-500";
			noneText.textContent = "なし";
			incorrectList.appendChild(noneText);
		}

		incorrectPanel.appendChild(incorrectTitle);
		incorrectPanel.appendChild(incorrectList);


		outer.appendChild(summary);
		outer.appendChild(incorrectPanel);

		root.appendChild(outer);
		root.appendChild(createBottomTabBar(state, actions));
	}

	// エラー画面を描画する。
	function renderErrorView(root, message) {
		clearRoot(root);

		var panel = createPanel();
		panel.className += " flex min-h-64 items-center justify-center";

		var text = document.createElement("p");
		text.className = "text-lg font-semibold text-rose-600";
		text.textContent = message || "エラー、問題を入れてください";

		panel.appendChild(text);
		root.appendChild(panel);
	}

	// 他ファイルから使えるようにグローバルへ公開する。
	window.FlashcardView = {
		clearRoot: clearRoot,
		formatProgress: formatProgress,
		getAnswerStats: getAnswerStats,
		getAccuracyPercent: getAccuracyPercent,
		applyOrientationClasses: applyOrientationClasses,
		renderStudyView: renderStudyView,
		renderResultView: renderResultView,
		renderErrorView: renderErrorView,
	};
})();

// input.js
// キーボード・タップ・スワイプ入力を担当するファイル。
(function () {
	// 学習画面かどうかを確認する。
	function isStudyScreen(state) {
		return state && (state.screen === "study" || state.screen === "incorrectReview");
	}

	// キーボード操作を登録する。
	function bindKeyboardHandlers(actions) {
		function onKeyDown(event) {
			if (!actions || typeof actions.getState !== "function") {
				return;
			}

			var state = actions.getState();
			if (!state) {
				return;
			}

			if (event.key === "ArrowRight") {
				event.preventDefault();
				if (typeof actions.onNext === "function") {
					actions.onNext();
				}
				return;
			}

			if (event.key === "ArrowLeft") {
				event.preventDefault();
				if (typeof actions.onPrev === "function") {
					actions.onPrev();
				}
				return;
			}

			// 上矢印は学習画面だけで面切り替えに使う。
			if (event.key === "ArrowUp" && isStudyScreen(state)) {
				event.preventDefault();
				if (typeof actions.onToggleSide === "function") {
					actions.onToggleSide();
				}
			}
		}

		window.addEventListener("keydown", onKeyDown);

		// 後で解除できるようにする。
		return function unbindKeyboardHandlers() {
			window.removeEventListener("keydown", onKeyDown);
		};
	}

	// タップ操作を登録する。
	function bindTapHandler(root, actions) {
		function onClick(event) {
			if (!actions || typeof actions.getState !== "function") {
				return;
			}

			var state = actions.getState();
			if (!isStudyScreen(state)) {
				return;
			}

			// ボタンのクリックは面切り替えに使わない。
			if (event.target && typeof event.target.closest === "function" && event.target.closest("button")) {
				return;
			}

			if (typeof actions.onToggleSide === "function") {
				actions.onToggleSide();
			}
		}

		root.addEventListener("click", onClick);

		// 後で解除できるようにする。
		return function unbindTapHandler() {
			root.removeEventListener("click", onClick);
		};
	}

	// スワイプ操作を登録する。
	function bindSwipeHandlers(root, actions) {
		var touchState = {
			startX: 0,
			startY: 0,
			lastX: 0,
			lastY: 0,
			active: false,
		};

		function resetTouchState() {
			touchState.startX = 0;
			touchState.startY = 0;
			touchState.lastX = 0;
			touchState.lastY = 0;
			touchState.active = false;
		}

		function onTouchStart(event) {
			if (!actions || typeof actions.getState !== "function") {
				return;
			}

			if (!isStudyScreen(actions.getState())) {
				return;
			}

			if (!event.touches || event.touches.length === 0) {
				return;
			}

			var touch = event.touches[0];
			touchState.startX = touch.clientX;
			touchState.startY = touch.clientY;
			touchState.lastX = touch.clientX;
			touchState.lastY = touch.clientY;
			touchState.active = true;
		}

		function onTouchMove(event) {
			if (!touchState.active || !event.touches || event.touches.length === 0) {
				return;
			}

			var touch = event.touches[0];
			touchState.lastX = touch.clientX;
			touchState.lastY = touch.clientY;
		}

		function onTouchEnd() {
			if (!touchState.active) {
				return;
			}

			var dx = touchState.lastX - touchState.startX;
			var dy = touchState.lastY - touchState.startY;
			var threshold = window.innerWidth / 3;

			// 横移動が十分に大きいときだけスワイプとして扱う。
			if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy)) {
				if (dx > 0) {
					// 右スワイプは前へ。
					if (typeof actions.onPrev === "function") {
						actions.onPrev();
					}
				} else {
					// 左スワイプは次へ。
					if (typeof actions.onNext === "function") {
						actions.onNext();
					}
				}
			}

			resetTouchState();
		}

		function onTouchCancel() {
			// キャンセル時は追跡をやめる。
			resetTouchState();
		}

		root.addEventListener("touchstart", onTouchStart, { passive: true });
		root.addEventListener("touchmove", onTouchMove, { passive: true });
		root.addEventListener("touchend", onTouchEnd);
		root.addEventListener("touchcancel", onTouchCancel);

		// 後で解除できるようにする。
		return function unbindSwipeHandlers() {
			root.removeEventListener("touchstart", onTouchStart);
			root.removeEventListener("touchmove", onTouchMove);
			root.removeEventListener("touchend", onTouchEnd);
			root.removeEventListener("touchcancel", onTouchCancel);
		};
	}

	// 他ファイルから使えるようにグローバルへ公開する。
	window.FlashcardInput = {
		bindKeyboardHandlers: bindKeyboardHandlers,
		bindTapHandler: bindTapHandler,
		bindSwipeHandlers: bindSwipeHandlers,
	};
})();

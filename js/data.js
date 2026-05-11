// data.js
// CSVの読み込みと変換を担当するファイル。
(function () {
  var CSV_PATH = "./flashcards.csv";

  // CSVをテキストとして取得する。
  async function loadCsvText() {
    try {
      var response = await fetch(CSV_PATH, { cache: "no-store" });
      if (!response.ok) {
        return {
          ok: false,
          errorType: "fetch_error",
          message: "CSVの取得に失敗しました。",
        };
      }

      var text = await response.text();
      return { ok: true, text: text };
    } catch (error) {
      return {
        ok: false,
        errorType: "fetch_error",
        message: "CSVの取得に失敗しました。",
      };
    }
  }

  // 仕様で定めた簡易CSVルールでカード配列へ変換する。
  function parseCsv(text) {
    var normalized = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var lines = normalized.split("\n");
    var cards = [];

    for (var i = 0; i < lines.length; i += 1) {
      var rawLine = lines[i];
      if (!rawLine || !rawLine.trim()) {
        continue;
      }

      var columns = rawLine.split(",");
      if (columns.length !== 2) {
        return {
          ok: false,
          errorType: "column_error",
          message: "CSVの列数が不正です。",
          line: i + 1,
        };
      }

      var question = columns[0].trim();
      var answer = columns[1].trim();

      // 問題文または答え文が空ならカードとして採用しない。
      if (!question || !answer) {
        continue;
      }

      cards.push({ question: question, answer: answer });
    }

    if (cards.length === 0) {
      return {
        ok: false,
        errorType: "empty_data",
        message: "有効なカードがありません。",
      };
    }

    return {
      ok: true,
      cards: cards,
      totalCount: cards.length,
    };
  }

  // CSV取得から解析までをまとめて実行する。
  async function loadCards() {
    var textResult = await loadCsvText();
    if (!textResult.ok) {
      return textResult;
    }

    return parseCsv(textResult.text);
  }

  // ユーザーが選択したCSVファイルを読み込んでカード化する。
  async function loadCardsFromFile(file) {
    if (!file) {
      return {
        ok: false,
        errorType: "file_error",
        message: "CSVファイルが選択されていません。",
      };
    }

    try {
      var text = await file.text();
      return parseCsv(text);
    } catch (error) {
      return {
        ok: false,
        errorType: "file_error",
        message: "CSVファイルの読み込みに失敗しました。",
      };
    }
  }

  // 他ファイルから使えるようにグローバルへ公開する。
  window.FlashcardData = {
    loadCsvText: loadCsvText,
    parseCsv: parseCsv,
    loadCards: loadCards,
    loadCardsFromFile: loadCardsFromFile,
  };
})();

# Contributing / 開発に参加する

Check the [scope and privacy notes](README.en.md) first. Use fabricated inputs in tests, screenshots and issue reports. Keep browser permissions narrow and add a regression case whenever a comparison rule changes.

1. Run `npm test` with Node.js 20+.
2. Open `tests/browser.html` in a browser and verify the checks.
3. Run `npm run build` and test the generated single file in English and Japanese.
4. For changes to the live inspector, run `npm run demo`, load `extension/` in Chrome and check that forms 1 and 2 show 2/5 and 5/5.
5. In a pull request, describe the use case, expected outcome, tests and any changes to data access.

No production examples, customer identifiers, analytics payloads or credentials in public issues. If you find a privacy issue, avoid posting private data or details that expose a live system.

## 日本語

不具合の報告には架空のテスト値を使います。比較ルールを直すときは再現テストも追加してください。

Node.js 20以降で `npm test`、ブラウザで `tests/browser.html` を確認します。`npm run build` 後にHTML単体版の日本語と英語を確認してください。拡張版は `npm run demo` のテスト用LPで、フォーム1が2/5、フォーム2が5/5になることを確認します。変更の目的、確認方法、データの読み取り範囲に変更があれば、その内容をPull Requestに書いてください。

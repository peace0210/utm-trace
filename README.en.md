# UTM Trace

[日本語](README.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

Catch campaign tags that disappear or change between a landing URL and a form or destination URL. Compare multiple forms on the same page without submitting them. No account, API key, runtime dependency or remote endpoint is needed.

## Quick start

Open **extension/index.html** in your browser, or open the standalone HTML built with `npm run build`. Select EN if needed. The sample matches 2 of 5 fields. Switch to HTML, change `winter` to `spring`, then run again to see 3 of 5 matches. Clear the example before testing your own data.

For live pages, open `chrome://extensions` in desktop Chrome, enable Developer mode, choose **Load unpacked**, then select **extension/**. Open an authorized test page with synthetic tags and click the extension after the form renders. Choose a form to review its results. If the original landing URL differs from the current URL, enter the original URL manually.

Run `npm run demo` with Node.js 20+ and open the printed loopback URL. The two example forms should score 2/5 and 5/5. Stop the server with Ctrl+C.

## Compare and share

Use an HTTP(S) URL or query string as the source. UTM keys and common click IDs are recognized automatically. Under **Field mapping** enter one custom key per line or map a key to a field name, for example `utm_source=source_key`. Click **Read current URL** to read custom keys from the active tab again, or **Check now** to keep a manually entered source.

- Keys and values are case-sensitive. The URL query is decoded once using URLSearchParams. Hidden input values are compared as DOM strings.
- Source keys that are blank or repeated are flagged first. A missing, disabled, repeated, blank or mismatched target is reported separately. A key absent from the source is never inferred.
- Live mode checks named hidden inputs in top-level forms at a point in time. It does not follow redirects, read cookies, inspect iframes or shadow trees, or verify submissions, analytics events or CRM records.
- The Chrome extension uses activeTab and scripting. No telemetry or persistent storage. Use synthetic inputs only. The original text remains visible in the input boxes even when table values are hidden. Copy summary includes standard campaign names, counts and statuses. It numbers custom fields and omits aliases, values and URLs. Screenshots still show the input boxes. Clear the form or close the popup after use.

## Development

Use Node.js 20+ for `npm test` and `npm run build`. No install step. Open `tests/browser.html` for DOM checks. The build creates `dist/UTM-Trace.html`.

```js
const {query, inspect, rules, report} = require('./extension/trace.js');
const rows = inspect(query('?utm_source=docs'), [['source_key', 'docs']], rules('utm_source=source_key'));
console.log(report(rows));
```

The optional third value in each target tuple indicates whether an input is disabled. Keep raw rows in memory and share only the report.

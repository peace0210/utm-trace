const test = require('node:test');
const strict = require('node:assert/strict');
const {query, inspect, rules, report, readQuery, clickIds} = require('../extension/trace.js');
const check = (source, dest, defs) => inspect(query(source), typeof dest === 'string' ? query(dest) : dest, rules(defs));
const state = (...args) => check(...args)[0].state;
test('accept both URL and query; ignore unrelated keys and fragments', () => {
  const rows = check('https://example.org/lp?ref=a&utm_source=feed#utm_medium=test','?utm_source=feed&ref=b');
  strict.deepEqual(rows.map(r=>r.state),['match']);
});
test('spaces, Japanese and escaped plus signs use URLSearchParams decoding', () => {
  strict.equal(state('?utm_campaign=%E6%98%A5+2027%2B','utm_campaign=春%202027%2B'), 'match');
});
test('DOM values are not URL-decoded twice', () => {
  strict.equal(state('?utm_content=%2B',[['utm_content','+']]), 'match');
  strict.equal(state('?utm_content=%2B',[['utm_content','%2B']]), 'different');
});
test('no tracked keys never yields a successful report', () => {
  strict.throws(()=>check('?foo=1','?foo=1'),/none/);
});
test('invalid URL is distinct from an untagged destination', () => {
  strict.throws(()=>query('blob:sample'),/url/);
  strict.throws(()=>query('https://'),/url/);
  strict.throws(()=>query(''),/empty/);
  strict.equal(state('?utm_source=x','https://example.org/'),'missing');
});
test('keys, values and surrounding encoded spaces are compared exactly', () => {
  strict.equal(state('?utm_id=a','?UTM_ID=a'),'missing');
  strict.equal(state('?utm_id=a','?utm_id=A'),'different');
  strict.equal(state('?utm_id=a','?utm_id=a%20'),'different');
});
test('empty destination is distinct from missing', () => {
  strict.equal(state('?utm_source=a','?utm_source='),'emptyValue');
  strict.equal(state('?utm_source=a','?utm_source=+'),'emptyValue');
});
test('blank source is never a match', () => {
  strict.equal(state('?utm_campaign','?utm_campaign='),'sourceEmpty');
});
test('a duplicate on either end is ambiguous, even for identical values', () => {
  strict.equal(state('?utm_source=x&utm_source=x','?utm_source=x'),'sourceDuplicate');
  strict.equal(state('?utm_source=x','?utm_source=y&utm_source=x'),'duplicate');
});
test('disabled form fields cannot provide a match', () => {
  strict.equal(state('gclid=abc',[['gclid','abc',true]]),'disabled');
  strict.equal(state('gclid=abc',[['gclid','',true],['gclid','abc',false]]),'match');
});
test('exact aliases and custom keys', () => {
  const rows = check('?utm_source=x&sample_ref=abc','?ma%5Bsource%5D=x&sample_ref=abc','utm_source=ma[source]\nsample_ref');
  strict.deepEqual(rows.map(r=>r.state),['match','match']);
});
test('ambiguous rules and duplicate resolved targets are rejected', () => {
  for(const bad of ['x=','x=1\nx=2','x=y=z','a=b\nc=b','x=some value']) strict.throws(()=>rules(bad),/rules/);
  strict.throws(()=>check('?utm_source=a&utm_campaign=b','?utm_campaign=b','utm_source=utm_campaign'),/rules/);
});
test('report contains only keys, statuses and counts', () => {
  const text = report(check('https://example.org/?utm_source=secret&gclid=1234','?utm_source=private'));
  strict.equal(text, 'UTM Trace  |  0/2 matched\n- utm_source [different]\n- gclid [missing]');
});
test('extension reads tracking keys only and ignores unrelated parameters', () => {
  global.location = {search:'?utm_id=3&other=hidden&gclid=z&custom=y'};
  try {strict.deepEqual(readQuery(clickIds, ['custom']),[['utm_id','3'],['gclid','z'],['custom','y']]);}
  finally {delete global.location;}
});
test('click IDs are recognized without custom settings', () => {
  for (const key of clickIds) strict.equal(state(key+'=abc',key+'=abc'),'match');
});
test('shared summaries hide custom source names and target aliases', () => {
  const rows = check('?utm_source=demo&sample_ref=A&utm_sample_custom=B',
    '?source_key=demo&another_key=A&utm_sample_custom=B', 'utm_source=source_key\nsample_ref=another_key');
  strict.equal(report(rows), 'UTM Trace  |  3/3 matched\n- utm_source [match]\n- field-2 [match]\n- field-3 [match]');
});
test('extension has no origin-wide access, background tasks or remote connections', () => {
  const manifest = require('../extension/manifest.json');
  strict.deepEqual(manifest.permissions.slice().sort(), ['activeTab','scripting']);
  for (const key of ['host_permissions','optional_host_permissions','background','content_scripts','externally_connectable']) {
    strict.equal(manifest[key], undefined);
  }
  strict.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/);
});

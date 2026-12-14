(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const popup = location.protocol === 'chrome-extension:';
  let lang = navigator.language.startsWith('en') ? 1 : 0;
  const labels = {
    title: ['UTMの引き継ぎチェック','Check your campaign parameters'],
    desc: ['流入元URLの計測値を、フォームの隠し項目や遷移先URLと照合します。','Compare incoming campaign tags with hidden form fields or a destination URL.'],
    local: ['端末内で処理','Local only'], help: ['使い方','Guide'], close: ['閉じる','Close'],
    example: ['サンプルを試す','Try example'], clear: ['クリア','Clear'], sample: ['サンプル','Example'],
    source: ['流入元URL','Landing URL'], target: ['比較先','Target'], markup: ['フォームHTML','HTML'],
    live: ['このページ','Page'], dest: ['遷移先URL','URL'], current: ['現在のURLから取得','Read current URL'],
    liveInfo: ['表示中のページのフォームを確認します。送信や書き換えは行いません。','Read hidden fields on this page without changing or submitting forms.'],
    run: ['チェックする','Check now'], settings: ['項目名の設定','Field mapping'],
    map: ['UTMと主な広告クリックIDは自動で検出します。独自の項目は1行に1つ、名称が異なる場合は「元の名前=比較先の名前」と入力します。設定後にもう一度チェックしてください。','UTM parameters and common click IDs are detected automatically. Add one custom key per line or use source=target for aliases. Run the check again after editing.'],
    summary: ['診断結果','Results'], show: ['表の値を表示','Show table values'], copy: ['判定をコピー','Copy summary'],
    match: ['一致','Match'], missing: ['項目なし','Missing'], different: ['値が違う','Mismatch'],
    emptyValue: ['値が空','Blank'], duplicate: ['項目が重複','Duplicate'], disabled: ['無効な項目','Disabled'],
    sourceDuplicate: ['流入元で重複','Duplicate source'], sourceEmpty: ['流入元が空','Blank source'],
    param: ['パラメータ','Parameter'], expected: ['流入元の値','Expected'], actual: ['比較先の値','Observed'],
    state: ['判定','Status'], emptyLabel: ['（空）','(blank)'], form: ['フォーム','Form'],
    foot: ['流入元にある計測項目のみが対象です。フォームの送信内容、GA4やCRMへの記録は検証しません。','Only tracked keys in the source are compared. This does not verify form submission, analytics events or CRM records.'],
    offline: ['外部送信・自動保存なし','No uploads or auto-save'],
    s1: ['流入元URLか「?utm_source=…」形式のクエリを入れます。拡張版は現在のURLの対象パラメータだけを取得します。','Enter the landing URL or its query starting with ?. The extension reads only tracked keys from the current URL.'],
    s2: ['遷移先URLまたは検証用のhidden要素を貼り付けます。拡張版の「このページ」では、表示中のページのフォームを直接確認できます。','Paste a destination URL or test hidden inputs. In the extension, Page inspects the active document.'],
    s3: ['チェック後、フォームが複数あれば切り替えます。「判定をコピー」で判定と件数を共有できます。独自の項目名は行番号に置き換えます。','Run the check and switch forms if needed. Copy summary hides custom names and omits all values.'],
    privacy: ['テストデータを使い、個人情報や認証情報は貼り付けないでください。iframe、Shadow DOM、送信時に加わる値は対象外です。','Use synthetic data. Never paste personal information or secrets. Frames, shadow trees and submit-time changes are outside the check.'],
    manualCopy: ['下の判定を選択してコピーしてください。','Select and copy this report.'],
    copied: ['判定をコピーしました。値、URL、独自の項目名は含みません。','Copied statuses without values, URLs or custom names.'],
    empty: ['流入元と比較先を両方入力してください。','Enter both a source and a target.'],
    url: ['http(s)のURL、または「?utm_source=…」形式で入力してください。','Enter an HTTP(S) URL or a query such as ?utm_source=example.'],
    rules: ['項目名の形式や重複を確認してください。比較先の名前は項目ごとに分けてください。','Check field names and mapping syntax. Each target must be unique.'],
    none: ['流入元に対象の項目がありません。UTM付きのURLを入力するか、独自の項目名を設定してください。','No tracked source parameters. Add a tagged URL or configure a custom key.'],
    noForm: ['フォームが見つかりません。表示後に再確認してください。iframe内のフォームは対象外です。','No form found. Retry after rendering. Embedded frames are excluded.'],
    noHTML: ['検証用のform要素、またはname付きのhidden要素を入力してください。','Paste a form or named hidden inputs for testing.'],
    blocked: ['このページは読み取れません。通常のWebページで開くか、HTMLやURLを入力して確認してください。','This page cannot be read. Use a regular web page or paste HTML or a URL.'],
    edited: ['入力内容を変更しました。再度チェックしてください。','Input changed. Run the check again.'],
    good: ['すべての対象項目で値が一致しています。','All tracked values match.'],
    targetHint: ['対象項目の名前、値、重複を確認してください。','Review names, values and any duplicates.'],
    sourceHint: ['流入元URLの空欄や重複を先に確認してください。','Check blank or duplicate source tags first.'],
    hiddenHint: ['name属性の指定と、値を設定するタイミングを確認してください。','Check hidden field names and when values are set.']
  };
  const t = id => labels[id][lang];
  const exampleSource = 'https://example.com/lp?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_content=hero&gclid=demo-123';
  const exampleTarget = 'https://example.com/apply?utm_source=google&utm_medium=cpc&utm_campaign=winter&utm_content=';
  const exampleHTML = ['<form>', ...[...new URL(exampleTarget).searchParams].map(([k,v]) =>
    '  <input type="hidden" name="' + k + '" value="' + v + '">'), '</form>'].join('\n');
  let mode = popup ? 'live' : 'dest';
  let demo = false, last = null, revision = 0, messageKey = '';
  let drafts = {dest: '', markup: ''};

  function localize() {
    document.documentElement.lang = lang ? 'en' : 'ja';
    document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
    $('lang').textContent = lang ? '日本語' : 'EN';
    $('form').setAttribute('aria-label', t('form'));
    if (messageKey) $('message').textContent = t(messageKey);
    if (last) render(Number($('form').value) || 0);
  }
  function message(key = '', error = false) {
    messageKey = key;
    $('message').textContent = key ? t(key) : '';
    $('message').classList.toggle('error', error);
  }
  function invalidate() {
    revision++;
    const stale = !!last;
    last = null;
    $('results').hidden = true;
    $('rows').replaceChildren();
    $('plain').value = '';
    $('ruleDot').hidden = !$('rules').value.trim();
    message(stale ? 'edited' : '');
  }
  function switchMode(next) {
    if (mode !== 'live') drafts[mode] = $('target').value;
    mode = next;
    for (const id of ['dest','markup','live']) $(id).setAttribute('aria-pressed', String(id === mode));
    $('target').hidden = mode === 'live';
    $('liveInfo').hidden = mode !== 'live';
    $('target').value = drafts[mode] || '';
    $('target').placeholder = mode === 'dest' ? 'https://example.com/form?utm_source=google'
      : '<input type="hidden" name="utm_source" value="google">';
    invalidate();
  }

  function targetForms(text, keys) {
    if (!text.trim()) throw new Error('empty');
    const template = document.createElement('template');
    // Inert fragment only. Never attach pasted content to the live DOM.
    template.innerHTML = text;
    const root = template.content;
    if (!root.querySelector('form') && ![...root.querySelectorAll('input[name]')].some(el => el.type === 'hidden'))
      throw new Error('noHTML');
    return Trace.collect(keys, root, true);
  }

  async function execute(func, args) {
    const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
    if (!tab || !Number.isInteger(tab.id)) throw new Error('blocked');
    const [frame] = await chrome.scripting.executeScript({target:{tabId:tab.id}, func, args});
    if (!frame || !Array.isArray(frame.result)) throw new Error('blocked');
    return frame.result;
  }
  async function check(current = false) {
    invalidate();
    const at = revision;
    try {
      const map = Trace.rules($('rules').value);
      if (current) {
        $('reveal').checked = false;
        const params = await execute(Trace.readQuery, [Trace.clickIds, [...map.keys()]]);
        if (at !== revision) return;
        $('source').value = params.length ? '?' + new URLSearchParams(params) : '';
        if (!params.length) throw new Error('none');
      }
      const pairs = Trace.query($('source').value);
      const fields = Trace.listKeys(pairs, map).map(k => map.get(k) ?? k);
      let groups;
      if (mode === 'live') groups = await execute(Trace.collect, [fields]);
      else if (mode === 'markup') groups = targetForms($('target').value, fields);
      else groups = [Trace.query($('target').value)];
      if (at !== revision) return;
      if (!groups.length) throw new Error('noForm');
      last = groups.map(group => Trace.inspect(pairs, group, map));
      render(0);
    } catch (error) {
      if (at !== revision) return;
      message(Object.hasOwn(labels,error.message) ? error.message : 'blocked', true);
    }
  }

  function values(items) {
    if (!items.length) return '—';
    return items.map(item => !item.trim() ? t('emptyLabel') : $('reveal').checked ? item : '••••').join(' / ');
  }
  function render(index) {
    const rows = last[index];
    $('results').hidden = false;
    $('sample').hidden = !demo;
    $('form').hidden = last.length <= 1;
    $('form').replaceChildren(...last.map((group,i) =>
      new Option(t('form')+' '+(i+1)+'  ·  '+group.filter(r=>r.state==='match').length+'/'+group.length, String(i))));
    $('form').value = String(index);
    const matched = rows.filter(r => r.state === 'match').length;
    $('score').textContent = matched + ' / ' + rows.length + (lang ? ' matched' : ' 件一致');
    $('bar').style.width = (100 * matched / rows.length) + '%';
    $('note').textContent = t(matched === rows.length ? 'good' :
      rows.some(r => r.state.startsWith('source')) ? 'sourceHint' :
      mode === 'dest' ? 'targetHint' : 'hiddenHint');
    $('rows').replaceChildren();
    for (const {key, field, original, actual, state} of rows) {
      const row = $('rows').insertRow();
      const label = row.insertCell();
      label.textContent = key;
      if (field !== key) {
        const sub = document.createElement('small');
        sub.textContent = '→ ' + field;
        label.append(sub);
      }
      const before = row.insertCell(), after = row.insertCell();
      before.dataset.label = t('expected');
      after.dataset.label = t('actual');
      before.textContent = values(original);
      after.textContent = values(actual);
      if (state !== 'match') after.className = 'diff';
      const badge = document.createElement('span');
      badge.className = 'pill ' + state;
      const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('class', 'icon');
      icon.setAttribute('aria-hidden','true');
      const use = document.createElementNS(icon.namespaceURI,'use');
      use.setAttribute('href', state === 'match' ? '#check' : '#warning');
      icon.append(use);
      badge.append(icon, t(state));
      row.insertCell().append(badge);
    }
  }

  function reset(sample) {
    demo = sample;
    $('rules').value = '';
    $('target').value = '';
    $('source').value = sample ? exampleSource : '';
    $('reveal').checked = sample;
    drafts = {markup:sample?exampleHTML:'',dest:sample?exampleTarget:''};
    mode = 'live';
    switchMode('dest');
    if (sample) check();
  }
  $('reset').onclick = () => reset(true);
  $('clear').onclick = () => { reset(false); $('source').focus(); };
  $('run').onclick = () => check();
  $('current').onclick = () => check(true);
  $('guide').onclick = () => $('manual').showModal();
  $('close').onclick = () => $('manual').close();
  $('done').onclick = () => $('copyDialog').close();
  $('copyDialog').onclose = () => { $('plain').value = ''; };
  $('lang').onclick = () => { lang = 1-lang; localize(); };
  $('settings').onclick = () => {
    $('opts').hidden = !$('opts').hidden;
    $('settings').setAttribute('aria-expanded',String(!$('opts').hidden));
  };
  for (const id of ['live','markup','dest']) $(id).onclick = () => {
    if (mode === id) return;
    switchMode(id);
    if (demo || mode === 'live') check();
  };
  for (const id of ['source','target','rules']) $(id).oninput = () => {
    $('reveal').checked = false;
    if (demo) {
      drafts[mode === 'dest' ? 'markup' : 'dest'] = '';
    }
    demo = false;
    invalidate();
  };
  $('form').onchange = () => { render(Number($('form').value)); message(); };
  $('reveal').onchange = () => render(Number($('form').value));
  $('copy').onclick = async () => {
    if (!last) return;
    const text = Trace.report(last[Number($('form').value)]);
    const at = revision;
    try {
      await navigator.clipboard.writeText(text);
      if (at === revision) message('copied');
    } catch {
      if (at !== revision) return;
      $('plain').value = text;
      $('copyDialog').showModal();
      $('plain').select();
    }
  };
  localize();
  if (popup) {
    document.body.classList.add('popup');
    $('live').hidden = $('current').hidden = false;
    switchMode('live');
    check(true);
  } else reset(true);
})();

/* UTM Trace · MIT. Also used as a dependency-free CommonJS module. */
const Trace = (() => {
  const clickIds = ['gclid','dclid','gbraid','wbraid','msclkid','fbclid','ttclid','yclid','twclid','li_fat_id'];
  const standard = key => /^utm_[a-z0-9_]+$/i.test(key) || clickIds.includes(key.toLowerCase());

  // One custom parameter or source=destination alias per line. No implicit case folding.
  function rules(text = '') {
    const map = new Map();
    const used = new Set();
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const parts = line.split('=').map(x => x.trim());
      const [key, field = key] = parts;
      if (parts.length > 2 || parts.some(x => !/^[\p{L}\p{N}_.:\[\]-]{1,100}$/u.test(x)) ||
          map.has(key) || used.has(field)) throw new Error('rules');
      map.set(key, field);
      used.add(field);
    }
    return map;
  }

  function query(text) {
    const str = text.trim();
    if (!str) throw new Error('empty');
    if (/^https?:\/\//i.test(str)) {
      try { return [...new URL(str).searchParams]; } catch { throw new Error('url'); }
    }
    if (!str.startsWith('?') && !/^[^\s#/?=&]+=[\s\S]*/.test(str)) throw new Error('url');
    return [...new URLSearchParams(str.split('#', 1)[0])];
  }

  function listKeys(pairs, map) {
    const source = [...new Set(pairs.map(([key]) => key).filter(k => standard(k) || map.has(k)))];
    if (!source.length) throw new Error('none');
    const dest = source.map(key => map.get(key) ?? key);
    if (new Set(dest).size !== dest.length) throw new Error('rules');
    return source;
  }

  function inspect(pairs, targets, map = new Map()) {
    const keys = listKeys(pairs, map);
    // A target tuple may include a third boolean, true for a disabled field.
    return keys.map(key => {
      const field = map.get(key) ?? key;
      const original = pairs.filter(([k]) => k === key).map(([,v]) => v);
      const fields = targets.filter(([k]) => k === field);
      const enabled = fields.filter(([, ,disabled]) => !disabled).map(([,v]) => v);
      const state = original.length > 1 ? 'sourceDuplicate'
        : !original[0].trim() ? 'sourceEmpty'
        : !fields.length ? 'missing'
        : !enabled.length ? 'disabled'
        : enabled.length > 1 ? 'duplicate'
        : !enabled[0].trim() ? 'emptyValue'
        : enabled[0] !== original[0] ? 'different' : 'match';
      return {key, field, original, actual: enabled, state};
    });
  }

  // Keep shared summaries limited to standard campaign names, counts and statuses.
  // Free-form keys and aliases can be internal identifiers in their own right.
  const shareable = new Set([...clickIds, 'utm_source','utm_medium','utm_campaign',
    'utm_content','utm_term','utm_id','utm_source_platform','utm_creative_format',
    'utm_marketing_tactic']);
  function report(rows) {
    const count = rows.filter(r => r.state === 'match').length;
    return ['UTM Trace  |  ' + count + '/' + rows.length + ' matched',
      ...rows.map((r,i) => '- ' + (shareable.has(r.key) ? r.key : 'field-' + (i + 1)) + ' [' + r.state + ']')
    ].join('\n');
  }

  // Copied by chrome.scripting into the current tab. Keep this function self-contained.
  function collect(allowed, root, fragments = false) {
    const scope = root || document;
    const accept = new Set(allowed);
    const forms = [...scope.querySelectorAll('form')];
    const groups = new Map(forms.map(f => [f, []]));
    if (fragments && forms.length === 0) groups.set(null, []);
    for (const input of scope.querySelectorAll('input[name]')) {
      if (input.type !== 'hidden' || !accept.has(input.name)) continue;
      // Detached template fragments can leave externally associated inputs unbound.
      const owner = root && input.hasAttribute('form') && forms.length
        ? scope.getElementById(input.getAttribute('form')) : input.form;
      const group = groups.get(owner);
      if (group) group.push([input.name, input.value, input.matches(':disabled')]);
    }
    return [...groups.values()];
  }

  // Runs separately to avoid transferring unrelated query parameters or the page path.
  function readQuery(known, extra) {
    const pairs = [...new URLSearchParams(location.search)];
    return pairs.filter(([k]) => /^utm_[a-z0-9_]+$/i.test(k) ||
      known.includes(k.toLowerCase()) || extra.includes(k));
  }
  return {query, rules, listKeys, inspect, report, collect, readQuery, clickIds};
})();
if (typeof module !== 'undefined') module.exports = Trace;

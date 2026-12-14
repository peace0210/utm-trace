const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const dir = path.join(__dirname, '..', 'extension');
const read = name => fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n?/g, '\n');
const output = path.join(__dirname, '..', 'dist');
const digest = s => "'sha256-" + createHash('sha256').update(s, 'utf8').digest('base64') + "'";
const js = {trace: '\n' + read('trace.js'), app: '\n' + read('app.js')};
const css = '\n' + read('style.css');
const policy = [
  "default-src 'none'", 'script-src ' + Object.values(js).map(digest).join(' '),
  'style-src ' + digest(css), "object-src 'none'", "frame-src 'none'",
  "form-action 'none'", "base-uri 'none'", "connect-src 'none'"
].join('; ');
const license = fs.readFileSync(path.join(__dirname, '..', 'LICENSE'), 'utf8');
const html = read('index.html')
  .replace('<!doctype html>', () => '<!doctype html>\n<!--\n' + license + '-->')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/, () =>
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace(/<script src="(trace|app)\.js"><\/script>/g, (_,file) => '<script>' + js[file] + '</script>');
if (!html.includes(policy) || !html.includes(css) || !Object.values(js).every(s => html.includes(s))) {
  throw new Error('Incomplete standalone build');
}
fs.mkdirSync(output, {recursive:true});
fs.writeFileSync(path.join(output,'UTM-Trace.html'), html);
console.log('Built dist/UTM-Trace.html');

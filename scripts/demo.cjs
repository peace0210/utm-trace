const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const html = readFileSync(path.join(__dirname, '..', 'examples', 'landing.html'));
const port = 4317;
const server = createServer((req,res) => {
  if (req.method !== 'GET' || req.url.split('?')[0] !== '/') {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'});
  res.end(html);
});
server.on('error', err => {console.error(err.message); process.exitCode=1;});
server.listen(port,'127.0.0.1', () => {
  console.log('http://127.0.0.1:4317/?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_content=hero&gclid=demo-123');
});

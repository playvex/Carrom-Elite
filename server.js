// Carrom Elite relay server: pairs two players and forwards their messages.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000;
const rooms = new Map();   // room id -> [socket, socket]
let waiting = null, qn = 0; // one player waiting in quick match

function page(req) {
  let h; try { h = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8'); } catch (e) { return null; }
  const host = String(req.headers.host || '').replace(/[^a-z0-9.:-]/gi, '');
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'wss' : 'ws';
  return h.replace("const SERVER_URL='';", "const SERVER_URL='" + proto + "://" + host + "';");
}
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size })); return;
  }
  if (u === '/' || u === '/index.html') {
    const h = page(req);
    if (!h) { res.writeHead(404); res.end('Add public/index.html'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(h); return;
  }
  res.writeHead(404); res.end('Not found');
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });
const bad = s => { try { s.send('{"s":"bad"}'); } catch (e) {} s.close(); };

function leave(s) {
  if (waiting === s) waiting = null;
  const r = rooms.get(s.room); if (!r) return;
  const i = r.indexOf(s); if (i >= 0) r.splice(i, 1);
  r.forEach(o => { if (o.readyState === 1) o.send('{"s":"left"}'); });
  if (!r.length) rooms.delete(s.room);
}
function join(s, code) {
  code = String(code || '').toUpperCase();
  if (!/^[A-Z0-9]{4,6}$/.test(code)) return bad(s);
  if (code === 'QUICK') {
    if (waiting && waiting !== s && waiting.readyState === 1) {
      const a = waiting, id = '#' + (++qn); waiting = null;
      rooms.set(id, [a, s]); a.room = s.room = id;
      a.send('{"s":"ok"}'); s.send('{"s":"ok"}');
    } else { waiting = s; s.room = '#wait'; s.send('{"s":"wait"}'); }
    return;
  }
  const r = rooms.get(code) || [];
  if (r.length >= 2) { s.send('{"s":"full"}'); return s.close(); }
  r.push(s); rooms.set(code, r); s.room = code;
  if (r.length === 2) r.forEach(x => x.send('{"s":"ok"}')); else s.send('{"s":"wait"}');
}
wss.on('connection', ws => {
  ws.alive = true; ws.room = null; ws.n = 0; ws.w = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (d, isBin) => {
    ws.alive = true; if (isBin) return;
    const now = Date.now(); if (now - ws.w > 1000) { ws.w = now; ws.n = 0; }
    if (++ws.n > 60) return ws.close();            // max 60 messages per second
    const t = d.toString();
    if (!ws.room) { let j; try { j = JSON.parse(t).j; } catch (e) { return bad(ws); } join(ws, j); return; }
    const r = rooms.get(ws.room), o = r && r.find(x => x !== ws);
    if (o && o.readyState === 1) o.send(t);        // forward to the other player
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});
setInterval(() => wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 25000);
server.listen(PORT, () => console.log('Carrom Elite server listening on ' + PORT));

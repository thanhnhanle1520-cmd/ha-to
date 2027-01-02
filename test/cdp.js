// Điều khiển Chrome không giao diện qua CDP để kiểm thử giao diện thật
const { spawn } = require('child_process'); const fs = require('fs');
async function launch(port = 9333) {
  const dir = fs.mkdtempSync('/tmp/chr-');
  const p = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) break; } catch (e) { } await new Promise(r => setTimeout(r, 200)); }
  return { proc: p, port };
}
async function open(port, url) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(process.env.HATO_TEST_DATE ? 'about:blank' : url)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, logs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description || d.params.exceptionDetails.text)); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push('ERR ' + d.params.args.map(a => a.value || a.description).join(' ')); };
  const send = (method, params) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  /* bài có dữ liệu ghi cứng năm 2026 đặt HATO_TEST_DATE: app trong trình duyệt thấy đúng ngày đó, sang năm mới bài không hỏng */
  if (process.env.HATO_TEST_DATE) { await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const R=Date,d=R.parse('${process.env.HATO_TEST_DATE}T09:00:00+07:00')-R.now();const D=function(...a){return new.target?(a.length?new R(...a):new R(R.now()+d)):new R(R.now()+d).toString()};D.prototype=R.prototype;D.now=()=>R.now()+d;D.parse=R.parse;D.UTC=R.UTC;window.Date=D})()` }); await send('Page.navigate', { url }); }
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description)); return r.result.result.value; };
  const shot = async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); };
  return { ev, shot, logs, send, close: () => ws.close() };
}
module.exports = { launch, open };

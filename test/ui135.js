// Bản 135: bấm chuột vào ô số đang có sẵn số (0, 1, 1.500.000) rồi gõ → thay hẳn số cũ, không dính vào (trước: 0 + gõ 5 = "50", SL 1 + gõ 10 = "101").
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Ô Số 135' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án Ô Số 135', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(500);
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500);
  await E(`[...document.querySelectorAll('button')].find(b=>/Dòng trống/.test(b.textContent)).click();1`); await sleep(500);
  // bấm chuột thật vào giữa ô rồi gõ phím thật
  const clickType = async (label, text) => {
    const r = await E(`(()=>{const e=document.querySelector('[aria-label="${label}"]');e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
    for (const t of ['mousePressed', 'mouseReleased']) await pg.send('Input.dispatchMouseEvent', { type: t, x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(150);
    for (const ch of text) await pg.send('Input.insertText', { text: ch });
    await sleep(100);
    const v = await E(`(()=>{const e=document.querySelector('[aria-label="${label}"]');e.blur();return String(numVN(e.value))})()`); await sleep(200); return v;
  };
  { const v = await clickType('Đơn giá dòng 1', '2350000'); T('Đơn giá đang 0: bấm vào gõ 2350000 → 2350000 (không thành 23500000)', v === '2350000', v); }
  { const v = await clickType('SL dòng 1', '10'); T('SL đang 1: bấm vào gõ 10 → 10 (không thành 101)', v === '10', v); }
  { const v = await clickType('Giá mua (nội bộ) dòng 1', '1500000'); T('Giá mua đang 0: bấm vào gõ 1500000 → 1500000', v === '1500000', v); }
  { const v = await clickType('Giá mua (nội bộ) dòng 1', '1600000'); T('ô đang 1.500.000: bấm vào gõ 1600000 → thay hẳn', v === '1600000', v); }
  { const v = await clickType('Hệ số dòng 1', '1,5'); T('ô trống (Hệ số): bấm vào gõ 1,5 → 1.5', v === '1.5', v); }
  // bấm lần 2 khi ô đang được chọn → đặt con trỏ để sửa giữa số như thường (không chọn lại cả ô)
  const r = await E(`(()=>{const e=document.querySelector('[aria-label="SL dòng 1"]');const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
  for (let k = 0; k < 2; k++) { for (const t of ['mousePressed', 'mouseReleased']) await pg.send('Input.dispatchMouseEvent', { type: t, x: r.x, y: r.y, button: 'left', clickCount: 1 }); await sleep(200); }
  const sel = await E(`(()=>{const e=document.activeElement;return [e.getAttribute('aria-label'),e.selectionStart,e.selectionEnd]})()`);
  T('bấm lần 2 vào ô đang sửa: con trỏ thường, không chọn cả ô', sel[0] === 'SL dòng 1' && sel[1] === sel[2], sel);
  // Tab vào ô số: cũng chọn cả ô (bàn phím)
  await E(`document.querySelector('[aria-label="Đơn giá dòng 1"]').focus();1`); await sleep(100);
  const s2 = await E(`(()=>{const e=document.activeElement;return [e.selectionStart,e.selectionEnd,e.value.length]})()`);
  T('vào ô số bằng bàn phím: chọn cả số', s2[0] === 0 && s2[1] === s2[2], s2);
  { const tt = await E(`document.querySelector('[aria-label="SL dòng 1"]').closest('tr').textContent`); T('Thành tiền = 10 × (giá mua 1.600.000 × hệ số 1,5) = 24.000.000', /24\.000\.000/.test(tt), tt); }
  await pg.shot(SHOT + '/s135_1_o_so.png');
  T('không lỗi console', pg.logs.length === 0, pg.logs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

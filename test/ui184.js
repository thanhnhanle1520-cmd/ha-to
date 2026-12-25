// Bản 184: chọn sẵn loại văn bản theo dự án; menu trái chỉ bung khi dừng chuột.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: process.env.SHOT_DIR ? 1.5 : 1, mobile: !!m }); await size(1366, 768);
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast,.spf').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 1800); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A' } })).data, pj = [];
  for (let i = 0; i < 2; i++) pj.push((await A('save', { table: 'projects', rec: { name: 'Dự án mẫu ' + i, customer_id: cu.id } })).data);
  const items = [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 24, price: 3250000 }], q = [];
  for (let i = 0; i < 2; i++) q.push((await A('save', { table: 'quotes', force: true, rec: { project_id: pj[i].id, customer_id: cu.id, vat_pct: 8 }, items })).data.quote);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj[1].id, customer_id: cu.id, doc_no: '10/2026/HĐMB-HATO', sign_date: '2026-12-01' }, items })).data.doc;
  await E(`MEMO={};reloadLookups()`); await sleep(300);
  const ask = async i => (await A('quoteBalAsk', { quote_id: q[i].id })).data;
  T('máy chủ: dự án chưa có HĐ → HD; đã có HĐ → PO', (await ask(0)).type === 'HD' && (await ask(1)).type === 'PO' && (await ask(1)).hd[0] === hd.code, [await ask(0), await ask(1)]);
  const box = async i => { await NOPOP(); await E(`convertModal(${JSON.stringify(q[i])});1`); for (let k = 0; k < 30 && !await E(`!!document.getElementById('cvGo')`); k++) await sleep(100); return E(`({v:document.querySelector('.md select').value,g:document.getElementById('cvGo').textContent.trim(),w:document.getElementById('cvWhy').textContent,m:document.getElementById('cvHdForm').style.display})`); };
  await go('#/quote/' + q[0].id); let b = await box(0); T('chưa có HĐ: chọn sẵn HĐ, nút "Tạo HĐ", hiện mẫu HĐ, nói rõ lý do', b.v === 'HD' && b.g === 'Tạo HĐ' && b.m === '' && /chưa có HĐ/.test(b.w), b); await sleep(300); await pg.shot(SHOT + '/s184_1_chon_san_hd.png');
  b = await box(1); T('đã có HĐ: chọn sẵn PO, ghi mã HĐ', b.v === 'PO' && b.g === 'Tạo PO' && b.m === 'none' && b.w.includes(hd.code), b); await sleep(300); await pg.shot(SHOT + '/s184_2_chon_san_po.png');
  await A('save', { table: 'docs', rec: Object.assign({}, hd, { status: 'HUY' }), items }); const r = await ask(1); T('HĐ đã hủy không tính là đang có HĐ (nếu văn bản có trạng thái hủy)', r.type === ((await A('get', { table: 'docs', id: hd.id })).data.doc.status === 'HUY' ? 'HD' : 'PO'), r);

  console.log('— Menu trái');
  await NOPOP(); await E(`window.matchMedia=(m=>q=>/hover/.test(q)?{matches:true,addEventListener(){}}:m.call(window,q))(window.matchMedia);buildNav();localStorage.setItem('navOpen','0');document.getElementById('nav').classList.remove('open','hover');1`); const mv = (x, y) => pg.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }), hov = () => E(`document.getElementById('nav').classList.contains('hover')`);
  await mv(700, 400); await sleep(100); for (let y = 100; y < 400; y += 40) { await mv(25, y); await sleep(60); } T('lướt chuột dọc menu: không bung', !await hov()); await mv(700, 400); await sleep(600); T('đã rời menu: vẫn không bung', !await hov());
  await mv(25, 300); await sleep(650); T('dừng chuột 0,4 giây: bung', await hov()); await mv(700, 400); await sleep(150); T('rời ra: thu lại ngay', !await hov());
  await mv(25, 200); await sleep(80); await pg.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 25, y: 200, button: 'left', clickCount: 1 }); await pg.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 25, y: 200, button: 'left', clickCount: 1 }); await sleep(700); T('bấm vào mục: đi luôn, menu không bung', !await hov());
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

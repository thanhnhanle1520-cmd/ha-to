// Bản 136: BG đã chuyển HĐ/PO: ô "Trạng thái báo giá" hiện "Đã chốt" như danh sách (trước: vẫn "Nháp"). Dữ liệu status giữ nguyên.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Chốt 136' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án Chốt 136', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const mk = async (st) => (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, status: st }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 1000000 }] })).data.quote;
  const q1 = await mk('Nháp'), q2 = await mk('Đã gửi');
  await A('convertQuote', { quote_id: q1.id, type: 'HD' });
  await E(`MEMO={};reloadLookups()`); await sleep(500);
  const st = async (id) => { await E(`location.hash='#/quotes'`); await sleep(800); await E(`location.hash='#/quote/${id}'`); await sleep(2200);
    return E(`(()=>{const b=[...document.querySelectorAll('#qtStatus [data-st]')],o=b.find(x=>x.classList.contains('on'));return {v:o&&o.dataset.st,dis:b.filter(x=>x!==o).every(x=>x.disabled),opts:b.map(x=>x.dataset.st)}})()`); };
  const a = await st(q1.id);
  T('BG đã chuyển HĐ: ô trạng thái hiện "Đã chốt", khóa', a.v === 'Đã chốt' && a.dis, a);
  await pg.shot(SHOT + '/s136_1_bg_da_chot.png');
  T('dữ liệu status vẫn "Nháp" (không đổi dữ liệu)', (await A('get', { table: 'quotes', id: q1.id })).data.quote.status === 'Nháp');
  const b = await st(q2.id);
  T('BG chưa chuyển: vẫn "Đã gửi", đổi được trạng thái (bản 209 có thêm Đã chốt)', b.v === 'Đã gửi' && !b.dis && b.opts.indexOf('Đã chốt') > 0, b);
  T('danh sách vẫn ghi Đã chốt cho BG đã chuyển', await E(`(async()=>{location.hash='#/quotes';await new Promise(r=>setTimeout(r,1200));return /Đã chốt/.test(document.querySelector('#view').textContent)})()`));
  T('không lỗi console', pg.logs.length === 0, pg.logs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

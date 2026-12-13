// Bản 115: phiếu giao mới — văn bản đã giao đủ xuống cuối ("✓ đã giao đủ"), tự chọn văn bản còn hàng, ẩn dòng còn lại 0 (bấm hiện lại), văn bản giao đủ hết có câu báo.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch Sonasea', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-01', vat_pct: 10 }, items: [{ name: 'Tủ chữa cháy 600x400', unit: 'Cái', qty: 10, price: 1000000 }, { name: 'Cuộn vòi D50', unit: 'Cuộn', qty: 4, price: 500000 }, { name: 'Lăng phun D50', unit: 'Cái', qty: 2, price: 300000 }] })).data.doc;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO-PS', sign_date: '2026-06-02', vat_pct: 10, ext: { po_kind: 'own' } }, items: [{ name: 'Tủ đựng phương tiện 1300x800', unit: 'Cái', qty: 1, price: 2500000 }] })).data.doc;
  const hi = (await A('get', { table: 'docs', id: hd.id })).data.items, pi = (await A('get', { table: 'docs', id: po.id })).data.items;
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-07-01', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: pi[0].id, name: pi[0].name, unit: 'Cái', qty: 1 }, { doc_id: hd.id, doc_item_id: hi[1].id, name: hi[1].name, unit: 'Cuộn', qty: 4 }, { doc_id: hd.id, doc_item_id: hi[2].id, name: hi[2].name, unit: 'Cái', qty: 2 }] });
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`MEMO={};location.hash='#/delivery/new?project=${pj.id}'`); await sleep(3200);
  const a = await E(`(()=>{const s=document.querySelector('#dlLines .pickbar select');return {v:s.value,opts:[...s.options].map(o=>o.textContent),rows:[...document.querySelectorAll('#dlLines .pickwrap tbody tr')].map(r=>r.textContent),tog:(document.querySelector('#btnDlDone')||{}).textContent}})()`);
  T('văn bản còn hàng lên trước, văn bản giao đủ ghi "✓ đã giao đủ" ở cuối', a.opts[1] === hd.code && /✓ đã giao đủ/.test(a.opts[2]) && a.opts[2].indexOf(po.code) === 0, a.opts);
  T('phiếu mới tự chọn văn bản còn hàng (HĐ)', a.v === hd.id, a.v);
  T('bảng chỉ hiện dòng còn hàng (ẩn 2 dòng đã giao đủ)', a.rows.length === 1 && /Tủ chữa cháy/.test(a.rows[0]), a.rows);
  T('có nút "Hiện 2 dòng đã giao đủ"', a.tog === 'Hiện 2 dòng đã giao đủ', a.tog);
  await E(`window.scrollTo(0,document.querySelector('#dlLines').getBoundingClientRect().top+scrollY-60);1`); await sleep(300);
  await pg.shot(SHOT + '/s115_1_an_hang_giao_du.png');
  await E(`document.querySelector('#btnDlDone').click();1`); await sleep(200);
  const b = await E(`[...document.querySelectorAll('#dlLines .pickwrap tbody tr')].length+'|'+document.querySelector('#btnDlDone').textContent`);
  T('bấm hiện lại → đủ 3 dòng, nút đổi "Ẩn 2 dòng đã giao đủ"', b === '3|Ẩn 2 dòng đã giao đủ', b);
  await E(`(()=>{const s=document.querySelector('#dlLines .pickbar select');s.value=${JSON.stringify(po.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(300);
  const d = await E(`(()=>{const x=document.querySelector('#dlLines .dl-done');return x?x.textContent:null})()`);
  T('chọn PO đã giao đủ → báo "đã giao đủ, không còn hàng để giao" thay bảng', d && /đã giao đủ, không còn hàng để giao/.test(d), d);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

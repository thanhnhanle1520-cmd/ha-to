// Bản 170: tab Hồ sơ thanh toán — thu vượt từng đợt giao chuyển sang Quyết toán, hiện "dư … chuyển đi", "thu thừa"; dòng đợt giao vẫn hiện "còn 0 ✓".
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 170' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'DA 170', customer_id: cu.id } })).data;
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 15, base: 'sign' }, { kind: 'DOT', name: 'Thanh toán hàng kỳ', pct: 90, days: 90, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const r = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: 'HĐ 170', sign_date: '2026-06-30', vat_pct: 10, terms }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 1000000, vat_line: 10 }] })).data, hd = r.doc;
  const it = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const G = async (q, date) => (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date, status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: 'Tủ', unit: 'Cái', qty: q }] })).data.delivery;
  const g1 = await G(4, '2026-08-06'), g2 = await G(6, '2026-08-10');
  await A('save', { table: 'advances', pay_ok: 1, rec: { project_id: pj.id, doc_id: hd.id, term_index: 1, date: '2026-06-30', amount: 2200000 } });
  for (const g of [g1, g2]) await A('save', { table: 'payments', pay_ok: 1, rec: { project_id: pj.id, doc_id: hd.id, term_index: 2, delivery_id: g.id, date: '2026-12-21', amount: 8910000 } });
  await E(`MEMO={};location.hash='#/doc/${hd.id}/money'`); await sleep(3500);
  await E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const lots = await E(`[...document.querySelectorAll('#docMoney .pt-lot')].map(x=>x.textContent.replace(/\\s+/g,' ')).join('|')`);
  T('2 dòng đợt giao: "dư … chuyển đi" và "còn 0 ✓"', (lots.match(/chuyển đi\) · còn 0 ✓/g) || []).length === 2, lots);
  const t = await E(`document.getElementById('docMoney').textContent`);
  T('Quyết toán nhận phần dư: "gồm 900.000 dư từ đợt giao"', /gồm 900\.000 dư từ đợt giao/.test(t));
  T('dòng cuối: thu thừa 9.020.000', /thu thừa 9\.020\.000/.test(t));
  T('hạn QT theo hạn đợt giao cuối 08/11/2026', /hạn 08\/11\/2026 \(theo hạn đợt giao cuối\)/.test(t), t.slice(0, 900));
  await pg.shot(SHOT + '/s170_1_thu_vuot.png');
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

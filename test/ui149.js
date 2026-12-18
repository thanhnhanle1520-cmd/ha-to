// Bản 149: tab Mua hàng có Thành tiền bán, Thành tiền vốn, Lãi gộp từng dòng + dòng Tổng (chưa VAT); dòng chưa có giá vốn để trống, tổng ghi số dòng thiếu
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 149' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 149', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'PO-149' },
    items: [{ name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 3, price: 698200, cost: 510000, vat_line: 8 }, { name: 'Bảng nội quy', unit: 'Cái', qty: 50, price: 190000, cost: 115000, vat_line: 8 },
      { name: 'Hàng chưa có giá', unit: 'Cái', qty: 2, price: 100000, vat_line: 8 }, { name: 'Bình CO2 0 đồng', unit: 'Bình', qty: 0, price: 754000, cost: 610000, vat_line: 8 }] })).data.doc;
  await E(`MEMO={};location.hash='#/doc/${po.id}/buy'`); await sleep(3500);
  const head = await E(`[...document.querySelectorAll('#buyLines thead th')].map(x=>x.textContent)`);
  T('cột Thành tiền bán, Thành tiền vốn, Lãi gộp', head.join('|').includes('Giá bán|Thành tiền bán|Giá vốn|Thành tiền vốn|Lãi gộp'), head);
  const rows = await E(`[...document.querySelectorAll('#buyLines tbody tr')].map(r=>[...r.cells].map(x=>x.textContent))`);
  T('dòng 1: 3 × 698.200 = 2.094.600; vốn 1.530.000; lãi 564.600', rows[0][5] === '2.094.600' && rows[0][7] === '1.530.000' && rows[0][8] === '564.600', rows[0]);
  T('dòng 2: 9.500.000 / 5.750.000 / 3.750.000', rows[1][5] === '9.500.000' && rows[1][7] === '5.750.000' && rows[1][8] === '3.750.000', rows[1]);
  T('dòng chưa có giá vốn: thành tiền bán có, vốn + lãi để trống', rows[2][5] === '200.000' && rows[2][7] === '' && rows[2][8] === '', rows[2]);
  T('SL 0: thành tiền 0', rows[3][5] === '0' && rows[3][7] === '' , rows[3]);
  const ft = await E(`[...document.querySelectorAll('#buyLines tfoot th')].map(x=>x.textContent)`);
  T('tổng: bán 11.794.600, vốn 7.280.000, lãi 4.314.600 (37%), ghi 1 dòng chưa có giá vốn', ft[1] === '11.794.600' && ft[3] === '7.280.000' && ft[4] === '4.314.600 (37%)' && /1 dòng chưa có giá vốn/.test(ft[5]), ft);
  await E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`); await pg.shot(SHOT + '/s149_thanh_tien_mua_hang.png');
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

// Bản 99: báo cáo lãi kiểu mới ở tab Báo cáo của HĐ/PO — 5 thẻ số, thác nước, cây Dự kiến / Thực tế / Chênh lệch có thanh %, lãi từng dòng (lỗ đỏ).
// Không đổi cấu trúc dữ liệu: chỉ hiển thị lại số của profitByDoc_ (thêm danh sách chi phí từng khoản).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 3000); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const btn = (txt) => `[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()===${JSON.stringify(txt)})`;
  const num = s => Number(String(s).replace(/\./g, '').replace(/[^\d-]/g, ''));
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Thử lãi 99' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Trường học thử 99', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: 'HĐ 99' },
    items: [{ name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 20, price: 1500000, vat_line: 10 }, { name: 'Tủ chữa cháy ngoài nhà', unit: 'Cái', qty: 2, price: 900000, cost: 1000000, vat_line: 10 }, { name: 'Bình CO2 5kg', unit: 'Bình', qty: 10, price: 700000, cost: 520000, vat_line: 10 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const ncc = (await A('supplierSave', { rec: { name: 'Cơ khí Trường Thành 99' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: addD(-8), vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 20, price: 1100000 }] })).data.purchase;
  await A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: addD(-4), type: 'Vận chuyển', payer: 'HATO', amount: 3000000, note: 'Xe 5 tấn' } });
  await A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: addD(-3), type: 'Khác', payer: 'HATO', amount: 1200000, note: 'Phí bảo lãnh' } });
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-2), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 20 }, { doc_id: hd.id, doc_item_id: its[1].id, name: its[1].name, unit: 'Cái', qty: 2 }] });
  const PF = (await A('projectProfit', { id: pj.id })).data.docs.find(x => x.id === hd.id);

  console.log('— 1. Thẻ số');
  await go('#/doc/' + hd.id + '/report', 4000);
  const k = await E(`[...document.querySelectorAll('#profKpi .pk')].map(x=>({id:x.id,c:x.className,l:x.querySelector('.l').textContent,v:x.querySelector('.v').textContent,s:x.lastChild.textContent}))`);
  T('5 thẻ: Doanh thu, Giá vốn, Chi phí khác, Lãi gộp, Dòng lỗ', k.map(x => x.l).join('|') === 'Doanh thu (chưa VAT)|Giá vốn|Chi phí khác|Lãi gộp|Dòng lỗ', k);
  T('mặc định xem Thực tế (đã có giao): doanh thu = số Code.gs ' + PF.revenue, k[0].v === (Math.round(PF.revenue / 1e5) / 10).toString().replace('.', ',') + ' tr', [k[0], PF.revenue]);
  T('thẻ Chi phí khác 4,2 tr', k[2].v === '4,2 tr', k[2]);
  T('thẻ Dòng lỗ: 1 dòng, −200.000 đ (tủ ngoài nhà bán 900.000 < vốn 1.000.000), viền đỏ', k[4].v === '1 dòng' && /-200\.000|−200\.000/.test(k[4].s) && /pk-bad/.test(k[4].c), k[4]);
  T('thẻ Lãi gộp không viền đỏ khi lãi > 0', !/pk-bad/.test(k[3].c) && PF.profit_real > 0, [k[3], PF.profit_real]);

  console.log('— 2. Cây Dự kiến / Thực tế / Chênh lệch');
  const top = await E(`[...document.querySelectorAll('#profTree tbody tr.pl0')].map(r=>[...r.cells].map(x=>x.textContent.trim()))`);
  T('4 nhánh: Doanh thu, Giá vốn hàng, Chi phí khác, Lãi gộp', top.length === 4 && /^Doanh thu/.test(top[0][0]) && /Giá vốn hàng/.test(top[1][0]) && /Chi phí khác/.test(top[2][0]) && /^Lãi gộp/.test(top[3][0]), top.map(x => x[0]));
  T('số khớp Code.gs: dự kiến lãi, thực tế lãi, chênh lệch = thực tế − dự kiến', num(top[3][1]) === PF.profit && num(top[3][2]) === PF.profit_real && num(top[3][3]) === PF.profit_real - PF.profit, [top[3], PF.profit, PF.profit_real]);
  T('nhánh con đang gập', await E(`[...document.querySelectorAll('#profTree tbody tr.pl1')].every(r=>r.hidden)`));
  await E(`document.querySelector('#profTree tr[data-g="cogs"] .ptog').click()`); await sleep(200);
  const cg = await E(`[...document.querySelectorAll('#profTree tbody tr[data-p="cogs"]')].filter(r=>!r.hidden).map(r=>r.cells[0].textContent.trim())`);
  T('mở Giá vốn → theo đơn mua (mã + NCC) và giá dự kiến', cg.some(x => x.includes(pu.code) && x.includes('Trường Thành')) && cg.some(x => /Giá vốn dự kiến/.test(x)), cg);
  await E(`document.querySelector('#profWf .w-bar[data-grp="oth"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(200);
  const ot = await E(`[...document.querySelectorAll('#profTree tbody tr[data-p="oth"]')].filter(r=>!r.hidden).map(r=>r.cells[0].textContent.trim())`);
  T('bấm cột "Chi phí khác" trên thác nước → mở nhánh theo loại (Vận chuyển, Khác)', ot.length === 2 && ot.some(x => /Vận chuyển/.test(x)) && ot.some(x => /^.?\s*Khác/.test(x)), ot);
  T('thanh % doanh thu có độ dài', await E(`parseInt(document.querySelector('#profTree tr[data-g="cogs"] .pbar').style.width)>0`));

  console.log('— 3. Thác nước, chuyển Dự kiến');
  T('thác nước 4 cột có nhãn', (await E(`[...document.querySelectorAll('#profWf .w-l')].map(x=>x.textContent)`)).join('|') === 'Doanh thu|Giá vốn|Chi phí khác|Lãi gộp');
  await E(`document.querySelector('#repProfit .seg button[data-m="exp"]').click()`); await sleep(300);
  const k2 = await E(`document.querySelector('#pkRev .v').textContent`);
  T('bấm "Dự kiến" → thẻ doanh thu = giá trị thực hiện ' + PF.value_exec, k2 === (Math.round(PF.value_exec / 1e5) / 10).toString().replace('.', ',') + ' tr', [k2, PF.value_exec]);

  console.log('— 4. Lãi từng dòng, Excel');
  await E(`document.getElementById('pkLoss').click()`); await sleep(300);
  const lr = await E(`[...document.querySelectorAll('#profLineT tbody tr')].map(r=>({c:r.className,t:[...r.cells].map(x=>x.textContent)}))`);
  T('bấm thẻ Dòng lỗ → mở bảng lãi từng dòng; dòng 2 đỏ, lãi/đv −100.000', await E(`document.getElementById('profLines').open`) && lr[1].c === 'p-loss' && num(lr[1].t[5]) === -100000 && lr[0].c === '', lr);
  await E(`window.__x=null;XlsxWrite.download=function(n,s){window.__x={n:n,s:s}};document.getElementById('btnProfXls').click()`); await sleep(300);
  const X = await E(`window.__x`);
  T('Xuất Excel: cây + lãi từng dòng', X && /^Lai_HD/.test(X.n) && X.s[0].rows.some(r => r[0] === 'Lãi gộp') && X.s[0].rows.some(r => r[0] === 'LÃI TỪNG DÒNG HÀNG'), X && X.s[0].rows.slice(0, 3));
  await E(`document.querySelector('#repProfit .seg button[data-m="act"]').click()`); await sleep(300);
  await E(`document.getElementById('profLines').open=false;document.getElementById('repProfit').scrollIntoView()`); await NOTOAST(); await pg.shot(SHOT + '/s99_1_lai.png');

  console.log('— 5. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/report', 3500);
  T('điện thoại: trang không tràn ngang', await E(`document.documentElement.scrollWidth<=392`), await E(`document.documentElement.scrollWidth`));
  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

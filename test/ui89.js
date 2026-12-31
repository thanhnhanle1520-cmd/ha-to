// Bản 89: tab Mua hàng (nguồn giá vốn từng dòng: đơn mua / tờ khai / bảng giá / chưa có) và tab Báo cáo (giá trị, % giao, đã thu, lãi dự kiến / thực tế)
// trong HĐ / PO. Số liệu lấy từ Code.gs (profitByDoc_, docHub_), giao diện không tự tính. Giá vốn / lãi chỉ người xem được chi phí. Không đổi cấu trúc dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 3000); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const tab = () => E(`(()=>{const e=document.getElementById('scpState');return e?{st:e.classList.contains('need')?'need':'',n:e.textContent,tip:e.title}:null})()`);      // bản 207: nhãn trạng thái của bước đang mở
  const keys = () => E(`[...document.querySelectorAll('#docTabs .dtab')].map(b=>b.dataset.k).join()`);
  const num = s => Number(String(s).replace(/\./g, '').replace(/[^\d-]/g, ''));

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thử Báo Cáo 89' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho thử báo cáo 89', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 89', terms: [{ name: 'Thanh toán', pct: 100, days: 30 }] },
    items: [{ code: 'BCC-4', name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 10, price: 400000, vat_line: 10 }, { name: 'Lắp đặt hệ thống', unit: 'Gói', qty: 1, price: 2000000, vat_line: 10 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items, binh = its.find(x => /Bình/.test(x.name));
  const ncc = (await A('supplierSave', { rec: { name: 'NCC thử 89' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-02', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: binh.id, name: binh.name, unit: 'Bình', qty: 10, price: 300000 }] })).data.purchase;
  await A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: '2026-12-03', type: 'Vận chuyển', payer: 'HATO', amount: 500000 } });
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: binh.id, name: binh.name, unit: 'Bình', qty: 10 }] });
  const PF = (await A('projectProfit', { id: pj.id })).data.docs.find(x => x.id === hd.id);

  console.log('— 1. Tab Mua hàng');
  await go('#/doc/' + hd.id + '/buy');
  T('đường dẫn cũ …/buy → bước Mua hàng của dự án, riêng HĐ này (bản 207)', await E(`location.hash`) === '#/project/' + pj.id + '/purchases/' + hd.id);
  const b = await tab('buy');
  T('1 dòng chưa có giá vốn → nhãn vàng, ghi số dòng', b.st === 'need' && b.n === 'Thiếu giá vốn 1 dòng', b);
  const rows = await E(`[...document.querySelectorAll('#buyLines tbody tr')].map(r=>({c:r.className,t:[...r.cells].map(x=>x.textContent)}))`);
  T('dòng có đơn mua: giá vốn 300.000, nguồn "Đơn mua", ghi số đơn mua', rows[0].t[6] === '300.000' && rows[0].t[10] === 'Đơn mua' && rows[0].t[11].includes(pu.code) && rows[0].c === '', rows[0]);
  T('dòng chưa có giá vốn: nền vàng, nguồn "Chưa có giá vốn"', rows[1].c === 'hub-miss' && rows[1].t[10] === 'Chưa có giá vốn', rows[1]);
  T('nút "+ Tạo đơn mua" nổi bật khi còn dòng thiếu', await E(`document.getElementById('btnHubBuy').classList.contains('pri')`));
  await E(`document.getElementById('btnHubBuy').click()`); await sleep(2500);
  T('bấm "+ Tạo đơn mua" → mở hộp Tạo đơn mua của văn bản', await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();return !!o&&/đơn mua/i.test(o.textContent)})()`));
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);
  await NOTOAST(); await pg.shot(SHOT + '/s89_1_mua_hang.png');

  console.log('— 2. Tab Báo cáo');
  await go('#/doc/' + hd.id + '/report');
  const k = await E(`[...document.querySelectorAll('#repKpi .kpi')].map(x=>x.querySelector('.l').textContent+'='+x.querySelector('.v').textContent)`);
  T('ô tóm tắt: giá trị gồm VAT, đã giao 67% (theo giá trị, như thanh quy trình), đã thu, chưa thu cả văn bản', k.length === 4 && k[0] === 'Giá trị (gồm VAT)=6.600.000' && k[1] === 'Đã giao=67%' && k[2] === 'Đã thu=0' && k[3] === 'Chưa thu (cả văn bản)=6.600.000', k);
  // bản 99: bảng lãi thành cây (Khoản | Dự kiến | Thực tế | Chênh lệch | %) — số vẫn lấy từ Code.gs
  const pr = await E(`[...document.querySelectorAll('#profTree tbody tr.pl0')].map(r=>[...r.cells].map(x=>x.textContent))`);
  const pv = n => pr.find(r => r[0].includes(n)) || [];
  T('lãi dự kiến = số của Code.gs (doanh thu, giá vốn, chi phí khác, lãi)', num(pv('Doanh thu')[1]) === PF.value && num(pv('Giá vốn')[1]) === PF.cost_goods && num(pv('Chi phí khác')[1]) === 500000 && num(pv('Lãi gộp')[1]) === PF.profit, [pr, PF]);
  T('lãi thực tế theo hàng đã giao = số của Code.gs', num(pv('Doanh thu')[2]) === PF.revenue && num(pv('Giá vốn')[2]) === PF.cogs && num(pv('Lãi gộp')[2]) === PF.profit_real, [pr, PF]);
  T('còn dòng chưa có giá vốn → cảnh báo lãi đang cao hơn thực tế', await E(`/chưa có giá vốn, lãi đang tính cao hơn/.test(document.getElementById('docReport').textContent)`));
  await NOTOAST(); await pg.shot(SHOT + '/s89_2_bao_cao.png');

  console.log('— 3. Đủ giá vốn');
  const g = (await A('get', { table: 'docs', id: hd.id })).data;
  await A('save', { table: 'docs', rec: g.doc, items: g.items.map(x => /Lắp đặt/.test(x.name) ? Object.assign({}, x, { cost: 1200000 }) : x) });
  await go('#/doc/' + hd.id + '/buy');
  const b2 = await tab('buy');
  T('nhập giá mua tay cho dòng còn lại → hết nhãn vàng, nguồn "Nhập tay"', b2.st === '' && !b2.n && await E(`document.querySelectorAll('#buyLines tbody tr')[1].cells[10].textContent`) === 'Nhập tay', b2);

  console.log('— 4. PO thuộc HĐ (không dùng tính lãi)');
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, sign_date: '2026-12-06', doc_no: 'PO 89' }, items: [{ code: 'BCC-4', name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 2, price: 400000, vat_line: 10 }] })).data.doc;
  const PF2 = (await A('projectProfit', { id: pj.id })).data.docs;
  await go('#/doc/' + po.id + '/report');
  const inb = PF2.find(x => x.id === po.id).in_basis;
  T('báo cáo theo cách dự án tính lãi (Code.gs in_basis): không tính thì ghi chú, có tính thì hiện bảng lãi', inb ? await E(`!!document.getElementById('repProfit')`) : await E(`/không dùng để tính lãi/.test(document.getElementById('docReport').textContent)`), { inb });

  console.log('— 5. Người không xem được chi phí / lãi');
  await E(`S.perms.canCost=false`);
  await go('#/doc/' + hd.id + '/report');
  T('không có bảng Lãi, không có bảng giá vốn', await E(`!document.getElementById('pjProfit')&&!document.getElementById('buyLines')`));
  T('vẫn có phần thanh toán, không có giá vốn, lãi', await E(`!!document.getElementById('docMoney')&&!document.getElementById('repProfit')&&!document.getElementById('docReport')`) && !(await E(`/Giá vốn|Lãi/.test(document.getElementById('view').textContent)`)));
  await E(`S.perms.canCost=true`);

  console.log('— 6. HĐ mới chưa lưu');
  await go('#/doc/new?type=HD&project=' + pj.id);
  T('HĐ mới: chỉ có 2 tab nhập, không có Mua hàng, Báo cáo', await keys() === 'info,lines' && await E(`!document.getElementById('docReport')&&!document.getElementById('docBuy')`), await keys());

  console.log('— 7. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/report', 3200);
  T('điện thoại: ô tóm tắt xếp dọc, trang không tràn ngang', await E(`document.documentElement.scrollWidth`) <= 392 && await E(`(()=>{const k=[...document.querySelectorAll('#repKpi .kpi')].map(x=>x.getBoundingClientRect().top);return k[1]>k[0]})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s89_3_dien_thoai.png');

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

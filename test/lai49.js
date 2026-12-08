// Bản 49: Lãi từng HĐ / PO / Phụ lục và từng dòng (projectProfit) — kiểm ở máy chủ
// Phần 1 ghi lại số liệu lãi hiện tại của dự án (calcProject_, chụp từ bản 48): sửa xong phải ra y hệt.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SNAP = process.env.SNAP === '1';
// Chụp từ bản 48 (SNAP=1) — KHÔNG sửa tay
const OLD = {"P1":{"value":23150000,"revenue":20100000,"cogs":12380000,"cogs_plan":12300000,"cost_hato":500000,"cost_goods":14500000,"profit":8150000,"profit_real":7220000,"delivered_value":20100000},"P2":{"value":840000,"revenue":600000,"cogs":400000,"cogs_plan":400000,"cost_hato":0,"cost_goods":560000,"profit":280000,"profit_real":200000,"delivered_value":600000},"P3":{"value":13000000,"revenue":5200000,"cogs":800000,"cogs_plan":800000,"cost_hato":333333,"cost_goods":2000000,"profit":10666667,"profit_real":4066667,"delivered_value":5200000}};
const KEYS = ['value', 'revenue', 'cogs', 'cogs_plan', 'cost_hato', 'cost_goods', 'profit', 'profit_real', 'delivered_value'];
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const add = n => E(`addD(today(),${n})`), td = await E('today()');
  const L = (name, unit, qty, price, cost, cost_list, extra) => Object.assign({ name, unit, qty, price, cost, cost_list, disc_pct: 0 }, extra || {});
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Long' } })).data;
  // ---- P1: dự án thường, đủ các nguồn giá vốn
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Minh Long', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, vat_pct: 10, doc_no: 'HĐ-ML-49', sign_date: await add(-20), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [
    L('Bình chữa cháy bột ABC 8kg', 'Bình', 10, 300000, '', 200000),
    L('Tủ chữa cháy trong nhà', 'Cái', 5, 1500000, 1000000, 1000000),
    L('Van góc D50', 'Cái', 20, 100000, 70000, 60000, { vat_line: 8 }),
    L('Đầu báo khói nhập khẩu', 'Cái', 8, 900000, '', 0),
    L('Bộ nút ấn khẩn', 'Bộ', 3, 250000, 0, 0),
    L('Chi phí vận chuyển', 'Chuyến', 1, 500000, 0, 0)] })).data.doc;
  let its = (await A('get', { table: 'docs', id: hd.id })).data.items; const I = n => its.find(x => x.name === n);
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Sài Gòn' } })).data;
  const pr = await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: await add(-15), vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: p1.id, doc_id: hd.id, doc_item_id: I('Bình chữa cháy bột ABC 8kg').id, name: 'Bình ABC 8kg', unit: 'Bình', qty: 6, price: 210000 }] });
  const tk = await A('importSave', { rec: { decl_no: '107700049001', reg_date: await add(-12), exporter_name: 'Hochiki Asia' }, items: [{ line_no: 1, description: 'Đầu báo khói', qty: 8, unit: 'Cái', tax_value: 4000000, nk_amount: 400000 }] });
  const tkg = (await A('importGet', { id: tk.data.id || tk.data.decl.id })).data;
  const al = await A('importAllocSet', { decl_item_id: tkg.items[0].id, doc_id: hd.id, doc_item_id: I('Đầu báo khói nhập khẩu').id, qty: 8 });
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', status: 'DA_KY', project_id: p1.id, parent_id: hd.id, sign_date: await add(-10) }, items: [
    L('Tủ chữa cháy trong nhà', 'Cái', 6, 1450000, 1000000, 1000000, { ref_item_id: I('Tủ chữa cháy trong nhà').id }), L('Kệ để bình', 'Cái', 4, 250000, 150000)] })).data.doc;
  const plits = (await A('get', { table: 'docs', id: pl.id })).data.items;
  its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const dl = (name, q) => ({ doc_id: hd.id, doc_item_id: I(name).id, name, unit: I(name).unit, qty: q });
  await A('save', { table: 'deliveries', rec: { project_id: p1.id, date: await add(-5), status: 'DA_GIAO' }, items: [dl('Bình chữa cháy bột ABC 8kg', 8), dl('Tủ chữa cháy trong nhà', 5), dl('Van góc D50', 10), dl('Đầu báo khói nhập khẩu', 8), dl('Bộ nút ấn khẩn', 3), dl('Chi phí vận chuyển', 1),
    { doc_id: pl.id, doc_item_id: plits.find(x => x.name === 'Kệ để bình').id, name: 'Kệ để bình', unit: 'Cái', qty: 4 }], force: true });
  await A('save', { table: 'costs', rec: { project_id: p1.id, doc_id: hd.id, date: await add(-4), type: 'Vận chuyển', amount: 300000, payer: 'HATO' } });
  await A('save', { table: 'costs', rec: { project_id: p1.id, date: await add(-4), type: 'Khác', amount: 200000, payer: 'HATO' } });
  await A('save', { table: 'costs', rec: { project_id: p1.id, date: await add(-4), type: 'Khác', amount: 150000, payer: 'KHACH' } });
  // ---- P2: HĐ rồi PO thay (PO là cơ sở)
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Long An', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd2 = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: p2.id, sign_date: await add(-30), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Ống thép D100', 'm', 10, 120000, 80000, 80000)] })).data.doc;
  const po2 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: p2.id, parent_id: hd2.id, doc_no: 'PO-LA-1', sign_date: await add(-25) }, items: [L('Ống thép D100', 'm', 7, 120000, 80000, 80000)] })).data.doc;
  const po2i = (await A('get', { table: 'docs', id: po2.id })).data.items[0];
  await A('save', { table: 'deliveries', rec: { project_id: p2.id, date: await add(-3), status: 'DA_GIAO' }, items: [{ doc_id: po2.id, doc_item_id: po2i.id, name: po2i.name, unit: 'm', qty: 5 }], force: true });
  // ---- P3: hồ sơ theo khách, 2 HĐ
  const le = (await A('ensureRetail', { customer_id: cu.id })).data;
  const h31 = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: le.id, doc_no: 'HĐ01', sign_date: await add(-8), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Bình ABC 4kg', 'Bình', 10, 300000, 200000, 200000)] })).data.doc;
  const h32 = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: le.id, doc_no: 'HĐ02', sign_date: await add(-6), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Tủ điện điều khiển', 'Cái', 5, 2000000, 0, 0)] })).data.doc;
  const h31i = (await A('get', { table: 'docs', id: h31.id })).data.items[0], h32i = (await A('get', { table: 'docs', id: h32.id })).data.items[0];
  await A('save', { table: 'deliveries', rec: { project_id: le.id, date: await add(-2), status: 'DA_GIAO' }, items: [{ doc_id: h31.id, doc_item_id: h31i.id, name: h31i.name, unit: 'Bình', qty: 4 }, { doc_id: h32.id, doc_item_id: h32i.id, name: h32i.name, unit: 'Cái', qty: 2 }], force: true });
  await A('save', { table: 'costs', rec: { project_id: le.id, doc_id: h32.id, date: await add(-1), type: 'Lắp đặt', amount: 333333, payer: 'HATO' } });

  console.log('— 1. Số liệu lãi dự án giữ nguyên như bản 48');
  T('dữ liệu thử lưu được (đơn mua, tờ khai, gắn TK)', pr.ok && tk.ok && al.ok, [pr.error, tk.error, al.error]);
  const S = {}; for (const [k, p] of [['P1', p1], ['P2', p2], ['P3', le]]) { const s = (await A('projectBundle', { id: p.id })).data.summary; S[k] = {}; KEYS.forEach(x => S[k][x] = s[x]); }
  if (SNAP) { console.log('SNAP ' + JSON.stringify(S)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0); }
  for (const k of ['P1', 'P2', 'P3']) T(k + ': giá trị ký, doanh thu, giá vốn, chi phí, lãi = bản 48', JSON.stringify(S[k]) === JSON.stringify(OLD[k]), { now: S[k], old: OLD[k] });

  console.log('— 2. Lãi từng văn bản (P1)');
  let r = await A('projectProfit', { id: p1.id }); T('projectProfit chạy', r.ok, r); const P = r.data;
  const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
  const inB = P.docs.filter(d => d.in_basis);
  T('tổng doanh thu các văn bản = doanh thu dự án', sum(inB, 'revenue') === S.P1.revenue, [sum(inB, 'revenue'), S.P1.revenue]);
  T('tổng giá vốn các văn bản = giá vốn dự án (lệch 0 đồng)', sum(inB, 'cogs') === S.P1.cogs, [sum(inB, 'cogs'), S.P1.cogs]);
  T('chi phí: theo văn bản + chung dự án = chi phí phát sinh (không tính khách trả)', sum(inB, 'cost_hato') + P.common.cost_hato === S.P1.cost_hato && P.common.cost_hato === 200000, [sum(inB, 'cost_hato'), P.common.cost_hato, S.P1.cost_hato]);
  T('tổng lãi các văn bản − chi phí chung = lợi nhuận gộp dự án', sum(inB, 'profit_real') - P.common.cost_hato === S.P1.profit_real, [sum(inB, 'profit_real'), P.common.cost_hato, S.P1.profit_real]);
  T('tổng lãi dự kiến các văn bản − chi phí chung = lãi dự kiến dự án', sum(inB, 'profit') - P.common.cost_hato === S.P1.profit, [sum(inB, 'profit'), S.P1.profit]);
  const dH = P.docs.find(d => d.id === hd.id), dP = P.docs.find(d => d.id === pl.id);
  T('HĐ và Phụ lục tách riêng, chi phí 300.000 gắn HĐ', dH && dP && dH.cost_hato === 300000 && dP.cost_hato === 0, P.docs.map(d => [d.code, d.cost_hato]));
  T('Phụ lục: doanh thu 1.000.000, vốn 600.000, lãi 400.000', dP.revenue === 1000000 && dP.cogs === 600000 && dP.profit_real === 400000, dP);
  const ln = n => dH.lines.find(x => x.name === n) || {};
  T('dòng sửa bằng Phụ lục nằm ở HĐ với SL / giá mới (6 × 1.450.000)', ln('Tủ chữa cháy trong nhà').qty === 6 && ln('Tủ chữa cháy trong nhà').price === 1450000, ln('Tủ chữa cháy trong nhà'));

  console.log('— 3. Nguồn giá vốn từng dòng');
  T('Bình ABC: đơn mua 210.000 (giá chốt tự lấy từ đơn mua, cả 8 cái đã giao)', ln('Bình chữa cháy bột ABC 8kg').src === 'buy' && ln('Bình chữa cháy bột ABC 8kg').cogs === 8 * 210000 && ln('Bình chữa cháy bột ABC 8kg').cost_list === 200000, ln('Bình chữa cháy bột ABC 8kg'));
  T('Tủ: Bảng giá', ln('Tủ chữa cháy trong nhà').src === 'list', ln('Tủ chữa cháy trong nhà'));
  T('Van góc: nhập tay (70.000 khác bảng giá 60.000)', ln('Van góc D50').src === 'manual' && ln('Van góc D50').cost === 70000, ln('Van góc D50'));
  const dk = ln('Đầu báo khói nhập khẩu');
  T('Đầu báo: tờ khai, giá vốn 550.000 = 500.000 tính thuế + 50.000 thuế NK', dk.src === 'tk' && dk.cost === 550000 && dk.nk_unit === 50000 && dk.base_unit === 500000, dk);
  T('thuế NK trong giá vốn của HĐ = 8 × 50.000', dH.nk === 400000, dH.nk);
  T('Nút ấn: chưa có giá vốn', ln('Bộ nút ấn khẩn').src === 'none' && ln('Bộ nút ấn khẩn').missing, ln('Bộ nút ấn khẩn'));
  T('Chi phí vận chuyển: dòng chi phí, không tính là thiếu giá vốn', ln('Chi phí vận chuyển').src === 'costline' && !ln('Chi phí vận chuyển').missing, ln('Chi phí vận chuyển'));
  T('HĐ có 1 dòng chưa có giá vốn, tổng dự án 1 dòng', dH.n_missing === 1 && P.missing === 1, [dH.n_missing, P.missing]);
  T('lãi dòng = doanh thu − giá vốn (Van góc: 10 × (100.000 − 70.000))', ln('Van góc D50').profit_real === 300000, ln('Van góc D50'));
  T('lãi dòng thiếu giá vốn = toàn bộ doanh thu (3 × 250.000)', ln('Bộ nút ấn khẩn').profit_real === 750000, ln('Bộ nút ấn khẩn'));

  console.log('— 4. PO thay HĐ (P2), hồ sơ theo khách (P3)');
  const Q = (await A('projectProfit', { id: p2.id })).data;
  T('P2: HĐ không tính (đã có PO), PO tính', Q.docs.find(d => d.id === hd2.id).in_basis === false && Q.docs.find(d => d.id === po2.id).in_basis === true, Q.docs.map(d => [d.code, d.in_basis]));
  T('P2: lãi PO = 5 × (120.000 − 80.000) = lợi nhuận dự án', Q.docs.find(d => d.id === po2.id).profit_real === 200000 && S.P2.profit_real === 200000, [Q.docs, S.P2]);
  const R = (await A('projectProfit', { id: le.id })).data, r1 = R.docs.find(d => d.id === h31.id), r2 = R.docs.find(d => d.id === h32.id);
  T('P3: HĐ01 lãi 4 × 100.000', r1.profit_real === 400000, r1);
  T('P3: HĐ02 thiếu giá vốn, trừ chi phí lắp đặt 333.333', r2.n_missing === 1 && r2.profit_real === 2 * 2000000 - 333333, r2);
  T('P3: tổng 2 HĐ = lợi nhuận hồ sơ', r1.profit_real + r2.profit_real - R.common.cost_hato === S.P3.profit_real, [r1.profit_real, r2.profit_real, S.P3.profit_real]);
  T('biên lãi = lãi / doanh thu; doanh thu 0 → biên 0 (không chia 0)', Math.abs(r1.margin_real - 400000 / 1200000) < 1e-9 && R.docs.every(d => isFinite(d.margin_real)));

  console.log('— 5. Dự án trống, dữ liệu bản cũ');
  const p4 = (await A('save', { table: 'projects', rec: { name: 'Dự án chưa ký', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const Z = await A('projectProfit', { id: p4.id });
  T('dự án chưa có văn bản: không lỗi, 0 văn bản', Z.ok && Z.data.docs.length === 0 && Z.data.missing === 0, Z);
  T('không tìm thấy dự án → báo lỗi tiếng Việt', /Không tìm thấy dự án/.test((await A('projectProfit', { id: 'X' })).error || ''));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });

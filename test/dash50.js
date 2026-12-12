// Bản 50: Dashboard — so kỳ trước, theo 12 tháng (máy chủ tính). Phần 1 ghi lại số liệu Dashboard hiện tại (chụp từ bản 49).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SNAP = process.env.SNAP === '1';
const OLD = {"all":{"kpi":{"quote_total":30000000,"converted_value":12379678900,"quote_sent":2,"quote_won":0,"close_rate":0,"quote_count":3,"hd_count":4,"po_count":1,"plhd_count":0,"hd_value":12385678900,"po_value":12000000,"active_projects":4,"delivered_pct_all":0.9988691144485177},"projectsByStatus":[{"status":"Đang thực hiện","count":4}],"deliveryProgress":[{"id":"P4","pct":0},{"id":"P2","pct":0.5},{"id":"P1","pct":0.7},{"id":"P5","pct":1}],"active":4,"pnl":[["Sân bay Long Thành gói PCCC",12345678900,12345678900,10000000000,0,2345678900,2345678900],["GRAND MERCURE HỘI AN",20000000,14000000,9000000,600000,5900000,4400000],["Kho lạnh Long An",12000000,6000000,4000000,0,4000000,2000000],["Nhà xưởng Bình Dương",2000000,0,0,0,600000,0]]},"nov":{"kpi":{"quote_total":20000000,"converted_value":12357678900,"quote_sent":1,"quote_won":0,"close_rate":0,"quote_count":2,"hd_count":1,"po_count":1,"plhd_count":0,"hd_value":12345678900,"po_value":12000000,"active_projects":4,"delivered_pct_all":0.9988691144485177},"projectsByStatus":[{"status":"Đang thực hiện","count":4}],"deliveryProgress":[{"id":"P4","pct":0},{"id":"P2","pct":0.5},{"id":"P1","pct":0.7},{"id":"P5","pct":1}],"active":4,"pnl":[["Sân bay Long Thành gói PCCC",12345678900,12345678900,10000000000,0,2345678900,2345678900],["Kho lạnh Long An",12000000,6000000,4000000,0,4000000,2000000]]},"oct":{"kpi":{"quote_total":10000000,"converted_value":0,"quote_sent":1,"quote_won":0,"close_rate":0,"quote_count":1,"hd_count":1,"po_count":0,"plhd_count":0,"hd_value":18000000,"po_value":0,"active_projects":4,"delivered_pct_all":0.9988691144485177},"projectsByStatus":[{"status":"Đang thực hiện","count":4}],"deliveryProgress":[{"id":"P4","pct":0},{"id":"P2","pct":0.5},{"id":"P1","pct":0.7},{"id":"P5","pct":1}],"active":4,"pnl":[["Kho lạnh Long An",12000000,6000000,4000000,0,4000000,2000000]]},"cu2":{"kpi":{"quote_total":0,"converted_value":12000000,"quote_sent":0,"quote_won":0,"close_rate":0,"quote_count":0,"hd_count":1,"po_count":1,"plhd_count":0,"hd_value":18000000,"po_value":12000000,"active_projects":1,"delivered_pct_all":0.5},"projectsByStatus":[{"status":"Đang thực hiện","count":1}],"deliveryProgress":[{"id":"P2","pct":0.5}],"active":1,"pnl":[["Kho lạnh Long An",12000000,6000000,4000000,0,4000000,2000000]]}}; // chụp từ bản 49 (SNAP=1) — KHÔNG sửa tay
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const add = n => E(`addD(today(),${n})`);
  const L = (name, unit, qty, price, cost) => ({ name, unit, qty, price, cost, cost_list: cost, disc_pct: 0 });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật và Xây dựng Searefico' } })).data;
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Long' } })).data;
  const PJ = async (name, cid, st) => (await A('save', { table: 'projects', rec: { name, customer_id: cid || cu.id, status: st || 'Đang thực hiện' } })).data;
  const DOC = async (rec, items) => { const d = (await A('save', { table: 'docs', rec: Object.assign({ terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, rec), items })).data.doc; return { d, its: (await A('get', { table: 'docs', id: d.id })).data.items }; };
  const DEL = async (pid, date, rows, st) => A('save', { table: 'deliveries', rec: { project_id: pid, date, status: st || 'DA_GIAO' }, items: rows.map(([D, i, q]) => ({ doc_id: D.d.id, doc_item_id: D.its[i].id, name: D.its[i].name, unit: D.its[i].unit, qty: q })), force: true });
  // P1: HĐ ký 11/2025, giao rải 3 kỳ (giao dư ở kỳ cuối), chi phí 2 kỳ + khách trả
  const p1 = await PJ('GRAND MERCURE HỘI AN');
  const h1 = await DOC({ type: 'HD', project_id: p1.id, sign_date: '2025-11-10' }, [L('Bình chữa cháy bột ABC 4kg', 'Bình', 10, 1000000, 600000), L('Tủ chữa cháy âm tường', 'Cái', 5, 2000000, 1500000)]);
  await DEL(p1.id, '2025-11-20', [[h1, 0, 3]]);
  await DEL(p1.id, '2026-10-15', [[h1, 0, 4], [h1, 1, 2]]);
  await DEL(p1.id, '2026-11-05', [[h1, 0, 5]]);
  await A('save', { table: 'costs', rec: { project_id: p1.id, date: '2026-11-07', type: 'Vận chuyển', amount: 500000, payer: 'HATO' } });
  await A('save', { table: 'costs', rec: { project_id: p1.id, date: '2025-11-25', type: 'Khác', amount: 100000, payer: 'HATO' } });
  await A('save', { table: 'costs', rec: { project_id: p1.id, date: '2026-11-08', type: 'Khác', amount: 999000, payer: 'KHACH' } });
  // P2: HĐ 10/2026 rồi PO 11/2026 (PO là cơ sở)
  const p2 = await PJ('Kho lạnh Long An', cu2.id);
  const h2 = await DOC({ type: 'HD', project_id: p2.id, sign_date: '2026-10-01' }, [L('Đầu báo khói', 'Cái', 6, 3000000, 2000000)]);
  const o2 = await DOC({ type: 'PO', project_id: p2.id, parent_id: h2.d.id, doc_no: 'PO-LA', sign_date: '2026-11-03' }, [L('Đầu báo khói', 'Cái', 4, 3000000, 2000000)]);
  await DEL(p2.id, '2026-11-20', [[o2, 0, 2]]);
  // P4: đang làm, chưa giao, có phiếu giao nháp sắp tới
  const p4 = await PJ('Nhà xưởng Bình Dương');
  const h4 = await DOC({ type: 'HD', project_id: p4.id, sign_date: '2026-09-09' }, [L('Van góc D50', 'Cái', 20, 100000, 70000)]);
  const nd = await add(5); await DEL(p4.id, nd, [[h4, 0, 10]], 'NHAP');
  // P5: tiền rất lớn
  const p5 = await PJ('Sân bay Long Thành gói PCCC');
  const h5 = await DOC({ type: 'HD', project_id: p5.id, sign_date: '2026-11-15' }, [L('Hệ thống chữa cháy tổng thể', 'Gói', 1, 12345678900, 10000000000)]);
  await DEL(p5.id, '2026-11-16', [[h5, 0, 1]]);
  // bản 109: giao đủ 100% → tự Hoàn thành; số chụp bản 49 tính P5 là đang thực hiện → giả lập anh chọn tay lại "Đang thực hiện" (giữ nguyên số so sánh)
  await A('save', { table: 'projects', rec: Object.assign({}, p5, { status: 'Đang thực hiện' }) });
  // Báo giá: 11/2026 gửi, 10/2026 gửi, 11/2026 nháp
  const Q = async (date, st) => (await A('save', { table: 'quotes', rec: { project_id: p4.id, vat_pct: 8, status: st, date, valid_days: 30 }, items: [L('Bình ABC 4kg', 'Bình', 10, 1000000, 600000)] })).data.quote;
  await Q('2026-11-02', 'Đã gửi'); await Q('2026-10-05', 'Đã gửi'); await Q('2026-11-12', 'Nháp');
  const D = async p => (await A('dashboard', p)).data;
  const NOV = { from: '2026-11-01', to: '2026-11-31' }, OCT = { from: '2026-10-01', to: '2026-10-31' };
  const old = async () => { const o = {}; for (const [k, p] of [['all', {}], ['nov', NOV], ['oct', OCT], ['cu2', { customer_id: cu2.id }]]) { const d = await D(p); o[k] = { kpi: d.kpi, projectsByStatus: d.projectsByStatus, deliveryProgress: d.deliveryProgress.map(x => ({ id: x.id === p4.id ? 'P4' : x.id === p1.id ? 'P1' : x.id === p2.id ? 'P2' : 'P5', pct: x.pct })), active: d.active.length, pnl: (d.pnl || []).map(x => [x.name, x.value, x.revenue, x.cogs, x.cost_hato, x.profit, x.profit_real]) }; } return o; };

  console.log('— 1. Số liệu Dashboard cũ giữ nguyên');
  const now = await old();
  if (SNAP) { console.log('SNAP ' + JSON.stringify(now)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0); }
  for (const k of Object.keys(OLD)) T('kỳ "' + k + '": kpi, tiến độ giao, bảng tài chính = bản 49', JSON.stringify(now[k]) === JSON.stringify(OLD[k]), { now: now[k], old: OLD[k] });

  console.log('— 2. So với kỳ trước (tháng 11/2026 so tháng 10/2026)');
  const dn = await D(NOV), cur = dn.period.cur, prv = dn.period.prev;
  T('kỳ trước = 01/10 – 31/10', dn.period.prev_from === '2026-10-01' && dn.period.prev_to === '2026-10-31', dn.period);
  // T11: P1 giao 5 nhưng chỉ còn 3 trong SL HĐ → 3 × 1tr; P2 2 × 3tr; P5 12.345.678.900
  T('doanh thu T11 = 3.000.000 + 6.000.000 + 12.345.678.900 (giao dư không tính)', cur.revenue === 3000000 + 6000000 + 12345678900, cur);
  T('giá vốn T11 = 3 × 600.000 + 2 × 2.000.000 + 10.000.000.000', cur.cogs === 1800000 + 4000000 + 10000000000, cur);
  T('chi phí T11 = 500.000 (khách trả không tính)', cur.cost === 500000, cur);
  T('lãi T11 = doanh thu − giá vốn − chi phí', cur.profit === cur.revenue - cur.cogs - cur.cost, cur);
  T('giá trị ký T11 = PO 12.000.000 + HĐ 12.345.678.900 = số cũ "converted_value"', cur.signed === 12000000 + 12345678900 && cur.signed === dn.kpi.converted_value, [cur.signed, dn.kpi.converted_value]);
  T('doanh thu T10 = 4 × 1tr + 2 × 2tr', prv.revenue === 8000000, prv);
  T('báo giá kỳ trước: 1 BG, 10.000.000, 1 đã gửi', prv.quote_count === 1 && prv.quote_total === 10000000 && prv.quote_sent === 1 && prv.close_rate === 0, prv);
  const d25 = await D({ from: '2025-10-01', to: '2025-10-31' });
  T('kỳ trước trống: số 0, không lỗi chia 0', d25.period.prev.revenue === 0 && d25.period.prev.signed === 0 && d25.period.prev.close_rate === 0, d25.period.prev);
  const dq = await D({ from: '2026-10-01', to: '2026-12-31' });
  T('quý: kỳ trước = 01/07 – 30/09 (lùi 3 tháng)', dq.period.prev_from === '2026-07-01' && dq.period.prev_to === '2026-09-30', dq.period);
  const dc = await D({ from: '2026-11-10', to: '2026-11-19' });
  T('khoảng tùy chọn 10 ngày: kỳ trước 10 ngày liền trước', dc.period.prev_from === '2026-10-31' && dc.period.prev_to === '2026-11-09', dc.period);
  T('khoảng tùy chọn: doanh thu 11–19/11 = P5', dc.period.cur.revenue === 12345678900, dc.period.cur);
  const da = await D({});
  const dfeb = await D({ from: '2027-03-01', to: '2027-03-31' });
  T('tháng 3/2027: kỳ trước 01/02 – 28/02', dfeb.period.prev_from === '2027-02-01' && dfeb.period.prev_to === '2027-02-28', dfeb.period);
  T('"Tất cả": không có kỳ trước', da.period.prev === null, da.period);
  T('"Tất cả": cộng dồn = tổng các dự án (doanh thu, giá vốn, lãi)', ['revenue', 'cogs'].every(k => da.period.cur[k] === da.pnl.reduce((s, x) => s + x[k], 0)) && da.period.cur.profit === da.pnl.reduce((s, x) => s + x.profit_real, 0), [da.period.cur, da.pnl.map(x => [x.revenue, x.cogs, x.profit_real])]);

  const pp = dn.pnlPeriod, P = id => pp.find(x => x.id === id) || {};
  T('lãi từng dự án trong T11: P1 3tr − 1,8tr − 0,5tr; P2 6tr − 4tr; P4 không có', P(p1.id).profit_real === 700000 && P(p2.id).profit_real === 2000000 && !pp.some(x => x.id === p4.id), pp);
  T('cộng lãi các dự án trong kỳ = lãi kỳ', pp.reduce((s, x) => s + x.profit_real, 0) === cur.profit, [pp, cur.profit]);
  T('"Tất cả": lãi từng dự án = lợi nhuận gộp lũy kế (bảng cũ)', da.pnlPeriod.every(x => { const o = da.pnl.find(y => y.id === x.id); return o && o.profit_real === x.profit_real && o.revenue === x.revenue; }), [da.pnlPeriod, da.pnl.map(x => [x.id, x.profit_real])]);
  console.log('— 3. 12 tháng');
  const bm = dn.byMonth;
  T('12 tháng, kết thúc ở tháng đang xem', bm.length === 12 && bm[11].m === '2026-11' && bm[0].m === '2025-12', bm.map(x => x.m));
  T('T11/2026: doanh thu = số kỳ đang xem; cùng kỳ năm trước = 3.000.000', bm[11].revenue === cur.revenue && bm[11].ly_revenue === 3000000, bm[11]);
  T('tháng trống: 0', bm[1].revenue === 0 && bm[1].signed === 0, bm[1]);
  const b12 = (await D({ from: '2026-12-01', to: '2026-12-31' })).byMonth;
  const tot = b12.reduce((s, x) => s + x.revenue + x.ly_revenue, 0), totP = b12.reduce((s, x) => s + x.profit + x.ly_profit, 0);
  T('24 tháng cộng lại = tổng doanh thu và lãi các dự án', tot === da.period.cur.revenue && totP === da.period.cur.profit, [tot, totP, da.period.cur]);
  T('lãi T11/2025 = 3tr − 1,8tr giá vốn − 0,1tr chi phí', b12[10].ly_profit === 1100000, b12[10]);
  const dcu = await D({ customer_id: cu2.id, from: NOV.from, to: NOV.to });
  T('lọc khách: chỉ số của khách đó', dcu.period.cur.revenue === 6000000 && dcu.byMonth[11].revenue === 6000000, dcu.period.cur);

  console.log('— 4. Tiến độ giao: ngày giao kế tiếp');
  const p4r = dn.deliveryProgress.find(x => x.id === p4.id), p1r = dn.deliveryProgress.find(x => x.id === p1.id);
  T('dự án có phiếu giao nháp sắp tới: ngày giao kế tiếp', p4r.next_date === nd, [p4r, nd]);
  T('không có phiếu sắp giao: trống', p1r.next_date === '', p1r);
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

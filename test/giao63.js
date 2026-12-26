// Bản 63: 1 HĐ nhiều PO — nối dòng PO với hạng mục HĐ, thống kê giao hàng theo hạng mục HĐ (kiểm ở máy chủ)
// Phần 1 ghi lại thống kê giao hàng + số liệu dự án hiện tại (chụp từ bản 62, SNAP=1): sửa xong phải ra y hệt.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SNAP = process.env.SNAP === '1';
// Chụp từ bản 62 (SNAP=1) — KHÔNG sửa tay
const OLD = {"stats":{"deliveries":["DA_GIAO","DA_GIAO","NHAP"],"docs":[{"no":"HĐ-PH-63","type":"HD","pct":97025,"rows":[["Bình chữa cháy bột ABC 8kg",100,0,100,[]],["Tủ chữa cháy trong nhà",25,5,20,[5]],["Van góc D50",50,0,50,[]],["Đầu báo khói",10,0,10,[]],["Đầu báo khói dự phòng",2,0,2,[]]]},{"no":"","type":"PLHD","pct":0,"rows":[["Kệ để bình",30,0,30,[]]]},{"no":"PO-001","type":"PO","pct":250000,"rows":[["Bình chữa cháy bột ABC 8kg",30,20,10,[20]],["Tủ chữa cháy trong nhà",10,0,10,[]]]},{"no":"PO-002","type":"PO","pct":575080,"rows":[["Bình bột ABC 8kg",40,30,10,[30]],["Van góc D50",20,0,20,[10]],["Hàng lạ không có trong HĐ",5,0,5,[]],["Đầu báo khói quang",4,0,4,[]]]},{"no":"PO-003","type":"PO","pct":0,"rows":[["Kệ để bình",10,0,10,[]]]}]},"statsLE":{"deliveries":[],"docs":[{"no":"HĐ01","type":"HD","pct":0,"rows":[["Bình ABC 4kg",10,0,10,[]]]},{"no":"HĐ02","type":"HD","pct":0,"rows":[["Bình ABC 4kg",6,0,6,[]]]},{"no":"PO-L1","type":"PO","pct":0,"rows":[["Bình ABC 4kg",4,0,4,[]]]}]},"sum":{"P":{"value":41150000,"revenue":22500000,"cogs":0,"delivered_value":22500000},"L":{"value":3000000,"revenue":0,"cogs":0,"delivered_value":0}}};
const KEYS = ['value', 'revenue', 'cogs', 'delivered_value', 'basis'];
async function build(A, add) {
  const L = (name, unit, qty, price, extra) => Object.assign({ name, unit, qty, price, cost: '', cost_list: 0 }, extra || {});
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Đầu tư Xây dựng Phú Hưng' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Phú Hưng giai đoạn 2', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, vat_pct: 10, doc_no: 'HĐ-PH-63', sign_date: await add(-40), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [
    L('Bình chữa cháy bột ABC 8kg', 'Bình', 100, 300000, { code: 'SP001' }),
    L('Tủ chữa cháy trong nhà', 'Cái', 20, 1500000, { code: 'SP002' }),
    L('Van góc D50', 'Cái', 50, 100000, { model: 'V50' }),
    L('Đầu báo khói', 'Cái', 10, 400000, { code: 'SP004' }),
    L('Đầu báo khói dự phòng', 'Cái', 2, 400000, { code: 'SP004' })] })).data.doc;
  let its = (await A('get', { table: 'docs', id: hd.id })).data.items; const I = n => its.find(x => x.name === n);
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', status: 'DA_KY', project_id: pj.id, parent_id: hd.id, sign_date: await add(-35) }, items: [
    L('Tủ chữa cháy trong nhà', 'Cái', 25, 1500000, { code: 'SP002', ref_item_id: I('Tủ chữa cháy trong nhà').id }), L('Kệ để bình', 'Cái', 30, 150000)] })).data.doc;
  const plits = (await A('get', { table: 'docs', id: pl.id })).data.items;
  // PO01 lấy từ HĐ (đã nối dòng), PO02 + PO03 kiểu cũ (gõ tay, chưa nối)
  const po1 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, doc_no: 'PO-001', sign_date: await add(-30) }, items: [
    L('Bình chữa cháy bột ABC 8kg', 'Bình', 30, 300000, { code: 'SP001', ref_item_id: I('Bình chữa cháy bột ABC 8kg').id }),
    L('Tủ chữa cháy trong nhà', 'Cái', 10, 1500000, { code: 'SP002', ref_item_id: I('Tủ chữa cháy trong nhà').id })] })).data.doc;
  const po2 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, doc_no: 'PO-002', sign_date: await add(-20) }, items: [
    L('Bình bột ABC 8kg', 'Bình', 40, 300000, { code: 'SP001' }),
    L('Van góc D50', 'Cái', 20, 100000, { model: 'V50' }),
    L('Hàng lạ không có trong HĐ', 'Cái', 5, 10000),
    L('Đầu báo khói quang', 'Cái', 4, 400000, { code: 'SP004' })] })).data.doc;
  const po3 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, doc_no: 'PO-003', sign_date: await add(-10) }, items: [L('Kệ để bình', 'Cái', 10, 150000)] })).data.doc;
  const P = async d => (await A('get', { table: 'docs', id: d.id })).data.items;
  const p1i = await P(po1), p2i = await P(po2);
  const it = (arr, n) => arr.find(x => x.name === n);
  const d1 = await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-15), status: 'DA_GIAO' }, items: [
    { doc_id: po1.id, doc_item_id: it(p1i, 'Bình chữa cháy bột ABC 8kg').id, name: 'Bình chữa cháy bột ABC 8kg', unit: 'Bình', qty: 20 },
    { doc_id: hd.id, doc_item_id: I('Tủ chữa cháy trong nhà').id, name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 5 }], force: true });
  const d2 = await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-5), status: 'DA_GIAO' }, items: [
    { doc_id: po2.id, doc_item_id: it(p2i, 'Bình bột ABC 8kg').id, name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 30 }], force: true });
  const d3 = await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(2), status: 'NHAP' }, items: [
    { doc_id: po2.id, doc_item_id: it(p2i, 'Van góc D50').id, name: 'Van góc D50', unit: 'Cái', qty: 10 }], force: true });
  // Hồ sơ theo khách: 2 HĐ, PO thuộc HĐ01
  const le = (await A('ensureRetail', { customer_id: cu.id })).data;
  const h31 = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: le.id, doc_no: 'HĐ01', sign_date: await add(-8), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Bình ABC 4kg', 'Bình', 10, 300000, { code: 'SP010' })] })).data.doc;
  const h32 = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: le.id, doc_no: 'HĐ02', sign_date: await add(-6), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Bình ABC 4kg', 'Bình', 6, 300000, { code: 'SP010' })] })).data.doc;
  const po31 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: le.id, parent_id: h31.id, doc_no: 'PO-L1', sign_date: await add(-4) }, items: [L('Bình ABC 4kg', 'Bình', 4, 300000, { code: 'SP010' })] })).data.doc;
  const ok0 = [hd, pl, po1, po2, po3, d1.ok, d2.ok, d3.ok, h31, h32, po31].every(Boolean);
  return { cu, pj, hd, pl, plits, po1, po2, po3, p1i, p2i, le, h31, h32, po31, I, ok0, its };
}
module.exports = { build };
if (require.main === module) (async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const add = n => E(`addD(today(),${n})`);
  const B = await build(A, add);
  console.log('— 1. Thống kê từng văn bản + số liệu dự án giữ nguyên như bản 62');
  T('dữ liệu thử lưu được', B.ok0);
  const st = (await A('deliveryStats', { project_id: B.pj.id })).data, stL = (await A('deliveryStats', { project_id: B.le.id })).data;
  const strip = s => ({ deliveries: s.deliveries.map(d => d.status), docs: s.docs.map(d => ({ no: d.doc_no, type: d.type, pct: Math.round(d.pct * 1e6), rows: d.rows.map(r => [r.name, r.qty, r.delivered, r.remaining, Object.values(r.per).sort()]) })) });
  const S = { stats: strip(st), statsLE: strip(stL), sum: {} };
  for (const [k, p] of [['P', B.pj], ['L', B.le]]) { const s = (await A('projectBundle', { id: p.id })).data.summary; S.sum[k] = {}; KEYS.forEach(x => S.sum[k][x] = s[x]); }
  if (SNAP) { console.log('SNAP ' + JSON.stringify(S)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0); }
  T('thống kê từng HĐ / PLHD / PO (dự án) = bản 62', JSON.stringify(S.stats) === JSON.stringify(OLD.stats), { now: S.stats, old: OLD.stats });
  T('thống kê từng văn bản (hồ sơ theo khách) = bản 62', JSON.stringify(S.statsLE) === JSON.stringify(OLD.statsLE), { now: S.statsLE, old: OLD.statsLE });
  // bản 192: tính theo tổng PO; 5 tủ giao thẳng theo HĐ (7,5 tr) nằm trong 10 tủ của PO nên giá trị không đổi, doanh thu và đã giao có thêm 7,5 tr (trước bị bỏ sót)
  T('giá trị ký, doanh thu, giá vốn, đã giao, căn cứ = bản 62', JSON.stringify(S.sum) === JSON.stringify(OLD.sum), { now: S.sum, old: OLD.sum });
  await require('./giao63_new.js')(T, A, E, B, add);
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });

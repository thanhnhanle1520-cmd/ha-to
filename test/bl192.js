// Bản 192: báo cáo tính theo từng HĐ. HĐ có PO → tổng PO của HĐ đó; HĐ chưa có PO → giá trị HĐ; PO ngoài HĐ tính riêng. Không đổi cấu trúc dữ liệu.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-26T10:00:00+07:00') }), F = s => vm.runInContext(s, E.ctx), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 192' } });
const P = (name, x) => A('save', { table: 'projects', rec: Object.assign({ name, customer_id: cu.id, status: 'Đang thực hiện' }, x) });
const mk = (pj, type, items, x) => { const r = A('save', { table: 'docs', hd2: 'new', rec: Object.assign({ type, project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', vat_pct: 10 }, x), items }); if (!r.doc) throw new Error('hỏi lại: ' + JSON.stringify(r)); return Object.assign(r.doc, { it: A('get', { table: 'docs', id: r.doc.id }).items }); };
const G = (pj, d, i, qty, x) => A('save', { table: 'deliveries', force: true, over_reason: 'thử', rec: Object.assign({ project_id: pj.id, date: '2026-12-10', status: 'DA_GIAO' }, x), items: [{ doc_id: d.id, doc_item_id: d.it[i].id, name: d.it[i].name, unit: 'Cái', qty }] });
const C = pj => { F('RT={}'); return F(`calcProject_(${JSON.stringify(pj.id)})`); }, flow = pj => { F('RT={}'); return F(`projectFlow_(${JSON.stringify(pj.id)})`); };
const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
// mọi nơi phải cộng lại bằng calcProject_
const khop = (n, pj) => {
  const c = C(pj), b = A('projectBundle', { id: pj.id }), g = b.money.groups, pf = A('projectProfit', { id: pj.id }), fl = flow(pj), pc = b.customers, r = A('projectReport', { ids: [pj.id] })[0], dv = b.summary;
  const near = (a, e) => Math.abs(a - e) < 1;
  T(n + ': bảng theo HĐ, tab Lãi, dòng tiền, theo khách, báo cáo cộng đúng bằng số dự án', near(g.total.value, c.value) && near(g.total.done, c.revenue) && near(sum(pf.docs, 'value'), c.value) && near(sum(pf.docs, 'revenue'), c.revenue) && near(sum(pf.docs, 'cogs'), c.cogs) && near(sum(fl, 'signed'), c.value) && near(sum(fl, 'rev'), c.revenue) && near(sum(pc, 'value'), c.value) && near(sum(pc, 'revenue'), c.revenue) && near(r.sales.value, c.value) && near(b.money.total_vat, c.value_vat) && near(dv.value, c.value) && near(r.detail.groups.total.value, c.value) && near(sum(pf.docs, 'cost_goods'), c.cost_goods),
    { value: c.value, rev: c.revenue, g: g.total, pfv: sum(pf.docs, 'value'), pfr: sum(pf.docs, 'revenue'), cogs: [sum(pf.docs, 'cogs'), c.cogs], fl: [sum(fl, 'signed'), sum(fl, 'rev')], pc: [sum(pc, 'value'), sum(pc, 'revenue')], vat: [b.money.total_vat, c.value_vat] });
  return { c, g, b };
};

console.log('— 1. Dự án 2 HĐ, chỉ HĐ 1 ra PO (lỗi V191: báo 40 triệu)');
const p1 = P('DA hai HĐ'), h1 = mk(p1, 'HD', [{ name: 'Tủ', unit: 'Cái', qty: 100, price: 1000000, cost: 700000 }], { doc_no: '21.012/HĐ-DN' }), h2 = mk(p1, 'HD', [{ name: 'Bình', unit: 'Cái', qty: 70, price: 1000000, cost: 800000 }], { doc_no: '22.005/HĐ-DN' });
T('chưa có PO: 170 triệu', C(p1).value === 170e6 && C(p1).basis === 'HD', C(p1).value);
const o1 = mk(p1, 'PO', [{ name: 'Tủ', unit: 'Cái', qty: 40, price: 1000000, cost: 700000 }], { parent_id: h1.id, doc_no: 'PO.01' });
let k = khop('2 HĐ + 1 PO', p1);
T('giá trị ký = PO 40 + HĐ 2 70 = 110 triệu', k.c.value === 110e6 && k.c.basis === 'MIX', [k.c.value, k.c.basis]);
T('bảng: HĐ 1 tổng PO 40, chưa ra PO 60; HĐ 2 theo HĐ', k.g.rows.length === 2 && k.g.rows[0].value === 40e6 && k.g.rows[0].no_po === 60e6 && k.g.rows[0].pos.length === 1 && k.g.rows[1].value === 70e6 && k.g.rows[1].n_po === 0, k.g.rows);
G(p1, h2, 0, 10); k = khop('giao HĐ 2', p1);
T('giao 10 bình theo HĐ 2 → doanh thu 10 triệu (V191 = 0)', k.c.revenue === 10e6, k.c.revenue);
const db = A('dashboard', {}); T('Dashboard: giá trị ký 110 triệu, không cộng cả HĐ lẫn PO', db.kpi.converted_value === 110e6, db.kpi);

console.log('— 2. 1 HĐ, 2 PO, 1 PO ngoài HĐ (hình phác 1)');
const p2 = P('DA nhiều PO'), h = mk(p2, 'HD', [{ code: 'A', name: 'Đầu phun', unit: 'Cái', qty: 1000, price: 100000, cost: 60000 }, { code: 'B', name: 'Tủ điện', unit: 'Cái', qty: 60, price: 1000000, cost: 500000 }], { doc_no: 'D.21.012-01/CC' });
const a = mk(p2, 'PO', [{ code: 'A', name: 'Đầu phun', unit: 'Cái', qty: 420, price: 100000, cost: 60000 }], { parent_id: h.id, doc_no: 'PO.01' }), b = mk(p2, 'PO', [{ code: 'B', name: 'Tủ điện', unit: 'Cái', qty: 26, price: 1000000, cost: 500000 }], { parent_id: h.id, doc_no: 'PO.02' });
const ps = mk(p2, 'PO', [{ name: 'Kệ', unit: 'Cái', qty: 10, price: 100000 }], { doc_no: 'PO-PS', ext: { po_kind: 'own' } });
G(p2, a, 0, 420); G(p2, b, 0, 10); k = khop('HĐ + 2 PO + PO ngoài', p2);
T('giá trị 68 + 1 = 69 triệu', k.c.value === 69e6, k.c.value);
let g = k.g.rows[0]; T('HĐ: 160 triệu, tổng PO 68, giao 52 = 76,5%, còn 16, chưa ra PO 92', g.hd_value === 160e6 && g.value === 68e6 && g.done === 52e6 && Math.abs(g.pct - 52 / 68) < 1e-9 && g.left === 16e6 && g.no_po === 92e6, g);
T('PO ngoài HĐ là dòng riêng, 0%', k.g.rows[1].kind === 'PO_NGOAI' && k.g.rows[1].value === 1e6 && k.g.rows[1].pct === 0, k.g.rows[1]);
const hub = A('docHub', { id: h.id }), R = A('docDelivReport', { id: h.id }), st = A('deliveryStats', { project_id: p2.id }).by_hd[0];
T('trang HĐ, báo cáo giao hàng, thống kê dự án cùng 76,5%', [hub.deliv.pct, R.pct, st.pct].every(x => Math.abs(x - 52 / 68) < 1e-9), [hub.deliv.pct, R.pct, st.pct]);
T('quyết toán vẫn chờ giao hết HĐ (left theo HĐ)', hub.deliv.left === 2, hub.deliv.left);
const html = A('export', { kind: 'bcda', id: p2.id, ids: [p2.id], format: 'html' }).html; T('bản in có bảng theo HĐ, dòng PO ngoài HĐ', /id="bcGroups"/.test(html) && /PO ngoài HĐ/.test(html) && /↳/.test(html) && /68\.000\.000/.test(html));
T('Excel có mục Theo từng hợp đồng', /Theo từng hợp đồng/.test(JSON.stringify(A('exportXlsx', { kind: 'bcda', ids: [p2.id] }))));

console.log('— 3. Giao thẳng theo HĐ dù HĐ đã có PO');
G(p2, h, 1, 4, { date: '2026-12-12' }); k = khop('giao thẳng 4 tủ', p2); g = k.g.rows[0];
T('4 tủ giao thẳng nằm trong 26 tủ PO.02 còn lại: giá trị giữ 68, đã giao 56', g.value === 68e6 && g.done === 56e6 && g.dir === 4e6, g);
G(p2, h, 1, 20, { date: '2026-12-13' }); k = khop('giao thẳng thêm 20 tủ', p2); g = k.g.rows[0];
T('giao thẳng 24, PO còn chỗ 16 → 8 tủ ngoài PO cộng vào giá trị: 76, đã giao 76', g.value === 76e6 && g.done === 76e6 && g.pct === 1 && k.c.revenue === 76e6, g);
G(p2, h, 1, 60, { date: '2026-12-14' }); k = khop('giao vượt HĐ', p2); g = k.g.rows[0];
T('giao vượt SL HĐ: phần dư không tính tiền (tối đa 60 tủ + 42 triệu)', g.done === 102e6 && g.value === 102e6, g);

console.log('— 4. Phụ lục, dữ liệu cũ, dự án theo khách, dự án trống');
const p4 = P('DA phụ lục'), q1 = mk(p4, 'HD', [{ name: 'Van', unit: 'Cái', qty: 10, price: 1000000 }]), q2 = mk(p4, 'HD', [{ name: 'Ống', unit: 'Cái', qty: 5, price: 1000000 }]);
mk(p4, 'PLHD', [{ name: 'Co', unit: 'Cái', qty: 2, price: 1000000 }], { parent_id: q2.id, status: 'DA_KY' }); mk(p4, 'PO', [{ name: 'Van', unit: 'Cái', qty: 3, price: 1000000 }], { parent_id: q1.id });
k = khop('PLHĐ của HĐ chưa có PO', p4); T('3 (PO) + 5 + 2 (PLHĐ của HĐ 2) = 10 triệu', k.c.value === 10e6, k.c.value);
T('HĐ 2 hiện giá trị gồm phụ lục 7 triệu', k.g.rows.find(x => x.id === q2.id).hd_value === 7e6, k.g.rows);
const p5 = P('DA 1 HĐ PO cũ'), c1 = mk(p5, 'HD', [{ name: 'Van', unit: 'Cái', qty: 10, price: 1000000 }]), c2 = mk(p5, 'PO', [{ name: 'Van', unit: 'Cái', qty: 3, price: 1000000 }]);
F(`RT={}; upsert_('DOCS', Object.assign({}, index_().docById[${JSON.stringify(c2.id)}], { parent_id: '' }))`); k = khop('PO cũ chưa ghi HĐ', p5);
T('dự án 1 HĐ, PO cũ chưa ghi thuộc HĐ: vẫn hiểu là PO của HĐ đó (3 triệu)', k.c.value === 3e6 && k.c.basis === 'PO', k.c.value);
const p6 = P('DA trống'); k = khop('dự án trống', p6); T('dự án trống: 0, không lỗi', k.c.value === 0 && k.c.basis === 'NONE' && k.g.rows.length === 0, k.c.basis);
const p7 = P('Theo khách', { kind: 'LE' }), l1 = mk(p7, 'HD', [{ name: 'Van', unit: 'Cái', qty: 10, price: 1000000 }]); mk(p7, 'HD', [{ name: 'Ống', unit: 'Cái', qty: 5, price: 1000000 }]); mk(p7, 'PO', [{ name: 'Van', unit: 'Cái', qty: 4, price: 1000000 }], { parent_id: l1.id });
k = khop('hồ sơ theo khách', p7); T('hồ sơ theo khách như trước: 4 + 5 = 9 triệu', k.c.value === 9e6 && k.c.basis === 'MIX', k.c.value);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);

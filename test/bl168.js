// Bản 168: HĐ gom phiếu giao theo PO / PLHĐ thuộc HĐ (tab Hồ sơ giao hàng); % giao như danh sách HĐ. PO vẫn chỉ thấy phiếu của chính nó.
// Không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-21T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 168' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'DA 168', customer_id: cu.id } }).data;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-30', vat_pct: 10 }, items: [{ name: 'Tủ A', unit: 'Cái', qty: 10, price: 1000000 }, { name: 'Tiêu lệnh', unit: 'Cái', qty: 20, price: 100000 }] }).data.doc;
const hi = A('get', { table: 'docs', id: hd.id }).data.items;

console.log('— 1. HĐ không có PO: như cũ');
let r = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-08-10', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: hi[1].id, name: 'Tiêu lệnh', unit: 'Cái', qty: 20 }] });
let H = A('docHub', { id: hd.id }).data;
T('1 đợt, % theo giá trị = 2tr/12tr', H.deliv.list.length === 1 && Math.abs(H.deliv.pct - 2 / 12) < 1e-9 && H.deliv.left === 1, H.deliv);
T('đợt giao thẳng HĐ: không có nhãn "theo"', H.deliv.list[0].via.length === 0, H.deliv.list[0]);

console.log('— 2. PO thuộc HĐ, giao theo PO');
const po = A('save', { table: 'docs', rec: { type: 'PO', parent_id: hd.id, project_id: pj.id, customer_id: cu.id, doc_no: 'APEC-FP-010', sign_date: '2026-08-05', vat_pct: 10 }, items: [{ name: 'Tủ A', unit: 'Cái', qty: 10, price: 1000000, ref_item_id: hi[0].id }] }).data.doc;
const pi = A('get', { table: 'docs', id: po.id }).data.items;
r = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-08-06', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: pi[0].id, name: 'Tủ A', unit: 'Cái', qty: 4 }] });
T('lưu phiếu giao theo PO', r.ok, r);
H = A('docHub', { id: hd.id }).data;
T('HĐ thấy 2 đợt (cả phiếu theo PO), xếp theo ngày', H.deliv.list.length === 2 && H.deliv.list[0].date === '2026-08-06', H.deliv.list);
T('đợt theo PO có nhãn số PO', H.deliv.list[0].via.join() === 'APEC-FP-010', H.deliv.list[0]);
T('số dòng của đợt PO = 1, SL 4', H.deliv.list[0].n_lines === 1 && H.deliv.list[0].qty === 4, H.deliv.list[0]);
const P = A('docHub', { id: po.id }).data;
T('PO chỉ thấy phiếu của chính PO', P.deliv.list.length === 1 && P.deliv.list[0].via.length === 0, P.deliv.list);
const B = A('deliveryStats', { project_id: pj.id }).data.by_hd.find(x => x.id === hd.id);
T('khối lượng HĐ theo hạng mục (giao thẳng 20 + theo PO 4) / 30, % khớp bảng thống kê dự án', H.deliv.done === 24 && H.deliv.qty === 30 && Math.abs(H.deliv.pct - B.pct) < 1e-9 && H.deliv.left === 1, { H: [H.deliv.qty, H.deliv.done, H.deliv.pct], B: B && B.pct });

console.log('— 3. Giao đủ theo PO → HĐ 100%');
r = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-08-12', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: pi[0].id, name: 'Tủ A', unit: 'Cái', qty: 6 }] });
H = A('docHub', { id: hd.id }).data;
T('HĐ: 3 đợt, đã giao 100%, không còn dòng thiếu', H.deliv.list.length === 3 && Math.abs(H.deliv.pct - 1) < 1e-9 && H.deliv.left === 0, H.deliv);
T('phiếu Hủy không tính', (() => { const x = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-08-13', status: 'HUY' }, items: [{ doc_id: po.id, doc_item_id: pi[0].id, name: 'Tủ A', unit: 'Cái', qty: 1 }] }); return x.ok && A('docHub', { id: hd.id }).data.deliv.list.length === 3; })());
T('bảng nhập nhanh vẫn là dòng của HĐ', H.deliv.lines.length === 2 && H.deliv.lines[0].doc_item_id === hi[0].id, H.deliv.lines);
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

// Bản 126: danh sách HĐ/PO gom theo HĐ — Code.gs đánh dấu loại phụ lục (pl_kind: ADD bổ sung hàng / EDIT sửa đổi) và tổng khối lượng nhóm của HĐ
// (g_qty/g_del/g_rem: HĐ có PO thuộc nó → cộng các PO; không có PO → HĐ + phụ lục bổ sung hàng đã ký). Giá trị, KL riêng từng văn bản không đổi. Không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-14T10:00:00+07:00') }), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách gom 126' } });
const it = (name, qty, price) => ({ name, unit: 'Cái', qty, price });
// Dự án 1 (theo khách): HĐ có dòng hàng + 3 PO gọi hàng thuộc HĐ + 1 PO đứng riêng + 1 phụ lục sửa đổi (chỉ sửa dòng HĐ)
const p1 = A('save', { table: 'projects', rec: { name: 'Gia Lâm B5', customer_id: cu.id, status: 'Đang thực hiện', kind: 'LE' } });
const hd1 = A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, customer_id: cu.id, sign_date: '2026-12-10', vat_pct: 10 }, items: [it('Tủ chữa cháy khung', 484, 1000000)] }).doc;
const hi1 = A('get', { table: 'docs', id: hd1.id }).items[0];
const po = (no, q, d, par) => A('save', { table: 'docs', rec: { type: 'PO', project_id: p1.id, customer_id: cu.id, parent_id: par || '', doc_no: no, sign_date: d, vat_pct: 10 }, items: [it('Tủ chữa cháy ' + no, q, 1000000)] }).doc;
const a = po('CC_03', 132, '2026-12-13', hd1.id), b = po('CC_06', 107, '2026-12-13', hd1.id), c = po('CC_02', 6, '2026-05-14', hd1.id), lone = po('CC_07', 60, '2026-12-11');
const pl1 = A('save', { table: 'docs', rec: { type: 'PLHD', project_id: p1.id, customer_id: cu.id, parent_id: hd1.id, sign_date: '2026-12-12', vat_pct: 10, status: 'DA_KY' }, items: [Object.assign(it('Tủ chữa cháy khung', 484, 950000), { ref_item_id: hi1.id })] }).doc;
const ia = A('get', { table: 'docs', id: a.id }).items[0], ic = A('get', { table: 'docs', id: c.id }).items[0];
A('save', { table: 'deliveries', force: true, rec: { project_id: p1.id, date: '2026-12-13', status: 'DA_GIAO' }, items: [{ doc_id: a.id, doc_item_id: ia.id, name: ia.name, unit: 'Cái', qty: 132 }, { doc_id: c.id, doc_item_id: ic.id, name: ic.name, unit: 'Cái', qty: 6 }] });
// Dự án 2: HĐ có dòng hàng, không PO + phụ lục bổ sung hàng (đã ký) + phụ lục bổ sung NHÁP + phụ lục chỉ sửa dòng HĐ
const p2 = A('save', { table: 'projects', rec: { name: 'Nhà xưởng Quang Minh', customer_id: cu.id, status: 'Đang thực hiện' } });
const hd2 = A('save', { table: 'docs', rec: { type: 'HD', project_id: p2.id, customer_id: cu.id, sign_date: '2026-11-02', vat_pct: 10 }, items: [it('Bình ABC 8kg', 100, 300000), it('Tủ 600x400', 20, 900000)] }).doc;
const [h1] = A('get', { table: 'docs', id: hd2.id }).items;
const add = A('save', { table: 'docs', rec: { type: 'PLHD', project_id: p2.id, customer_id: cu.id, parent_id: hd2.id, sign_date: '2026-11-20', vat_pct: 10, status: 'DA_KY' }, items: [it('Đầu báo khói', 30, 150000)] }).doc;
const addDraft = A('save', { table: 'docs', rec: { type: 'PLHD', project_id: p2.id, customer_id: cu.id, parent_id: hd2.id, sign_date: '2026-11-25', vat_pct: 10, status: 'NHAP' }, items: [it('Chuông', 5, 100000)] }).doc;
const edit = A('save', { table: 'docs', rec: { type: 'PLHD', project_id: p2.id, customer_id: cu.id, parent_id: hd2.id, sign_date: '2026-11-22', vat_pct: 10, status: 'DA_KY' }, items: [Object.assign(it('Bình ABC 8kg', 90, 300000), { ref_item_id: h1.id })] }).doc;
A('save', { table: 'deliveries', force: true, rec: { project_id: p2.id, date: '2026-11-28', status: 'DA_GIAO' }, items: [{ doc_id: hd2.id, doc_item_id: h1.id, name: h1.name, unit: 'Cái', qty: 40 }] });

const rows = A('list', { table: 'docs' }), R = id => rows.filter(r => r.id === id)[0];
T('phụ lục đổi giá dòng HĐ = Sửa đổi', R(pl1.id).pl_kind === 'EDIT', R(pl1.id).pl_kind);
T('phụ lục chỉ sửa dòng HĐ = Sửa đổi', R(edit.id).pl_kind === 'EDIT', R(edit.id).pl_kind);
T('phụ lục có dòng mới = Bổ sung hàng (cả bản nháp)', R(add.id).pl_kind === 'ADD' && R(addDraft.id).pl_kind === 'ADD');
const g1 = R(hd1.id);
T('HĐ 1: đếm 3 PO, 1 PL', g1.n_po === 3 && g1.n_pl === 1, [g1.n_po, g1.n_pl]);
T('HĐ 1: KL nhóm = cộng PO (245), PO đứng riêng không tính', g1.g_qty === 245 && g1.g_src === 'PO', [g1.g_qty, g1.g_src]);
T('HĐ 1: Đã giao 138, Còn lại 107', g1.g_del === 138 && g1.g_rem === 107, [g1.g_del, g1.g_rem]);
T('HĐ 1: KL riêng của HĐ giữ nguyên (484)', g1.qty === 484, g1.qty);
T('PO đứng riêng không có tổng nhóm', R(lone.id).g_qty === undefined && !R(lone.id).parent_id);
const g2 = R(hd2.id);
T('HĐ 2 (không PO): KL nhóm = HĐ hiện hành 110 + phụ lục bổ sung đã ký 30', g2.g_qty === 140 && g2.g_src === 'PL', [g2.qty, g2.g_qty]);
T('HĐ 2: phụ lục nháp không cộng; Đã giao 40, Còn lại 100', g2.g_del === 40 && g2.g_rem === 100, [g2.g_del, g2.g_rem]);
T('HĐ 2: giá trị hiện hành không đổi', g2.current_value === 90 * 300000 + 20 * 900000, g2.current_value);
// HĐ không có văn bản con: không có tổng nhóm
const p3 = A('save', { table: 'projects', rec: { name: 'Lẻ', customer_id: cu.id } });
const hd3 = A('save', { table: 'docs', rec: { type: 'HD', project_id: p3.id, customer_id: cu.id, sign_date: '2026-12-01', vat_pct: 8 }, items: [it('Tủ', 0, 0)] }).doc;
const g3 = A('list', { table: 'docs' }).filter(r => r.id === hd3.id)[0];
T('HĐ không văn bản con: n_po 0, không g_qty, KL 0 vẫn đúng', g3.n_po === 0 && g3.n_pl === 0 && g3.g_qty === undefined && g3.qty === 0, g3);
// trang dự án (projectBundle) cũng có loại phụ lục + số con
const bd = A('projectBundle', { id: p2.id }), bh = bd.docs.filter(d => d.id === hd2.id)[0], ba = bd.docs.filter(d => d.id === add.id)[0];
T('trang dự án: có pl_kind + n_pl', ba.pl_kind === 'ADD' && bh.n_pl === 3, [ba.pl_kind, bh.n_pl]);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);

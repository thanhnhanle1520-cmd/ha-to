// Bản 98: dòng đã ký nhưng KHÔNG GIAO (DOC_ITEMS.skip_qty/skip_reason — ĐỔI CẤU TRÚC, cột mới, dữ liệu cũ trống = giao bình thường) + báo cáo giao hàng theo văn bản.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-10T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Công ty KG 98' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Dự án KG 98', customer_id: cu.id, status: 'Đang thực hiện' } }).data;
const items = [{ name: 'Tủ chữa cháy', unit: 'Bộ', qty: 10, price: 1000000, cost: 600000, brand: 'Ha To', origin: 'Việt Nam' }, { name: 'Bình bột 4kg', unit: 'Bình', qty: 5, price: 200000, cost: 150000 }, { name: 'Lăng phun', unit: 'Cái', qty: 4, price: 500000, cost: 300000 }];
const hdR = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01' }, items });
const hd = hdR.data.doc; let its = A('get', { table: 'docs', id: hd.id }).data.items; const [i1, i2, i3] = its;
const C = () => { F('RT={}'); return F(`calcProject_(${JSON.stringify(pj.id)})`); };

console.log('— 1. Dữ liệu cũ (chưa đánh dấu): như trước');
let c = C();
T('giá trị thực hiện = giá trị ký (13.000.000), lãi dự kiến = ký − giá vốn', c.value === 13000000 && c.value_exec === 13000000 && c.profit === 13000000 - 7950000, { v: c.value, ve: c.value_exec, p: c.profit });
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: i1.id, name: i1.name, unit: 'Bộ', qty: 4 }] }).data.delivery;

console.log('— 2. Đánh dấu không giao');
let r = A('docItemSkip', { id: i2.id, skip_qty: 5, skip_reason: 'Khách không mua' });
T('dòng 2 không giao cả 5 bình, lý do Khách không mua', r.ok && r.data.skip_qty === 5 && r.data.skip_reason === 'Khách không mua', r);
T('chạy lại cùng số → kết quả như cũ', A('docItemSkip', { id: i2.id, skip_qty: 5, skip_reason: 'Khách không mua' }).data.skip_qty === 5);
c = C();
const l2 = c.lines.find(l => l.id === i2.id), l1 = c.lines.find(l => l.id === i1.id);
T('còn lại dòng 2 = 0 (không còn dư), dòng 1 = 6', l2.remaining === 0 && l1.remaining === 6, { l1: l1.remaining, l2: l2.remaining });
T('giá trị ký giữ 13.000.000; giá trị thực hiện 12.000.000', c.value === 13000000 && c.value_exec === 12000000 && c.skip_value === 1000000);
T('lãi dự kiến tính trên SL thực hiện: 12.000.000 − 7.200.000', c.profit === 4800000, c.profit);
T('% giao theo giá trị thực hiện: 4.000.000 / 12.000.000', Math.abs(c.delivered_pct - 4 / 12) < 1e-9, c.delivered_pct);

console.log('— 3. Giới hạn + lỗi tiếng Việt');
T('không giao > SL − đã giao → báo lỗi', /Không giao tối đa 6/.test(A('docItemSkip', { id: i1.id, skip_qty: 7, skip_reason: 'Đổi thiết kế' }).error || ''));
T('thiếu lý do → báo lỗi', /Chọn lý do/.test(A('docItemSkip', { id: i3.id, skip_qty: 1 }).error || ''));
T('số âm → báo lỗi', /không được âm/.test(A('docItemSkip', { id: i3.id, skip_qty: -1, skip_reason: 'Khác' }).error || ''));
r = A('docItemSkip', { id: i3.id, skip_qty: 1, skip_reason: 'Khác', note: 'Chủ đầu tư bỏ 1 họng' });
T('lý do Khác ghi kèm diễn giải', r.data.skip_reason === 'Khác: Chủ đầu tư bỏ 1 họng', r);

console.log('— 4. Lưu lại HĐ giữ đánh dấu; giảm SL thì kẹp');
let g = A('get', { table: 'docs', id: hd.id }).data;
const it2 = g.items.map(x => Object.assign({}, x, x.id === i3.id ? { qty: 3 } : {}, { skip_qty: 0, skip_reason: '' }));
r = A('save', { table: 'docs', rec: g.doc, items: it2 });
its = A('get', { table: 'docs', id: hd.id }).data.items;
T('lưu HĐ (máy khách gửi skip trống) vẫn giữ không giao dòng 2 = 5', r.ok && num(its.find(x => x.id === i2.id).skip_qty) === 5, r.error || its.map(x => x.skip_qty));
function num(v) { return Number(v) || 0; }
T('dòng 3 giữ 1 không giao sau khi giảm SL 4 → 3', num(its.find(x => x.id === i3.id).skip_qty) === 1);

console.log('— 5. Tab Giao hàng (docHub) + cảnh báo khi giao phần không giao');
let H = A('docHub', { id: hd.id }).data;
const q2 = H.deliv.lines.find(x => x.doc_item_id === i2.id);
T('nhập nhanh đợt giao: dòng 2 còn lại 0, có số không giao 5', q2.remaining === 0 && q2.skip === 5, q2);
T('còn 2 dòng chưa giao xong (dòng 1, dòng 3)', H.deliv.left === 2, H.deliv.left);
r = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-09', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: i2.id, name: i2.name, unit: 'Bình', qty: 1 }] });
T('giao dòng đã đánh dấu không giao → cảnh báo, nói rõ', r.data && r.data.needConfirm && /đã đánh dấu không giao 5/.test(r.data.warnings.join(' ')), r);

console.log('— 6. Báo cáo giao hàng của HĐ');
const dl2 = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-12', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: i1.id, name: i1.name, unit: 'Bộ', qty: 3 }] }).data.delivery;
let R = A('docDelivReport', { id: hd.id }).data;
T('2 cột đợt (đã giao + nháp), theo ngày', R.cols.length === 2 && R.cols[0].id === dl.id && R.cols[1].status === 'NHAP', R.cols);
const r1 = R.rows[0];
T('dòng 1: STT 1, thương hiệu/xuất xứ, SL HĐ 10, đợt 1 = 4, đợt nháp 3, tổng đã giao 4 (không tính nháp), còn lại 6', r1.stt === 1 && r1.brand === 'Ha To' && r1.origin === 'Việt Nam' && r1.qty_hd === 10 && r1.per[dl.id] === 4 && r1.per[dl2.id] === 3 && r1.delivered === 4 && r1.remaining === 6, r1);
T('dòng 2: không giao 5, lý do, còn lại 0', R.rows[1].skip === 5 && R.rows[1].skip_reason === 'Khách không mua' && R.rows[1].remaining === 0, R.rows[1]);
T('chưa có PO → không có cột SL PO', R.has_po === false && R.n_skip === 2, { has: R.has_po, n: R.n_skip });

console.log('— 7. HĐ có PO: cột SL PO');
const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, vat_pct: 10, sign_date: '2026-12-03', doc_no: 'PO-98' }, items: [{ name: 'Tủ chữa cháy', unit: 'Bộ', qty: 8, price: 1000000, ref_item_id: i1.id }] });
T('lưu PO nối dòng 1', po.ok, po.error);
R = A('docDelivReport', { id: hd.id }).data;
T('báo cáo HĐ: SL PO dòng 1 = 8, SL HĐ 10', R.has_po && R.rows[0].qty_po === 8 && R.rows[0].qty_hd === 10, R.rows[0]);
const RP = A('docDelivReport', { id: po.data.doc.id }).data;
T('báo cáo PO: SL HĐ 10 (theo dòng HĐ nối), SL PO 8', RP.rows[0].qty_hd === 10 && RP.rows[0].qty_po === 8, RP.rows[0]);

console.log('— 8. Bỏ đánh dấu');
A('docItemSkip', { id: i2.id, skip_qty: 0 });
c = C();
T('SL 0 = bỏ đánh dấu: dòng 2 còn lại 5, lý do trống', c.lines.find(l => l.id === i2.id && l.doc_id === hd.id).remaining === 5 && !A('get', { table: 'docs', id: hd.id }).data.items.find(x => x.id === i2.id).skip_reason);
console.log(ok + ' đạt, ' + bad + ' lỗi');

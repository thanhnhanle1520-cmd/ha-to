// Bản 100: phiếu giao "Đã giao" mà đơn mua chưa ghi hàng về (NCC giao thẳng) → deliveryRecvGap liệt kê phần thiếu theo đơn mua; ghi 1 đợt hàng về thì số khớp lại.
// Tái hiện ảnh anh: nguồn hàng "0/320 hàng chưa về đủ" là do đơn mua chưa ghi đợt hàng về (không phải lỗi tính). Không đổi cấu trúc dữ liệu.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-10T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Công ty GT 100' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Dự án GT 100', customer_id: cu.id, status: 'Đang thực hiện' } }).data;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01' }, items: [{ name: 'Bình bột 8kg', unit: 'Bình', qty: 320, price: 300000 }, { name: 'Kệ bình', unit: 'Cái', qty: 50, price: 100000 }] }).data.doc;
const its = A('get', { table: 'docs', id: hd.id }).data.items, [b8, ke] = its;
const ncc = A('supplierSave', { rec: { name: 'NCC GT 100' } }).data;
const pu1 = A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-02', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: b8.id, name: b8.name, unit: 'Bình', qty: 200, price: 200000 }] }).data.purchase;
const pu2 = A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-03', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: b8.id, name: b8.name, unit: 'Bình', qty: 120, price: 200000 }] }).data.purchase;
const pi1 = A('purchaseGet', { id: pu1.id }).data.items[0], pi2 = A('purchaseGet', { id: pu2.id }).data.items[0];
A('receiptSave', { rec: { purchase_id: pu1.id, date: '2026-12-04' }, items: [{ purchase_item_id: pi1.id, qty: 50 }] });
const C = () => { F('RT={}'); return F(`calcProject_(${JSON.stringify(pj.id)})`); };

console.log('— 1. Phiếu nháp: không hỏi');
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-08', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: b8.id, name: b8.name, unit: 'Bình', qty: 320 }, { doc_id: hd.id, doc_item_id: ke.id, name: ke.name, unit: 'Cái', qty: 50 }] }).data.delivery;
T('phiếu nháp → không có phần thiếu', A('deliveryRecvGap', { id: dl.id }).data.groups.length === 0);

console.log('— 2. Đã giao 320, mới về 50 (tái hiện "0/320")');
const g0 = A('get', { table: 'deliveries', id: dl.id }).data;
A('save', { table: 'deliveries', force: true, rec: Object.assign({}, g0.delivery, { status: 'DA_GIAO' }), items: g0.items });
let sup = A('deliveryBasis', { items: [{ doc_id: hd.id, doc_item_id: b8.id }] }).data;
T('nguồn hàng: đã về 50 / đặt 320 → đúng số đang ghi (chỉ đơn mua 1 có đợt về)', JSON.stringify(sup).includes('"received":50') && JSON.stringify(sup).includes('"ordered":320'), sup);
let G = A('deliveryRecvGap', { id: dl.id }).data;
T('thiếu 270: DM1 còn 150, DM2 120 (theo ngày đặt); kệ không có đơn mua → bỏ qua', G.groups.length === 2 && G.groups[0].purchase_id === pu1.id && G.groups[0].items[0].qty === 150 && G.groups[1].items[0].qty === 120, G);
let c = C();
T('dự án: hàng về chưa đủ (không phải 100%)', c.buy.received_pct < 1, c.buy);

console.log('— 3. Ghi hàng về giao thẳng → khớp');
G.groups.forEach(g => A('receiptSave', { rec: { purchase_id: g.purchase_id, date: G.delivery.date, note: 'Giao thẳng theo ' + G.delivery.code }, items: g.items.map(x => ({ purchase_item_id: x.purchase_item_id, qty: x.qty })) }));
T('chạy lại → không còn phần thiếu (không ghi trùng)', A('deliveryRecvGap', { id: dl.id }).data.groups.length === 0);
sup = A('deliveryBasis', { items: [{ doc_id: hd.id, doc_item_id: b8.id }] }).data;
T('nguồn hàng: đã về 320 / 320', JSON.stringify(sup).includes('"received":320'), sup);
c = C();
const lb = c.lines.find(l => l.id === b8.id);
T('dòng bình: về 320 = giao 320', lb.received === 320 && lb.delivered === 320, { r: lb.received, d: lb.delivered });

console.log('— 4. Giao ít hơn đặt: chỉ ghi phần đã giao');
const hd2 = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, vat_pct: 10, sign_date: '2026-12-05', doc_no: 'PO-100' }, items: [{ name: 'Kệ bình', unit: 'Cái', qty: 50, price: 100000, ref_item_id: ke.id }] }).data.doc;
const kp = A('get', { table: 'docs', id: hd2.id }).data.items[0];
const pu3 = A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-06', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd2.id, doc_item_id: kp.id, name: kp.name, unit: 'Cái', qty: 50, price: 60000 }] }).data.purchase;
const dl2 = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-09', status: 'DA_GIAO' }, items: [{ doc_id: hd2.id, doc_item_id: kp.id, name: kp.name, unit: 'Cái', qty: 20 }] }).data.delivery;
G = A('deliveryRecvGap', { id: dl2.id }).data;
T('giao 20 / đặt 50 → ghi về 20', G.groups.length === 1 && G.groups[0].purchase_id === pu3.id && G.groups[0].items[0].qty === 20, G);
console.log(ok + ' đạt, ' + bad + ' lỗi');

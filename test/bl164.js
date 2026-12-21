// Bản 164: BBGH thân tủ / cánh tủ riêng từ cùng 1 HĐ. Phiếu "Cả tủ" trừ cả phần thân lẫn phần cánh; cánh không phải chờ thân giao đủ.
// Không đổi cấu trúc dữ liệu (dùng DELIVERY_ITEMS.part có từ bản 131).
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-21T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 164' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'DA 164', customer_id: cu.id } }).data;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', vat_pct: 10 }, items: [
  { name: 'Tủ chữa cháy âm tường', unit: 'Cái', qty: 10, price: 1000000 }, { name: 'Bình bột MFZL4', unit: 'Bình', qty: 20, price: 100000 }] }).data.doc;
const its = A('get', { table: 'docs', id: hd.id }).data.items, tu = its[0], bb = its[1];
const G = (items, force) => A('save', { table: 'deliveries', force: !!force, rec: { project_id: pj.id, date: '2026-12-10', status: 'DA_GIAO' }, items: items });
const it = (q, part, name) => ({ doc_id: hd.id, doc_item_id: tu.id, name: name || tu.name, unit: 'Cái', qty: q, part: part || '' });
const DV = () => A('deliverable', { project_id: pj.id }).data.find(x => x.doc_item_id === tu.id);

console.log('— 1. Phiếu cả tủ (không chọn phần) như cũ');
let r = G([it(3)]); T('lưu cả tủ 3', r.ok && r.data.delivery && !r.data.needConfirm, r);
let d = DV(); T('còn lại 7, cánh còn 7 (cả tủ trừ cả cánh)', d.remaining === 7 && d.canh_left === 7 && d.canh === 3, d);
const b0 = A('deliverable', { project_id: pj.id }).data.find(x => x.doc_item_id === bb.id);
T('bình (không phải tủ): cánh còn = còn lại, không ảnh hưởng', b0.remaining === 20 && b0.canh_left === 20, b0);

console.log('— 2. BBGH thân 4 (thân chưa đủ) rồi BBGH cánh 5 ngay');
r = G([it(4, 'THAN')]); T('lưu thân 4 không cảnh báo', r.ok && !r.data.needConfirm, r.data);
d = DV(); T('thân: đã giao 7, còn 3; cánh còn 7', d.delivered === 7 && d.remaining === 3 && d.canh_left === 7 && d.than === 4, d);
r = G([it(5, 'CANH', 'Cánh tủ chữa cháy âm tường')]); T('lưu cánh 5 khi thân CHƯA giao đủ — không cảnh báo', r.ok && !r.data.needConfirm, r.data);
const dCanh = r.data.delivery;
d = DV(); T('sau cánh 5: thân còn 3 (không đổi), cánh đã giao 8, cánh còn 2', d.remaining === 3 && d.canh === 8 && d.canh_left === 2, d);

console.log('— 3. Cảnh báo giao quá phần còn lại');
r = G([it(3, 'CANH', 'Cánh tủ chữa cháy âm tường')]); T('cánh 3 > cánh còn 2 → hỏi xác nhận', r.ok && r.data.needConfirm && /cánh còn lại 2/.test(r.data.warnings.join(' ')), r.data);
r = G([it(3)]); T('cả tủ 3 ở dòng đã tách: thân đủ 3 nhưng cánh chỉ còn 2 → hỏi xác nhận', r.ok && r.data.needConfirm && /cánh còn lại 2/.test(r.data.warnings.join(' ')), r.data);
r = G([it(3, 'THAN')]); T('thân 3 đúng bằng còn lại → không hỏi', r.ok && !r.data.needConfirm, r.data);
r = G([{ doc_id: hd.id, doc_item_id: bb.id, name: bb.name, unit: 'Bình', qty: 20 }]); T('bình 20 (không tách) → không có cảnh báo cánh', r.ok && !r.data.needConfirm, r.data);

console.log('— 4. Thống kê, tiền, in');
const st = A('deliveryStats', { project_id: pj.id }).data.docs[0].rows[0];
T('thống kê: đã giao 10, cánh đã giao 8 (gồm cả tủ 3), còn nợ cánh 2', st.delivered === 10 && st.canh === 8 && st.canh_left === 2 && st.split === 1, st);
const lst = A('list', { table: 'deliveries', project_id: pj.id }).data.find(x => x.id === dCanh.id);
T('phiếu cánh: SL tính 0, giá trị 0 (không tính tiền)', lst.qty === 0 && lst.value === 0, lst);
const ex = A('export', { kind: 'bbgh', id: dCanh.id, format: 'html' });
T('BBGH cánh in "Cánh tủ chữa cháy âm tường"', ex.ok && /Cánh tủ chữa cháy âm tường/.test(ex.data.html));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

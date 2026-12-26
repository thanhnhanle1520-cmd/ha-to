// Bản 185: giao theo HĐ và theo PO của HĐ tính chung 1 khối lượng (chặn giao trùng); báo cáo giao hàng có dòng Cánh. Không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-25T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 185' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'DA 185', customer_id: cu.id } }).data;
const mk = (type, items, x) => { const r = A('save', { table: 'docs', rec: Object.assign({ type, project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', vat_pct: 10 }, x), items }); if (!r.ok) throw new Error(r.error); return { doc: r.data.doc, items: A('get', { table: 'docs', id: r.data.doc.id }).data.items }; };
const G = (items, x, o) => A('save', Object.assign({ table: 'deliveries', rec: Object.assign({ project_id: pj.id, date: '2026-12-10', status: 'DA_GIAO' }, x), items }, o));
const L = (d, i, q, part) => ({ doc_id: d.doc.id, doc_item_id: d.items[i].id, name: d.items[i].name, unit: 'Cái', qty: q, part: part || '' });
const D = (d, i, ex) => A('deliverable', { project_id: pj.id, exclude_delivery_id: ex }).data.find(x => x.doc_item_id === d.items[i].id);
const asked = r => r.ok && r.data.needConfirm;

const hd = mk('HD', [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 1000000 }, { name: 'Bình bột', unit: 'Bình', qty: 50, price: 100000 }, { name: 'Vòi chữa cháy', unit: 'Cuộn', qty: 30, price: 200000 }], { doc_no: 'HĐ-185' });
let H0 = D(hd, 0); T('HĐ chưa có PO: còn lại = SL HĐ như cũ', H0.remaining === 100 && H0.po_cover === 0, H0);
const pa = mk('PO', [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 60, price: 1000000 }, { name: 'Bình bột', unit: 'Bình', qty: 20, price: 100000 }], { parent_id: hd.doc.id, doc_no: 'PO-A' });
const pb = mk('PO', [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 40, price: 1000000 }], { parent_id: hd.doc.id, doc_no: 'PO-B' });

console.log('— 1. Danh sách hàng còn giao');
T('tủ: HĐ đã ra PO hết → dòng HĐ còn 0; PO-A còn 60, PO-B còn 40', D(hd, 0).remaining === 0 && D(hd, 0).po_cover === 100 && D(pa, 0).remaining === 60 && D(pb, 0).remaining === 40, [D(hd, 0), D(pa, 0)]);
T('bình: HĐ 50, PO 20 → dòng HĐ còn 30 (phần chưa ra PO)', D(hd, 1).remaining === 30 && D(pa, 1).remaining === 20, D(hd, 1));
T('vòi: không có PO → HĐ còn đủ 30', D(hd, 2).remaining === 30 && D(hd, 2).po_cover === 0, D(hd, 2));
const hub = A('docHub', { id: hd.doc.id }).data.deliv.lines;
T('nhập nhanh trong HĐ: tủ 0, bình 30, vòi 30', hub[0].remaining === 0 && hub[1].remaining === 30 && hub[2].remaining === 30, hub);

console.log('— 2. Giao đủ theo PO rồi giao thêm theo HĐ → hỏi');
T('giao PO-A 60 + PO-B 40 không hỏi', !asked(G([L(pa, 0, 60)])) && !asked(G([L(pb, 0, 40)])));
let r = G([L(hd, 0, 100)]);
T('giao 100 theo HĐ → hỏi, bắt ghi lý do, nêu rõ số', asked(r) && r.data.need_reason === true && /có 100, đã giao 100 \(theo HĐ 0, theo PO 100\)\. Giao thêm 100 sẽ vượt 100/.test(r.data.warnings.join(' ')), r.data);
T('chỉ báo 1 lần cho 1 hạng mục', asked(r) && r.data.warnings.length === 1, r.data.warnings);
T('chưa lưu phiếu nào', A('list', { table: 'deliveries', project_id: pj.id }).data.length === 2);

console.log('— 3. Phần chưa ra PO giao theo HĐ thì không hỏi');
r = G([L(hd, 1, 30)]); T('bình 30 theo HĐ (HĐ 50, PO 20) → lưu luôn', r.ok && !asked(r), r.data);
T('sau đó PO-A bình vẫn còn 20, HĐ còn 0', D(pa, 1).remaining === 20 && D(hd, 1).remaining === 0, [D(pa, 1), D(hd, 1)]);
r = G([L(pa, 1, 21)]); T('PO-A giao 21 > 20 → hỏi', asked(r), r.data);
r = G([L(pa, 1, 20)]); T('PO-A giao 20 đúng đủ → lưu', r.ok && !asked(r), r.data);

console.log('— 4. HĐ đã giao thẳng trước, PO làm sau');
const pc = mk('PO', [{ name: 'Vòi chữa cháy', unit: 'Cuộn', qty: 30, price: 200000 }], { parent_id: hd.doc.id, doc_no: 'PO-C' });
r = G([L(hd, 2, 10)]); T('HĐ giao thẳng 10 vòi (đã ra PO 30, tổng chưa vượt) → không hỏi vượt', r.ok && !asked(r), r.data);
T('PO-C còn 20 (trừ 10 đã giao thẳng theo HĐ)', D(pc, 0).remaining === 20, D(pc, 0));
r = G([L(pc, 0, 30)]); T('PO-C giao 30 → vượt 10, hỏi có lý do', asked(r) && r.data.need_reason && /sẽ vượt 10/.test(r.data.warnings.join(' ')), r.data);
r = G([L(pc, 0, 30)], {}, { force: true, over_reason: 'Khách nhận thêm, chờ phụ lục' }); T('vẫn lưu kèm lý do', r.ok && !!r.data.delivery, r);
const au = JSON.stringify(require('vm').runInContext("RT={};readTable_('AUDIT')", E.ctx));
T('lý do vào nhật ký', /Giao vượt HĐ/.test(au) && /Khách nhận thêm, chờ phụ lục/.test(au));
const g3 = r.data.delivery; r = A('save', { table: 'deliveries', rec: g3, items: A('get', { table: 'deliveries', id: g3.id }).data.items.map(x => Object.assign({}, x, { qty: 20 })) });
T('sửa phiếu về 20 → hết vượt, không tính trùng chính nó', r.ok && !asked(r), r.data);

console.log('— 5. PO nhiều hơn HĐ, chỉ giao theo PO: như cũ (đã cảnh báo lúc lưu PO)');
const pj2 = A('save', { table: 'projects', rec: { name: 'DA 185b', customer_id: cu.id } }).data; const p0 = pj.id; pj.id = pj2.id;
const h2 = mk('HD', [{ name: 'Tủ X', unit: 'Cái', qty: 10, price: 1 }]), q2 = mk('PO', [{ name: 'Tủ X', unit: 'Cái', qty: 12, price: 1 }], { parent_id: h2.doc.id });
T('PO 12 trên HĐ 10: giao 12 theo PO không hỏi', !asked(G([L(q2, 0, 12)])));
pj.id = p0;

console.log('— 6. Báo cáo: dòng Cánh');
const pj3 = A('save', { table: 'projects', rec: { name: 'DA 185c', customer_id: cu.id } }).data; pj.id = pj3.id;
const h3 = mk('HD', [{ name: 'Tủ trong nhà', unit: 'Cái', qty: 377, price: 1000 }, { name: 'Tủ ngoài nhà', unit: 'Cái', qty: 5, price: 1000 }]);
const p3 = mk('PO', [{ name: 'Tủ trong nhà', unit: 'Cái', qty: 173, price: 1000 }], { parent_id: h3.doc.id });
const g1 = G([L(p3, 0, 80)]).data.delivery, g2 = G([L(p3, 0, 93, 'THAN')], { date: '2026-12-12' }).data.delivery, gc = G([L(p3, 0, 50, 'CANH')], { date: '2026-12-15' }).data.delivery;
let R = A('docDelivReport', { id: h3.doc.id }).data, x = R.rows[0];
T('phiếu chỉ giao cánh có cột riêng (3 cột)', R.cols.length === 3 && R.cols.some(c => c.id === gc.id), R.cols);
T('Thân: 80 + 93 = 173, còn 204', x.delivered === 173 && x.remaining === 204 && !x.per[gc.id], x);
T('Cánh: 80 (cả tủ) + 0 + 50 = 130, còn 247, nợ 43 so với thân', x.c && x.c.per[g1.id] === 80 && !x.c.per[g2.id] && x.c.per[gc.id] === 50 && x.c.delivered === 130 && x.c.remaining === 247 && x.c.owe === 43, x.c);
T('tủ không giao tách: không có dòng Cánh', R.rows[1].c === null, R.rows[1]);
T('% giao theo thân: 173/173 của tổng PO (bản 192: HĐ có PO chia cho PO), không cộng cánh', Math.abs(R.pct - 1) < 1e-9 && R.po.no_po === 209000 && R.canh_owe === 43, R.pct);
R = A('docDelivReport', { id: p3.doc.id }).data;
T('báo cáo của PO: thân 173/173 còn 0, cánh còn 43', R.rows[0].remaining === 0 && R.rows[0].c.remaining === 43 && R.cols.length === 3, R.rows[0]);
const nh = G([L(p3, 0, 43, 'CANH')], { date: '2026-12-20', status: 'NHAP' }).data.delivery; R = A('docDelivReport', { id: p3.doc.id }).data;
T('phiếu nháp cánh: hiện cột dự kiến, chưa trừ', R.cols.length === 4 && R.rows[0].c.per[nh.id] === 43 && R.rows[0].c.remaining === 43, R.rows[0].c);
r = G([L(p3, 0, 60, 'CANH')], { date: '2026-12-21' }); T('giao cánh 60 > còn 43 → hỏi', asked(r), r.data);
T('dòng HĐ còn phần chưa ra PO 204, cánh cũng 204', D(h3, 0).remaining === 204 && D(h3, 0).canh_left === 204, D(h3, 0));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

// Bản 170: thu dư ở 1 đợt giao → bù đợt giao còn thiếu, rồi sang Quyết toán, còn nữa = "thu thừa"; hạn QT không sớm hơn hạn khoản đợt giao cuối.
// Chỉ đổi cách chia để hiển thị (docHub money), không sửa phiếu thu, không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-21T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 170' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'DA 170', customer_id: cu.id } }).data;
const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 15, base: 'sign', on: 'excl' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 90, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-30', vat_pct: 10, terms }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 1000000, vat_line: 10 }] }).data.doc;
const it = A('get', { table: 'docs', id: hd.id }).data.items[0];
const G = (q, date) => A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date, status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: 'Tủ', unit: 'Cái', qty: q }] }).data.delivery;
const g1 = G(4, '2026-08-06'), g2 = G(6, '2026-08-10');
A('save', { table: 'advances', pay_ok: 1, rec: { project_id: pj.id, doc_id: hd.id, term_index: 1, date: '2026-06-30', amount: 2000000 } });
const M0 = () => A('docHub', { id: hd.id }).data.money;
let m = M0(), dot = m.terms[1], qt = m.terms[2];
console.log('— 1. Chưa thu đợt giao: như cũ');
T('tạm ứng 20% chưa VAT = 2.000.000, đã thu đủ', m.terms[0].due === 2000000 && m.terms[0].left === 0, m.terms[0]);
T('2 khoản đợt giao, hạn = ngày giao + 90 (04/11, 08/11)', dot.lots.length === 2 && dot.lots[0].due_date === '2026-11-04' && dot.lots[1].due_date === '2026-11-08', dot.lots.map(l => [l.due, l.due_date]));
const d1 = dot.lots[0].due, d2 = dot.lots[1].due, dq = qt.due;
T('Quyết toán = 11 tr − TƯ − 2 đợt', dq === 11000000 - 2000000 - d1 - d2, [dq, d1, d2]);
T('hạn QT theo điều khoản 10/08 + 45 = 24/09 sớm hơn hạn đợt cuối → lấy 08/11, giữ ngày gốc', qt.due_date === '2026-11-08' && qt.due_date0 === '2026-09-24', [qt.due_date, qt.due_date0]);

console.log('— 2. Ghi 2 phiếu 9,9 tr (90% cả HĐ) gắn từng đợt giao (như HĐ2606-003)');
const P = (did, amt) => A('save', { table: 'payments', pay_ok: 1, rec: { project_id: pj.id, doc_id: hd.id, term_index: 2, delivery_id: did, date: '2026-12-21', amount: amt } });
T('ghi được', P(g1.id, 9900000).ok && P(g2.id, 9900000).ok);
m = M0(); dot = m.terms[1]; qt = m.terms[2];
T('mỗi đợt giao: đã thu = đúng phải thu, còn 0 (không hiện 9,9 tr)', dot.lots.every(l => l.got === l.due && l.left === 0), dot.lots.map(l => [l.due, l.got]));
T('đợt 1 ghi dư → ghi rõ số dư chuyển đi', dot.lots[0].over === 9900000 - d1 && dot.lots[1].over === 9900000 - d2, dot.lots.map(l => l.over));
T('Quyết toán nhận phần dư, đã thu đủ', qt.got === dq && qt.left === 0 && qt.from_dot === dq, qt);
const extra = 19800000 - d1 - d2 - dq;
T('còn lại = thu thừa ở khối đợt giao + tổng văn bản', dot.over === extra && m.over === extra + 0 && m.left === 11000000 - 21800000, [dot.over, extra, m.over, m.left]);
T('tổng đã thu giữ nguyên số phiếu (21,8 tr)', m.got === 21800000, m.got);

console.log('— 3. Thu dư 1 đợt, đợt kia chưa thu → bù đợt kia trước');
const pj2 = A('save', { table: 'projects', rec: { name: 'DA 170b', customer_id: cu.id } }).data;
const hd2 = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj2.id, customer_id: cu.id, sign_date: '2026-06-30', vat_pct: 10, terms }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 1000000, vat_line: 10 }] }).data.doc;
const it2 = A('get', { table: 'docs', id: hd2.id }).data.items[0];
const h1 = A('save', { table: 'deliveries', force: true, rec: { project_id: pj2.id, date: '2026-08-06', status: 'DA_GIAO' }, items: [{ doc_id: hd2.id, doc_item_id: it2.id, name: 'Tủ', unit: 'Cái', qty: 4 }] }).data.delivery;
A('save', { table: 'deliveries', force: true, rec: { project_id: pj2.id, date: '2026-08-10', status: 'DA_GIAO' }, items: [{ doc_id: hd2.id, doc_item_id: it2.id, name: 'Tủ', unit: 'Cái', qty: 6 }] });
let m2 = A('docHub', { id: hd2.id }).data.money; const e1 = m2.terms[1].lots[0].due, e2 = m2.terms[1].lots[1].due;
A('save', { table: 'payments', pay_ok: 1, rec: { project_id: pj2.id, doc_id: hd2.id, term_index: 2, delivery_id: h1.id, date: '2026-12-21', amount: e1 + 1000000 } });
m2 = A('docHub', { id: hd2.id }).data.money;
const L2 = m2.terms[1].lots;
T('đợt 1 đủ, 1 tr dư sang đợt 2 (còn e2 − 1 tr); QT chưa nhận', L2[0].left === 0 && L2[1].got === 1000000 && L2[1].from_over === 1000000 && L2[1].left === e2 - 1000000 && !m2.terms[2].from_dot, L2.map(l => [l.due, l.got, l.left]));
T('không thu thừa', !m2.terms[1].over && m2.over === 0, [m2.terms[1].over, m2.over]);

console.log('— 4. HĐ không có cấu trúc: như cũ');
const pj3 = A('save', { table: 'projects', rec: { name: 'DA 170c', customer_id: cu.id } }).data;
const hd3 = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj3.id, customer_id: cu.id, sign_date: '2026-06-30', vat_pct: 10, terms: [{ name: 'Đợt 1', pct: 100, days: 0 }] }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }] }).data.doc;
A('save', { table: 'payments', pay_ok: 1, rec: { project_id: pj3.id, doc_id: hd3.id, term_index: 1, date: '2026-12-21', amount: 1500000 } });
const m3 = A('docHub', { id: hd3.id }).data.money;
T('đợt thường: đã thu 1,5 tr, còn −400k, tổng thu thừa 400k', m3.terms[0].got === 1500000 && m3.left === -400000 && m3.over === 400000, [m3.terms[0].got, m3.left, m3.over]);
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

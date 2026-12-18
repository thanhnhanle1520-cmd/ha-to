// Bản 146: ô ký Ha To bên trái — BG "XÁC NHẬN BÁO GIÁ" trái / "KHÁCH HÀNG" phải; BBGH, BBGNCT "ĐẠI DIỆN BÊN GIAO" trái / "BÊN NHẬN" phải; HĐ giữ Bên A trái.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-18T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 146' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA 146', customer_id: cu.id } }).data;
const items = [{ name: 'Van góc DN65', unit: 'Cái', qty: 2, price: 100000 }];
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id }, items }).data.quote;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10' }, items }).data.doc;
const its = A('get', { table: 'docs', id: hd.id }).data.items;
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-18', status: 'DA_GIAO' }, items: its.map(i => ({ doc_id: hd.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 2 })) }).data.delivery;
const sig = h => (h.match(/<table class="sig"[\s\S]*?<\/table>/g) || []).pop() || '', pos = (h, a, b) => { const s = sig(h); return s.indexOf(a) >= 0 && s.indexOf(b) > s.indexOf(a); };
const bq = A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html;
T('Báo giá: XÁC NHẬN BÁO GIÁ (Ha To) trái, KHÁCH HÀNG phải', pos(bq, 'XÁC NHẬN BÁO GIÁ', 'KHÁCH HÀNG'), sig(bq));
['bbgh', 'bbct'].forEach(k => { const h = A('export', { kind: k, id: dl.id, format: 'html' }).data.html; T(k.toUpperCase() + ': ĐẠI DIỆN BÊN GIAO trái, BÊN NHẬN phải', pos(h, 'ĐẠI DIỆN BÊN GIAO', 'ĐẠI DIỆN BÊN NHẬN'), sig(h)); });
const hh = A('export', { kind: 'hd', id: hd.id, format: 'html' }).data.html, i1 = hh.lastIndexOf('ĐẠI DIỆN BÊN A'), i2 = hh.lastIndexOf('ĐẠI DIỆN BÊN B');
T('HĐ giữ thể thức: Bên A trái, Bên B phải', i1 > 0 && i2 > i1, [i1, i2]);
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

// Bản 107: đầu trang có logo (ĐNTT/ĐNTU, CNXX, BH): tên công ty 1 dòng; "Tổng trị giá của PO" viết hoa.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-12T10:00:00+07:00') }), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN ĐOÀN NHẤT' } });
const pj = A('save', { table: 'projects', rec: { name: 'Mô hình chùa Quan Âm', customer_id: cu.id } });
const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'VTCCVCG00053', sign_date: '2026-12-02', vat_pct: 10 }, items: [{ name: 'Bảng nội quy', unit: 'Cái', qty: 41, price: 300000 }] }).doc;
const pay = A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: po.id, date: '2026-12-12', amount: 0 } });
const html = A('export', { kind: 'dntt', id: (pay.payment || pay).id, format: 'html' }).html;
const cfg = vm.runInContext('cfg_()', E.ctx), nm = String(cfg.company_name || '').toUpperCase();
T('tên công ty ở đầu trang: 1 dòng (không xuống dòng), chữ ≤ 12,5pt', new RegExp('font-size:(12\\.5|12|11)pt;font-weight:bold;white-space:nowrap[^>]*>' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(html), (html.match(/<div style="font-size:[^"]*">[^<]{0,60}/) || [''])[0]);
T('"Tổng trị giá của PO (bao gồm VAT)" — PO viết hoa', /Tổng trị giá của PO \(bao gồm VAT\)/.test(html) && !/của po /.test(html));
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-02', vat_pct: 10 }, items: [{ name: 'Bảng nội quy', unit: 'Cái', qty: 1, price: 300000 }] }).doc;
const p2 = A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, date: '2026-12-12', amount: 0 } });
T('HĐ: "Tổng trị giá của hợp đồng" giữ chữ thường', /Tổng trị giá của hợp đồng \(bao gồm VAT\)/.test(A('export', { kind: 'dntt', id: (p2.payment || p2).id, format: 'html' }).html));
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);

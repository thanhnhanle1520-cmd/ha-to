// Bản 153: lề in mọi mẫu 10 mm 4 cạnh (anh chọn, thay lề NĐ 30) — bản in trình duyệt, file Word, báo giá, quyết toán mẫu A, bảng in nhanh.
const fs = require('fs'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-19T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 153' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA 153', customer_id: cu.id } }).data;
const items = [{ name: 'Van góc DN65', unit: 'Cái', qty: 2, price: 100000 }];
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id }, items }).data.quote;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10' }, items }).data.doc;
const its = A('get', { table: 'docs', id: hd.id }).data.items;
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-19', status: 'DA_GIAO' }, items: its.map(i => ({ doc_id: hd.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 2 })) }).data.delivery;
const PR = x => /size:A4;margin:0/.test(x) && /padding:0 10mm 0 10mm/.test(x) && /thead>tr>td\{height:10mm\}/.test(x) && /tfoot>tr>td\{height:10mm\}/.test(x);
[['quote', q.id], ['hd', hd.id], ['bbgh', dl.id], ['bbct', dl.id], ['tbgh', dl.id]].forEach(([k, id]) => {
  const h = A('export', { kind: k, id, format: 'html' }).data.html; T(k + ': bản in lề 10 mm 4 cạnh', PR(h), (h.match(/padding:0 [^;]+;/) || [''])[0]);
  const w = A('export', { kind: k, id, format: 'doc' }); const m = w.data && w.data.docx && w.data.docx.margin;
  T(k + ': file Word .docx lề [10,10,10,10]', JSON.stringify(m) === '[10,10,10,10]', m);
});
const hq = A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html;
T('báo giá vẫn có chân trang mã chứng từ trong lề dưới', /class="pgft"/.test(hq));
const src = n => fs.readFileSync(path.join(__dirname, '../src/' + n), 'utf8');
T('quyết toán mẫu A: @page lề 10 mm', /@page\{size:A4;margin:10mm\}/.test(src('Js_settle.html')));
T('bảng in nhanh (PRINT_CSS): không cộng thêm lề nội dung (lề trang 10 mm)', /body\{font-size:13px;margin:0;padding:0;/.test(src('Js_extra.html')) && /margin:10mm\}<\/style>/.test(src('Js_extra.html')));
T('docx-write.js mặc định lề 10 mm', (fs.readFileSync(path.join(__dirname, '../docx-write.js'), 'utf8').match(/o\.margin \|\| \[10, 10, 10, 10\]/g) || []).length === 2);
T('không còn lề cũ 20 · 15 · 20 · 30 trong Code.gs', !/\[20, 15, 20, 30\]|\[20, 15, 20, 25\]/.test(src('Code.gs').replace(/\/\/.*$/gm, '')));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

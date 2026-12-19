// Bản 157: ô Hình thức thanh toán / Tiền tệ chỉ dời chỗ trên màn hình (sang tab Điều khoản thanh toán) — in HĐ Điều 3 vẫn lấy đúng các ô đó như cũ.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-19T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const txt = h => h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const d3 = t => { const i = t.indexOf('ĐIỀU 3'); return t.slice(i, t.indexOf('ĐIỀU 4', i) > 0 ? t.indexOf('ĐIỀU 4', i) : i + 1500); };
const cu = A('save', { table: 'customers', rec: { name: 'Khách 157' } }).data;
const mk = (n, rec) => { const pj = A('save', { table: 'projects', rec: { name: 'DA 157 ' + n, customer_id: cu.id } }).data; return A('save', { table: 'docs', rec: Object.assign({ type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10' }, rec), items: [{ name: 'Đầu phun', unit: 'Cái', qty: 10, price: 100000 }] }).data.doc; };
const X = d => d3(txt(A('export', { kind: 'hd', id: d.id, format: 'html' }).data.html));
const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 30, days: 0, base: 'sign' }, { kind: 'TRUOC', name: 'Còn lại', pct: 70, days: 0, base: 'deliv' }];
const ta = X(mk('a', { terms, pay_method: 'Chuyển khoản ngân hàng', currency: 'VND' }));
T('có đợt: Điều 3 vẫn in "Phương thức thanh toán: Chuyển khoản ngân hàng" (lấy từ ô đã dời sang tab)', /Phương thức thanh toán: Chuyển khoản ngân hàng/.test(ta), ta);
T('tiền tệ VND (ô bị ẩn) vẫn in "Đồng tiền thanh toán: Đồng Việt Nam"', /Đồng tiền thanh toán: Đồng Việt Nam/.test(ta), ta);
T('có đợt: in theo đợt như cũ (30%)', /30%/.test(ta), ta);
const tb = X(mk('b', { terms, currency: 'USD' }));
T('tiền tệ khác VND → in đúng mã tiền', /Đồng tiền thanh toán: USD/.test(tb), tb);
T('trống Hình thức thanh toán → in mặc định "chuyển khoản" như cũ', /Phương thức thanh toán: chuyển khoản/.test(tb), tb);
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

// Bản 169: khối "Phạt chậm thanh toán". Ô Hình thức thanh toán = cách trả (chuyển khoản / tiền mặt); câu điều kiện cũ trong ô → in "chuyển khoản".
// Phạt chậm in vào Điều 5 thay câu "Bên A chậm thanh toán…" của mẫu (trống = giữ câu mẫu). Không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-21T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const txt = h => h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const part = (t, a, b) => { const i = t.indexOf(a); return t.slice(i, t.indexOf(b, i) > 0 ? t.indexOf(b, i) : i + 2000); };
const cu = A('save', { table: 'customers', rec: { name: 'Khách 169' } }).data;
const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 15, base: 'sign' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 90, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
const mk = (n, rec) => { const pj = A('save', { table: 'projects', rec: { name: 'DA 169 ' + n, customer_id: cu.id } }).data; return A('save', { table: 'docs', rec: Object.assign({ type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10', terms }, rec), items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }] }).data.doc; };
const X = (d, k) => txt(A('export', { kind: k || 'hd', id: d.id, format: 'html' }).data.html);

console.log('— 1. Hình thức thanh toán');
T('payWayOk_: "Chuyển khoản" / "Tiền mặt" / "Chuyển khoản ngân hàng" hợp lệ', E.ctx.payWayOk_('Chuyển khoản') && E.ctx.payWayOk_('Tiền mặt') && E.ctx.payWayOk_('Chuyển khoản ngân hàng'));
T('payWayOk_: câu điều kiện ("Tạm ứng 20%…", "trong vòng 45 ngày") và ô trống → không', !E.ctx.payWayOk_('Tạm ứng 20% khi ký HĐ / xác nhận PO; thanh toán 80% còn lại trong vòng 45 ngày sau khi giao hàng') && !E.ctx.payWayOk_('Thanh toán 100% trong vòng 30 ngày') && !E.ctx.payWayOk_(''));
let t = part(X(mk('a', { pay_method: 'Tạm ứng 20% khi ký HĐ / xác nhận PO; thanh toán 80% còn lại trong vòng 45 ngày sau khi giao hàng' })), 'ĐIỀU 3', 'ĐIỀU 4');
T('HĐ cũ có câu điều kiện trong ô → Điều 3 in "Phương thức thanh toán: chuyển khoản." (không lặp điều kiện)', /Phương thức thanh toán: chuyển khoản\./.test(t) && !/Phương thức thanh toán: Tạm ứng/.test(t), t);
t = part(X(mk('b', { pay_method: 'Tiền mặt' })), 'ĐIỀU 3', 'ĐIỀU 4');
T('ô "Tiền mặt" → in "Phương thức thanh toán: Tiền mặt."', /Phương thức thanh toán: Tiền mặt\./.test(t), t);

console.log('— 2. Phạt chậm in ở Điều 5');
const d5 = d => part(X(d), 'ĐIỀU 5', 'ĐIỀU 6');
t = d5(mk('c', {}));
T('trống → giữ câu mẫu "0,5% … mỗi tuần …"', /Bên A chậm thanh toán quá 7 ngày kể từ ngày đến hạn thanh toán theo Điều 3/.test(t), t);
const dd = mk('d', { late_penalty: 'phạt 0,05% giá trị phần chậm thanh toán/mỗi ngày chậm nhưng không vượt quá 8% giá trị phần chậm thanh toán' });
t = d5(dd);
T('có ô → thay câu mẫu bằng câu của ô', /Trong trường hợp Bên A chậm thanh toán thì Bên A phải chịu phạt 0,05% giá trị phần chậm thanh toán\/mỗi ngày chậm nhưng không vượt quá 8% giá trị phần chậm thanh toán\./.test(t) && !/quá 7 ngày kể từ ngày đến hạn/.test(t), t);
T('chỉ 1 câu phạt chậm thanh toán', (t.match(/Bên A chậm thanh toán/g) || []).length === 1, t);
T('câu "trả lãi chậm trả…" không thêm chữ "chịu"', /Bên A phải trả lãi chậm trả/.test(d5(mk('e', { late_penalty: 'trả lãi chậm trả theo lãi suất ngân hàng.' }))));
T('bản gửi khách (bôi vàng) cũng in câu phạt chậm', /phải chịu phạt 0,05%/.test(part(X(dd, 'hdk'), 'ĐIỀU 5', 'ĐIỀU 6')));
T('hdLate_: mẫu không có câu Bên A chậm → thêm dưới tiêu đề Điều 5', E.ctx.hdLate_('ĐIỀU 5: PHẠT\n- Bên B giao chậm', 'phạt 1%') === 'ĐIỀU 5: PHẠT\n- Trong trường hợp Bên A chậm thanh toán thì Bên A phải chịu phạt 1%.\n- Bên B giao chậm');

console.log('— 3. Chuyển BG → HĐ');
const pj = A('save', { table: 'projects', rec: { name: 'DA 169 BG', customer_id: cu.id } }).data;
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, pay_method: 'Tạm ứng 20% khi ký HĐ / xác nhận PO; thanh toán 80% còn lại trong vòng 45 ngày sau khi giao hàng' }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 100 }] }).data.quote;
const cv = A('convertQuote', { quote_id: q.id, type: 'HD' }).data.doc, cd = A('get', { table: 'docs', id: cv.id }).data.doc;
T('HĐ mới: ô Hình thức trống, điều kiện thành 2 đợt', !cd.pay_method && cd.terms.length === 2 && cd.terms[0].pct === 20, [cd.pay_method, cd.terms]);
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

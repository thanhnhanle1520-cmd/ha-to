// Bản 163: Điều 3 không in "Phương thức thanh toán" 2 lần; HĐ cũ (đợt không có loại) in tiền đợt cuối = phần lẻ, khớp tab thu tiền (termSplit_).
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-20T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p), X = E.ctx;
A('taskList', {});
const txt = h => h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const d3 = t => { const i = t.indexOf('ĐIỀU 3'); return t.slice(i, t.indexOf('ĐIỀU 4', i)); };
const cu = A('save', { table: 'customers', rec: { name: 'Khách 163' } }).data;
const mk = (n, rec, items) => { const pj = A('save', { table: 'projects', rec: { name: 'DA 163 ' + n, customer_id: cu.id } }).data; return A('save', { table: 'docs', rec: Object.assign({ type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10' }, rec), items }).data.doc; };
const P = d => d3(txt(A('export', { kind: 'hd', id: d.id, format: 'html' }).data.html));
const a = mk('a', { pay_method: 'Chuyển khoản ngân hàng', terms: [{ kind: 'TU', name: 'Tạm ứng', pct: 30, base: 'sign' }, { kind: 'TRUOC', name: 'Còn lại', pct: 70 }] }, [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }]);
const ta = P(a);
T('đợt có loại: "Phương thức thanh toán" chỉ in 1 lần, theo ô Hình thức TT', (ta.match(/Phương thức thanh toán/g) || []).length === 1 && /Phương thức thanh toán: Chuyển khoản ngân hàng/.test(ta), ta);
T('không còn câu "chuyển khoản." mặc định ở đầu Điều 3', !/Phương thức thanh toán: chuyển khoản\./.test(ta), ta);
// HĐ cũ: 3 đợt 33,33/33,33/33,34 trên tổng lẻ
const b = mk('b', { vat_pct: 10, terms: [{ name: 'Đợt 1', pct: 33.33, days: 7 }, { name: 'Đợt 2', pct: 33.33, days: 30 }, { name: 'Đợt 3', pct: 33.34, days: 30 }] }, [{ name: 'Bình', unit: 'Cái', qty: 7, price: 123457 }]);
const hub = A('docHub', { id: b.id }).data, tot = hub.total, dues = hub.money.terms.map(t => t.due);
T('tab thu: tổng các đợt = tổng HĐ', dues.reduce((x, y) => x + y, 0) === tot, [dues, tot]);
const tb = P(b), printed = [...tb.matchAll(/tương ứng ([\d.]+) đồng/g)].map(m => +m[1].replace(/\./g, ''));
T('bản in: 3 đợt, tiền từng đợt khớp tab thu (đợt cuối nhận phần lẻ)', printed.length === 3 && printed.join() === dues.join(), [printed, dues]);
T('bản in: tổng 3 đợt = tổng HĐ', printed.reduce((x, y) => x + y, 0) === tot, [printed, tot]);
T('termSplit_: chưa đủ 100% → không dồn phần lẻ', JSON.stringify(X.termSplit_([{ pct: 30 }, { pct: 30 }], 1001)) === JSON.stringify([300, 300]));
T('termSplit_: đủ 100% → đợt cuối = phần còn lại', JSON.stringify(X.termSplit_([{ pct: 33.33 }, { pct: 33.33 }, { pct: 33.34 }], 1000001)) === JSON.stringify([333300, 333300, 333401]));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

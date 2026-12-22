// Bản 174: đầu trang mọi mẫu in không còn dòng Email công ty; địa chỉ, ĐT, MST, website giữ nguyên; ô Email ở Cấu hình không mất.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-22T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
A('saveConfig', { cfg: { email: 'tech174@hato.vn', phone: '028.37438551', address: 'Số 94/11, Đường số 39', tax_code: '0313049236' } });
const C = E.ctx, cf = A('getConfig', {}).data.cfg;
T('Cấu hình vẫn có Email công ty', /@/.test(cf.email || ''), cf.email);
const cu = A('save', { table: 'customers', rec: { name: 'Khách 174', email: 'khach174@vd.vn', contact: 'Anh Bình' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA 174', customer_id: cu.id } }).data;
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 2, price: 300000 }] }).data.quote;
const hd = A('convertQuote', { quote_id: q.id, type: 'HD' }).data.doc, it = A('get', { table: 'docs', id: hd.id }).data.items[0];
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-22', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: it.unit, qty: 2 }] }).data.delivery;
[['big', C.letterhead_(true)], ['thường', C.letterhead_()]].forEach(([k, h]) => T('đầu trang ' + k + ': không Email, còn địa chỉ + ĐT + MST + web', !/Email|@/.test(h.replace(/src="[^"]*"/g, '')) && h.includes(C.esc_(cf.address)) && /ĐT: /.test(h) && /MST: /.test(h) && h.includes(cf.website), h.replace(/src="[^"]*"/g, '')));
[['quote', q.id], ['tbgh', dl.id], ['bbgh', dl.id], ['bbct', dl.id], ['hd', hd.id]].forEach(([k, id]) => { const r = A('export', { kind: k, id, format: 'html' }); T(k + ': không in email công ty', r.ok && r.data.html && !r.data.html.includes(cf.email), r.error); });
T('BG: email của KHÁCH ở phần Kính gửi vẫn in', A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html.includes('khach174@vd.vn'));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

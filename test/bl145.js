// Bản 145: in ghi chú — không cắt giữa từ/ngày (bỏ word-break:break-word), cột Ghi chú tự rộng, ghi chú dài vẫn ở cột Ghi chú (không chèn dòng dưới tên hàng); BG, HĐ/PO, phiếu giao.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-18T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const NOTE = 'Đợt 1: 82 bình 15/1/2027\nĐợt 2: Còn lại 15/03/2027', LONG = 'Giao hàng tại chân công trình tầng hầm B2, liên hệ anh Toàn trước 2 ngày để bố trí xe nâng và người nhận hàng';
const cu = A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật 145' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Grand 145', customer_id: cu.id } }).data;
const items = [{ name: 'Bình chữa cháy bột ABC 4kg', model: 'SH.AP4', unit: 'Bình', qty: 261, price: 353000, note: NOTE }, { name: 'Bình CO2 5kg', model: '83MEC/ABC/8KG', unit: 'Bình', qty: 10, price: 682000, note: LONG }];
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items }).data.quote;
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10', vat_pct: 8 }, items }).data.doc;
const its = A('get', { table: 'docs', id: hd.id }).data.items;
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-18', status: 'DA_GIAO' }, items: its.map(i => ({ doc_id: hd.id, doc_item_id: i.id, name: i.name, model: i.model, unit: i.unit, qty: 5, note: i.note })) }).data.delivery;
const P = { 'Báo giá': A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html, 'HĐ': A('export', { kind: 'hd', id: hd.id, format: 'html' }).data.html, 'Biên bản giao hàng': A('export', { kind: 'bbgh', id: dl.id, format: 'html' }).data.html };
T('Model dài xuống dòng sau dấu / (không cắt giữa chữ)', Object.values(P).every(h => /83MEC\/<wbr>ABC\/<wbr>8KG/.test(h)));
T('CSS in không còn word-break:break-word (cắt giữa chữ)', Object.values(P).every(h => !/word-break:break-word/.test(h) && /overflow-wrap:break-word/.test(h)));
Object.keys(P).forEach(k => {
  const h = P[k];
  T(k + ': ngày 15/1/2027 không bị cắt', /<span style="white-space:nowrap;font-size:inherit">15\/1\/2027<\/span>/.test(h), h.match(/15\/1[^<]{0,20}/));
  T(k + ': ghi chú dài nằm trong cột Ghi chú, không chèn dòng dưới tên hàng', /<td>Giao hàng tại chân công trình/.test(h) && !/<i>Ghi chú:<\/i>/.test(h));
  T(k + ': cột Ghi chú nới 20% (có dòng ghi chú dài)', /width:20%[^>]*>Ghi chú|width:20%">GHI CHÚ/i.test(h), (h.match(/<th[^>]*>(Ghi chú|GHI CHÚ)/i) || [])[0]);
});
const q2 = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: [{ name: 'Van', unit: 'Cái', qty: 1, price: 1000, note: 'Có sẵn' }] }).data.quote;
const h2 = A('export', { kind: 'quote', id: q2.id, format: 'html' }).data.html;
T('ghi chú ngắn: cột giữ 11%', /width:11%;white-space:nowrap">Ghi chú/.test(h2));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

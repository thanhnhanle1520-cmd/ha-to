// Bản 175: chứng từ kèm theo in chung trong BBGH (mặc định) hoặc tách BBGNCT riêng (att_mode RIENG). Phiếu cũ (trống): đã giao = tách như bản đã ký, nháp = in chung.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-22T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p), C = E.ctx;
A('taskList', {});
const txt = h => h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<br>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const cu = A('save', { table: 'customers', rec: { name: 'Khách 175' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA 175', customer_id: cu.id } }).data;
const mk = (no, attached) => A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: no, vat_pct: 10, attached }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 1000000 }] }).data.doc;
const po = mk('PO175', [{ name: 'Phiếu Chứng Nhận Xuất Xưởng & Chất Lượng', qty: 8, form: 'Bản gốc' }, { name: 'C/O', qty: 1, form: 'Sao y công chứng', note: 'đợt 1' }, { name: 'C/Q', qty: 2 }]), po0 = mk('PO175-0', []);
const it = d => A('get', { table: 'docs', id: d.id }).data.items[0];
const G = (d, rec) => A('save', { table: 'deliveries', force: true, rec: Object.assign({ project_id: pj.id, date: '2026-12-22', status: 'NHAP' }, rec), items: [{ doc_id: d.id, doc_item_id: it(d).id, name: 'Tủ chữa cháy', unit: 'Cái', qty: 1 }] }).data.delivery;
const get = id => A('get', { table: 'deliveries', id }).data, P = (k, id) => txt(A('export', { kind: k, id, format: 'html' }).data.html);
const resave = (id, ch) => { const g = get(id); return A('save', { table: 'deliveries', force: true, rec: Object.assign({}, g.delivery, ch), items: g.items }).data.delivery; };
const raw = (id, ch) => { C.upsert_('DELIVERIES', Object.assign({}, get(id).delivery, ch)); };      // giả phiếu cũ: cột mới trống

console.log('— 1. Mặc định in chung');
const d1 = G(po, { status: 'DA_GIAO' });
T('phiếu mới (kể cả Đã giao ngay) = CHUNG', d1.att_mode === 'CHUNG', d1.att_mode);
const b = P('bbgh', d1.id);
T('BBGH có mục "Chứng từ kèm theo" đủ 3 dòng, đúng số bản + hình thức', b.includes('Chứng từ kèm theo: - Phiếu Chứng Nhận Xuất Xưởng & Chất Lượng: 08 bản gốc - C/O: 01 bản sao y công chứng (đợt 1) - C/Q: 02 bản'), b.slice(-700));
T('bản 213: sau câu "nguyên vẹn" là câu số bản, rồi tới chứng từ kèm theo và chữ ký', /nguyên vẹn\. Biên bản được lập thành[^.]*như nhau\. Chứng từ kèm theo:.*ĐẠI DIỆN BÊN GIAO/.test(b));
T('TBGH không in chứng từ', !P('tbgh', d1.id).includes('Chứng từ kèm theo'));
const own = resave(d1.id, { attached: [{ name: 'Bản vẽ', qty: 1, form: 'Bản gốc' }] });
T('đợt có danh sách riêng → in danh sách riêng, không in theo PO', /Chứng từ kèm theo: - Bản vẽ: 01 bản gốc ĐẠI DIỆN/.test(P('bbgh', own.id)), P('bbgh', own.id).slice(-500));
T('không khai chứng từ → BBGH không in mục này', !P('bbgh', G(po0, {}).id).includes('Chứng từ kèm theo'));
console.log('— 2. Tách riêng');
const d2 = G(po, { att_mode: 'RIENG' });
T('RIENG: BBGH như mẫu cũ, BBGNCT in đủ bảng', !P('bbgh', d2.id).includes('Chứng từ kèm theo') && /BIÊN BẢN GIAO NHẬN CHỨNG TỪ.*08 bản.*Bản gốc/.test(P('bbct', d2.id)));
T('giá trị lạ → CHUNG', G(po, { att_mode: 'abc' }).att_mode === 'CHUNG');
console.log('— 3. Phiếu cũ (cột trống)');
const o1 = G(po, { status: 'DA_GIAO' }), o2 = G(po, {}); raw(o1.id, { att_mode: '' }); raw(o2.id, { att_mode: '' });
T('cũ đã giao: in lại vẫn tách', !P('bbgh', o1.id).includes('Chứng từ kèm theo'));
T('cũ còn nháp: in chung', P('bbgh', o2.id).includes('Chứng từ kèm theo'));
const noMode = (id, ch) => { const g = get(id), r = Object.assign({}, g.delivery, ch); delete r.att_mode; return A('save', { table: 'deliveries', force: true, rec: r, items: g.items }).data.delivery.att_mode; };
T('lưu lại không gửi lựa chọn: đã giao giữ tách; nháp → đã giao giữ in chung', noMode(o1.id, {}) === 'RIENG' && noMode(o2.id, { status: 'DA_GIAO' }) === 'CHUNG');
const o3 = G(po, { att_mode: 'RIENG' }); T('phiếu RIENG, máy không gửi cột → vẫn RIENG', noMode(o3.id, {}) === 'RIENG');
const H = A('docHub', { id: po.id }).data.deliv.list, S = id => H.find(x => x.id === id).att_sep;
T('docHub trả att_sep từng đợt', S(d1.id) === false && S(d2.id) === true && S(o1.id) === true && S(o2.id) === false, H.map(x => x.att_sep));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

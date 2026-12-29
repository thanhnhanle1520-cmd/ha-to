// Bản 203: công ty thứ 2 trên PO, HĐ, PLHĐ; lúc in chứng từ giao hàng chọn công ty nào thì CHỈ tên công ty đổi, mọi thông tin khác giữ nguyên.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-29T10:00:00+07:00') }), R = (a, p) => E.X.api(a, p), A = (a, p) => { const r = R(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const get = (t, id) => A('get', { table: t, id }), X = (kind, id, party, format) => A('export', { kind, id, format: format || 'html', party });
const AN = 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU', BN = 'CÔNG TY CỔ PHẦN MẪU VIỆT NAM', CN = 'CÔNG TY TNHH BA';
const cA = A('save', { table: 'customers', rec: { name: AN, contact: 'Anh A', phone: '0900000001', address: 'Địa chỉ A' } }), cB = A('save', { table: 'customers', rec: { name: BN, contact: 'Anh B', phone: '0900000002', address: 'Địa chỉ B' } }), cC = A('save', { table: 'customers', rec: { name: CN, short_name: 'BA' } });
const pj = A('save', { table: 'projects', rec: { name: 'Chung cư CT-01', customer_id: cA.id } });
const doc = (type, no, x, item) => R('save', { table: 'docs', rec: Object.assign({ type, project_id: pj.id, customer_id: cA.id, sign_date: '2026-12-01', doc_no: no, vat_pct: 10 }, x), items: [Object.assign({ name: 'Cánh tủ', unit: 'Cái', qty: 100, price: 1000000 }, item)] });
const D = (...a) => { const r = doc(...a); if (!r.ok) throw new Error(r.error); return r.data.doc; };
const dl = (d, x) => A('save', { table: 'deliveries', force: true, rec: Object.assign({ project_id: pj.id, date: '2026-12-20', status: 'DA_GIAO', place: 'Tháp A' }, x), items: [{ doc_id: d.id, doc_item_id: get('docs', d.id).items[0].id, name: 'Cánh tủ', unit: 'Cái', qty: 5 }] }).delivery;
const cert = (g, d) => A('save', { table: 'certs', rec: { project_id: pj.id, delivery_id: g.id, doc_id: d.id, issue_date: '2026-12-19', items: [{ name: 'Cánh đỏ', qty: 2, unit: 'Cái', params: [] }, { name: 'Cánh trắng', qty: 3, unit: 'Cái', params: [] }] } });
const swap = (h) => h.split(BN).join(AN);
const ext = id => get('docs', id).doc.ext;

console.log('— 1. PO không thuộc HĐ nào');
const po = D('PO', 'PO-1', { ext: { po_kind: 'call', alt_cust: cB.id } });
T('lưu công ty thứ 2 ở PO', ext(po.id).alt_cust === cB.id, ext(po.id));
const g = dl(po), a = X('bbgh', g.id, 'A'), b = X('bbgh', g.id, 'B');
T('in cho bên mua: tên A; trả kèm 2 tên để hiện ô chọn', a.html.includes(AN) && !a.html.includes(BN) && a.parties.a === AN && a.parties.b === BN, a.parties);
T('in cho công ty 2: chỉ khác đúng tên công ty (số, đại diện, điện thoại, địa chỉ, căn cứ, hàng y nguyên)', b.html.includes(BN) && !b.html.includes(AN) && swap(b.html).replace(/<title>.*?<\/title>/, '') === a.html.replace(/<title>.*?<\/title>/, ''));
T('đại diện, điện thoại vẫn của bên mua khi phiếu để trống', b.html.includes('Anh A') && b.html.includes('0900000001') && !b.html.includes('Anh B'));
T('tên file của công ty 2 có đuôi riêng', a.name === 'BBGH_' + g.code + '.pdf' && b.name === 'BBGH_' + g.code + '_MAU_VIET_NAM.pdf', [a.name, b.name]);
T('chưa chọn công ty → trả ask, không in bừa', X('bbgh', g.id, '').ask.b === BN);
const ct = cert(g, po), w = A('save', { table: 'warranties', rec: { project_id: pj.id, delivery_id: g.id, doc_id: po.id, start_date: '2026-12-20', months: 12, items: [{ name: 'Cánh tủ', qty: 5 }] } });
[['tbgh', g.id], ['bbct', g.id], ['cnxx', ct.id], ['cnxx', ct.id + '#2'], ['bh', w.id]].forEach(k => { const x = X(k[0], k[1], 'A').html, y = X(k[0], k[1], 'B').html, t = s => s.replace(/<title>.*?<\/title>/, ''); T(k[0] + (/#/.test(k[1]) ? ' 1 dòng' : '') + ': in được 2 công ty, chỉ khác tên', x !== y && y.includes(BN) && !y.includes(AN) && t(swap(y)) === t(x)); });
T('Word cũng theo công ty chọn', (() => { const x = X('bbgh', g.id, 'B', 'doc'); return x.docx.html.includes(BN) && /_MAU_VIET_NAM\.docx$/.test(x.docx.name); })());
T('bảng chọn dòng xuất xưởng có 2 tên công ty', (() => { const p = A('certItems', { id: ct.id }).parties; return p.a === AN && p.b === BN; })());
const nDl = A('list', { table: 'deliveries', project_id: pj.id }).length;
T('in 2 công ty không sinh thêm phiếu giao', nDl === 1);

console.log('— 2. PO, PLHĐ thuộc HĐ');
const hd = D('HD', 'HD-1', { ext: { alt_cust: cB.id } }), hi = get('docs', hd.id).items[0];
const po2 = D('PO', 'PO-2', { parent_id: hd.id, ext: { po_kind: 'call' } }, { ref_item_id: hi.id, qty: 20 }), g2 = dl(po2);
T('PO để trống → theo HĐ', X('bbgh', g2.id, 'B').parties.b === BN && !ext(po2.id).alt_cust);
const re = (d, x) => A('save', { table: 'docs', rec: Object.assign({}, get('docs', d.id).doc, x), items: get('docs', d.id).items });
re(po2, { ext: { po_kind: 'call', alt_cust: cC.id } });
T('PO ghi riêng → theo PO, HĐ không đổi', X('bbgh', g2.id, 'B').parties.b === CN && ext(hd.id).alt_cust === cB.id && /_BA\.pdf$/.test(X('bbgh', g2.id, 'B').name));
re(po2, { ext: undefined }); T('lưu từ chỗ khác không gửi ext → giữ công ty thứ 2', ext(po2.id).alt_cust === cC.id, ext(po2.id));
re(po2, { ext: { po_kind: 'call', alt_cust: '' } }); T('bỏ ở PO → lại theo HĐ', X('bbgh', g2.id, 'B').parties.b === BN);
const pl = D('PLHD', 'PL-1', { parent_id: hd.id, status: 'DA_KY', ext: { alt_cust: cC.id } }, { name: 'Hàng thêm', qty: 10 }), plx = ext(pl.id); T('PLHĐ lưu được công ty thứ 2', plx.alt_cust === cC.id, plx);
T('PLHĐ: phiếu giao in theo công ty của PLHĐ', X('bbgh', dl(pl).id, 'B').parties.b === CN);
T('bản in HĐ, PLHĐ vẫn đứng tên bên mua', !X('hd', hd.id, 'B').html.includes(BN) && !X('plhd', pl.id, 'B').html.includes(CN) && !X('hd', hd.id, 'B').parties);
const own = D('PO', 'PO-3', { ext: { po_kind: 'own', alt_cust: cC.id } }); T('PO phát sinh: giữ cả loại PO và công ty thứ 2', ext(own.id).po_kind === 'own' && ext(own.id).alt_cust === cC.id, ext(own.id));

console.log('— 3. Kiểm khi lưu, dữ liệu cũ');
T('trùng bên mua → tự bỏ', !ext(D('PO', 'PO-4', { parent_id: hd.id, ext: { po_kind: 'call', alt_cust: cA.id } }, { ref_item_id: hi.id, qty: 1 }).id).alt_cust);
const e1 = doc('PO', 'PO-5', { ext: { alt_cust: 'C_khong_co' } }); T('không có trong danh mục khách → báo lỗi', !e1.ok && /Công ty thứ 2 không có trong danh mục/.test(e1.error), e1);
const pj0 = A('save', { table: 'projects', rec: { name: 'DA cũ', customer_id: cA.id } }), p0 = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj0.id, customer_id: cA.id, sign_date: '2026-12-01', doc_no: 'C', vat_pct: 10 }, items: [{ name: 'X', unit: 'Cái', qty: 1, price: 1 }] }).doc;
T('PO cũ không có công ty thứ 2: ext như trước, in thẳng, không có ô chọn', JSON.stringify(ext(p0.id)) === '[]' && (() => { const d0 = A('save', { table: 'deliveries', force: true, rec: { project_id: pj0.id, date: '2026-12-20', status: 'NHAP' }, items: [{ doc_id: p0.id, name: 'X', unit: 'Cái', qty: 1 }] }).delivery, x = X('bbgh', d0.id, ''); return !x.ask && !x.parties && x.html.includes(AN); })(), ext(p0.id));

console.log('— 4. In hàng loạt');
const H = A('docHub', { id: po.id }).deliv; T('biết phiếu nào in được cho công ty 2', H.alt[g.id] === BN && H.alt[ct.id] === BN && H.alt[w.id] === BN && H.buyer === AN, H.alt);
T('văn bản không có công ty 2 → rỗng', Object.keys(A('docHub', { id: p0.id }).deliv.alt).length === 0);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(0);

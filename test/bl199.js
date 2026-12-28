// Bản 199: hai tên cho một dòng hàng. name = tên NCC (Ha To), name_kh = tên theo hệ thống khách. Không ghi name_kh → mọi thứ như cũ.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 1500)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-28T10:00:00+07:00') }), R = (a, p) => E.X.api(a, p), A = (a, p) => { const r = R(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const get = (t, id) => A('get', { table: t, id }), html = (kind, id, x) => A('export', Object.assign({ kind, id, format: 'html' }, x)).html.replace(/<style[\s\S]*?<\/style>/g, '');
const rowsOf = h => (h.match(/<tr[\s\S]*?<\/tr>/g) || []).map(r => (r.match(/<t[dh][\s\S]*?<\/t[dh]>/g) || []).map(c => c.replace(/<br>/g, ' / ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()));
// tổng số cột của mỗi dòng trong bảng hàng phải bằng nhau (tính cả colspan)
const wide = h => { const i = h.search(/>STT</), t = i < 0 ? '' : h.slice(h.lastIndexOf('<table', i), h.indexOf('</table>', i)); return [...new Set((t.match(/<tr[\s\S]*?<\/tr>/g) || []).map(r => (r.match(/<t[dh][^>]*>/g) || []).reduce((s, c) => s + +((c.match(/colspan="(\d+)"/) || [0, 1])[1]), 0)))]; };
const cu = A('save', { table: 'customers', rec: { name: 'Khách 199' } }), cu2 = A('save', { table: 'customers', rec: { name: 'Khách khác' } }), pj = A('save', { table: 'projects', rec: { name: 'DA 199', customer_id: cu.id } });
const TU = { name: 'Tủ chữa cháy', spec: 'H1500 x W600 x D350 (mm)', unit: 'Cái', qty: 80, price: 1189000, code: 'TU01' }, VOI = { name: 'Vòi DN50 20m', unit: 'Cuộn', qty: 80, price: 553500, model: 'V50' }, LANG = { name: 'Lăng phun DN50', unit: 'Cái', qty: 80, price: 93000 };
const K1 = 'Tủ chữa cháy trong nhà lắp âm', K2 = 'VOI-DN50-20M Cuộn vòi';
const mkQ = (items, x) => { const r = A('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, x), items }); return r.quote || r; };

console.log('— 1. Báo giá: lưu, in, Excel');
const q0 = mkQ([TU, VOI]), h0 = html('quote', q0.id);
T('không ghi tên theo khách: in 1 cột tên như cũ', !/Tên NCC/.test(h0) && rowsOf(h0).some(r => r[1] === 'Tủ chữa cháy / H1500 x W600 x D350 (mm)'));
const q = mkQ([Object.assign({ name_kh: '  ' + K1 + ' ' }, TU), Object.assign({ name_kh: K2 }, VOI), LANG]), qi = get('quotes', q.id).items;
T('lưu tên theo khách từng dòng, bỏ khoảng trắng thừa', qi.map(x => x.name_kh).join('|') === K1 + '|' + K2 + '|', qi.map(x => x.name_kh));
const h1 = html('quote', q.id), r1 = rowsOf(h1);
T('in 2 cột: tên khách rồi tên NCC kèm quy cách', r1.some(r => r[1] === 'Tên hàng hóa' && r[2] === 'Tên NCC (Ha To)') && r1.some(r => r[1] === K1 && r[2] === 'Tủ chữa cháy / H1500 x W600 x D350 (mm)'), r1.slice(0, 12));
T('dòng để trống: cột tên khách in tên NCC', r1.some(r => r[1] === 'Lăng phun DN50' && r[2] === 'Lăng phun DN50'));
T('bảng in thẳng cột (có / không cột Model, nhiều VAT, khu vực)', wide(h1).length === 1 && wide(html('quote', q.id, { model: '0' })).length === 1, wide(h1));
const q3 = mkQ([Object.assign({ name_kh: K1, area: 'Hầm', vat_line: 8 }, TU), Object.assign({ area: 'Tầng 1', vat_line: 10 }, VOI)]); T('khu vực + 2 mức VAT + 2 tên: vẫn thẳng cột', wide(html('quote', q3.id)).length === 1, wide(html('quote', q3.id)));
T('Excel báo giá có cột tên NCC, tiền đúng cột', (() => { const rs = A('exportXlsx', { kind: 'quote', id: q.id }).sheets[0].rows, hr = rs.findIndex(r => r[0] === 'STT'), H = rs[hr], d = rs[hr + 1], v = c => c && c.v !== undefined ? c.v : c; return H[2] === 'Tên NCC (Ha To)' && d[1] === K1 && v(d[H.indexOf('Thành tiền')]) === 80 * 1189000; })());
T('số tiền không đổi so với cùng báo giá 1 tên', (() => { const f = x => (html('quote', x).match(/Tổng thanh toán[\s\S]*?<b>([\d.]+)<\/b>/) || [])[1]; const a = mkQ([TU, VOI, LANG]); return f(a.id) === f(q.id); })());

console.log('— 2. HĐ, PO, phụ lục');
const hd = A('convertQuote', { quote_id: q.id, type: 'HD' }).doc, hi = get('docs', hd.id).items;
T('HĐ lấy theo tên khách từ báo giá', hi.map(x => x.name_kh).join('|') === K1 + '|' + K2 + '|');
const hh = html('hd', hd.id); T('in HĐ 2 cột tên, thẳng cột', /TÊN NCC \(HA TO\)/.test(hh) && rowsOf(hh).some(r => r[1] === K1) && wide(hh).length === 1, wide(hh));
const cp = A('docCopyDraft', { id: hd.id }); T('nhân bản HĐ mang tên theo khách', cp.items[0].name_kh === K1);
const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO.199', parent_id: hd.id, sign_date: '2026-12-20', vat_pct: 8, ext: { po_kind: 'call' } }, items: hi.slice(0, 2).map(x => Object.assign({}, x, { id: '', ref_item_id: x.id, qty: 40 })) }).doc;
const pl = A('save', { table: 'docs', rec: { type: 'PLHD', status: 'NHAP', project_id: pj.id, parent_id: hd.id, doc_no: 'PL.1', sign_date: '2026-12-22', vat_pct: 8 }, items: [Object.assign({}, hi[2], { id: '', ref_item_id: hi[2].id, qty: 90, name_kh: 'LANG-50' })] }).doc, hp = html('plhd', pl.id);
T('in phụ lục 2 cột tên, thẳng cột', rowsOf(hp).some(r => r[1] === 'LANG-50' && /Lăng phun/.test(r[2])) && wide(hp).length === 1, wide(hp));
A('save', { table: 'docs', rec: Object.assign({}, pl, { status: 'DA_KY' }), items: get('docs', pl.id).items });
T('phụ lục đã ký: tên theo khách mới dùng khi giao, dòng khác giữ của HĐ', (() => { const d = A('deliverable', { project_id: pj.id }).filter(x => x.doc_id === hd.id); return d[2].name_kh === 'LANG-50' && d[0].name_kh === K1; })());

console.log('— 3. Phiếu giao, biên bản, xuất xưởng');
const pi = get('docs', po.id).items, gh = (items, x) => A('save', { table: 'deliveries', force: true, rec: Object.assign({ project_id: pj.id, date: '2026-12-24', status: 'NHAP' }, x), items }).delivery, ln = (i, x) => Object.assign({ doc_id: po.id, doc_item_id: i.id, name: i.name, model: i.model, unit: i.unit, qty: 5 }, x);
const g1 = gh([ln(pi[0]), ln(pi[1])]), gi = get('deliveries', g1.id).items;
T('nơi gọi không gửi tên theo khách: lấy theo dòng PO', gi.map(x => x.name_kh).join('|') === K1 + '|' + K2, gi.map(x => x.name_kh));
['tbgh', 'bbgh'].forEach(k => { const h = html(k, g1.id); T(k.toUpperCase() + ' 2 cột tên, thẳng cột', rowsOf(h).some(r => r[1] === K1 && /^Tủ chữa cháy \/ H1500/.test(r[2])) && wide(h).length === 1, rowsOf(h).slice(0, 4)); });
const g2 = gh([ln(pi[0], { part: 'THAN' }), ln(pi[0], { part: 'CANH', name: 'Cánh tủ chữa cháy' })]); T('cánh tủ giao riêng: cột tên khách cũng ghi Cánh', rowsOf(html('bbgh', g2.id)).some(r => r[1] === 'Cánh tủ chữa cháy trong nhà lắp âm'), rowsOf(html('bbgh', g2.id)).slice(0, 5));
const pg = E.ctx.poGroup_, L = (n, k) => ({ doc_id: 'a', name: n, name_kh: k }); T('cùng tên NCC nhưng khác tên khách: không gộp 1 dòng khi in', pg([L('Tủ', 'A'), L('Tủ', 'B')]).rows.length === 2 && pg([L('Tủ', 'A'), L('Tủ', 'a ')]).rows.length === 1);
const ct = A('save', { table: 'certs', rec: { project_id: pj.id, delivery_id: g1.id, items: [{ name: 'Tủ chữa cháy', name_kh: K1, qty: 5, params: [{ desc: 'Kích thước', value: 'x' }] }, { name: 'Tủ khác', qty: 1, params: [] }] } }), hx = html('cnxx', (ct.rec || ct).id);
T('phiếu xuất xưởng: tên NCC là chính, tên khách trong ngoặc; không có thì không in ngoặc', /Tủ chữa cháy<br>\(Tủ chữa cháy trong nhà lắp âm\)/.test(hx) && !/Tủ khác<br>\(/.test(hx));

console.log('— 4. Nhớ tên đã dùng');
const kn = (c, l) => A('khNames', { customer_id: c, lines: l });
T('khách cũ + đúng hàng: điền tên đã dùng; hàng lạ: trống', kn(cu.id, [TU, VOI, { name: 'Hàng lạ' }]).join('|') === K1 + '|' + K2 + '|', kn(cu.id, [TU, VOI, { name: 'Hàng lạ' }]));
T('khách khác: không lấy tên của khách này', kn(cu2.id, [TU]).join('') === '' && kn('', [TU]).join('') === '');
T('cùng mã nhưng khác quy cách: không lấy nhầm', kn(cu.id, [Object.assign({}, TU, { name: 'Tủ khác tên', spec: 'H900 x W600 x D200 (mm)' })])[0] === '');
T('cùng mã, cùng quy cách, tên khác chữ: vẫn nhận', kn(cu.id, [Object.assign({}, TU, { name: 'Tủ PCCC' })])[0] === K1);
E.clock.now = new Date('2026-12-28T11:00:00+07:00'); const q5 = mkQ([Object.assign({}, TU, { name_kh: 'Tên mới nhất' })]); T('có nhiều tên: lấy lần mới nhất', kn(cu.id, [TU])[0] === 'Tên mới nhất');

console.log('— 5. Đổi tên theo khách, đồng bộ các nơi');
const save = (d, its) => A('save', { table: 'docs', rec: get('docs', d.id).doc, items: its }), poIt = () => get('docs', po.id).items;
T('lưu không đổi tên: không hỏi', !save(po, poIt()).kh_chg);
let a = poIt(); a[0].name_kh = 'TU-MOI'; let rs = save(po, a);
T('đổi tên ở PO: báo đúng dòng vừa đổi', rs.kh_chg && rs.kh_chg.length === 1 && rs.kh_chg[0] === a[0].id, rs);
T('phiếu giao nháp đổi theo PO', get('deliveries', g1.id).items[0].name_kh === 'TU-MOI');
let sr = A('khSrc', { doc_id: po.id, ids: rs.kh_chg }).items; T('HĐ đã ký có sẵn tên: không đưa vào danh sách; báo giá gốc thì có', sr.length === 1 && sr[0].src.length === 1 && sr[0].src[0].kind === 'BG', sr);
const sets = sr[0].src.map(s => ({ kind: s.kind, item_id: s.item_id, base: s.base, name_kh: 'TU-MOI' })), ap = A('khSyncApply', { doc_id: po.id, sets });
T('cập nhật báo giá gốc theo PO', ap.n === 1 && get('quotes', q.id).items[0].name_kh === 'TU-MOI' && get('docs', hd.id).items[0].name_kh === K1);
T('chạy lại lần nữa: không đổi, không lỗi', A('khSyncApply', { doc_id: po.id, sets }).n === 0);
T('nơi kia vừa được sửa: từ chối, không ghi đè', !R('khSyncApply', { doc_id: po.id, sets: [{ kind: 'BG', item_id: sets[0].item_id, base: 'cũ', name_kh: 'Z' }] }).ok && get('quotes', q.id).items[0].name_kh === 'TU-MOI');
T('không ghi đè tên đã có ở HĐ đã ký', !R('khSyncApply', { doc_id: po.id, sets: [{ kind: 'HD', item_id: hi[0].id, base: K1, name_kh: 'Z' }] }).ok);
// HĐ trống tên → PO thêm tên → bổ sung được vào HĐ; phiếu đã giao giữ nguyên
const hd2 = A('save', { table: 'docs', hd2: 'new', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: 'HD2', sign_date: '2026-12-01', vat_pct: 8 }, items: [TU] }).doc, h2 = get('docs', hd2.id).items[0];
const po2 = A('save', { table: 'docs', parent_pick: hd2.id, rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO2', parent_id: hd2.id, sign_date: '2026-12-20', vat_pct: 8, ext: { po_kind: 'call' } }, items: [Object.assign({}, h2, { id: '', ref_item_id: h2.id, qty: 10 })] }).doc, p2 = get('docs', po2.id).items[0];
const g3 = gh([Object.assign(ln(p2), { doc_id: po2.id, qty: 2 })], { status: 'DA_GIAO' }), g4 = gh([Object.assign(ln(p2), { doc_id: po2.id, qty: 1 })]);
rs = save(po2, [Object.assign({}, p2, { name_kh: 'TU-BS' })]); sr = A('khSrc', { doc_id: po2.id, ids: rs.kh_chg }).items;
T('HĐ còn trống tên: được bổ sung', sr[0].src.some(s => s.kind === 'HD' && s.base === '') && A('khSyncApply', { doc_id: po2.id, sets: [{ kind: 'HD', item_id: h2.id, base: '', name_kh: 'TU-BS' }] }).n === 1 && get('docs', hd2.id).items[0].name_kh === 'TU-BS', sr);
T('phiếu đã giao giữ nguyên, phiếu nháp đổi theo', get('deliveries', g3.id).items[0].name_kh === '' && get('deliveries', g4.id).items[0].name_kh === 'TU-BS');
T('mở lưu lại phiếu đã giao: tên theo khách vẫn giữ như lúc giao', (() => { const g = get('deliveries', g3.id); A('save', { table: 'deliveries', force: true, rec: g.delivery, items: g.items.map(x => { const y = Object.assign({}, x); delete y.name_kh; return y; }) }); return get('deliveries', g3.id).items[0].name_kh === ''; })());
const pjb = A('save', { table: 'projects', rec: { name: 'DA b', customer_id: cu.id } }), qx = mkQ([VOI], { project_id: pjb.id }), dx = A('convertQuote', { quote_id: qx.id, type: 'HD' }).doc, ix = get('docs', dx.id).items; ix[0].name_kh = 'GIU'; save(dx, ix);
A('syncDocFromQuote', { quote_id: qx.id, doc_id: dx.id }); T('cập nhật HĐ theo báo giá (báo giá để trống): giữ tên theo khách của HĐ', get('docs', dx.id).items[0].name_kh === 'GIU');

console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

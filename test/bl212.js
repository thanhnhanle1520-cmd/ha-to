// Bản 212, phần dữ liệu: gộp hai bản của một báo giá (store.js), dấu nội dung, so hai bản, ghi bản đã chọn, chặn xóa chứng từ đang được tham chiếu.
const fs = require('fs'), vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-31T10:00:00+07:00') }), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };

console.log('1. Gộp báo giá theo trọn bản');
const src = fs.readFileSync(path.join(__dirname, '../store.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), c = {}; vm.createContext(c);
vm.runInContext(cut('  function rowSig', '  function mapRows') + cut('  function rowObj', '  /* QUOTE_CONF_END') + ';this.m3=quoteMerge3;this.qs=qSide', c);
const HQ = ['id', 'code', 'note', 'status', 'converted_to', 'updated_at', 'plan'], HI = ['id', 'quote_id', 'name', 'qty', 'updated_at'];
const S = (q, it) => c.qs({ q: [HQ, ['Q0', 'KHAC'], q], i: [HI, ['I0', 'Q0', 'Khác', 9]].concat(it), hq: HQ, hi: HI }, 'Q1');
const b = S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:00', ''], [['I1', 'Q1', 'Van', 1, '10:00'], ['I2', 'Q1', 'Vòi', 2, '10:00']]);
let r = c.m3(b, S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:05', ''], [['I1', 'Q1', 'Van', 5, '10:05'], ['I2', 'Q1', 'Vòi', 2, '10:05']]), S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:09', ''], [['I1', 'Q1', 'Van', 1, '10:09'], ['I2', 'Q1', 'Vòi', 7, '10:09']]));
T('hai bên sửa hai dòng khác nhau: hỏi, dùng trọn bản sửa sau (không trộn dòng)', r.conf && r.win === 'r' && r.it.map(x => x[3]).join() === '1,7', r);
r = c.m3(b, S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:20', ''], [['I1', 'Q1', 'Van', 5, '10:20'], ['I2', 'Q1', 'Vòi', 2, '10:20']]), S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:09', ''], [['I1', 'Q1', 'Van', 1, '10:09'], ['I2', 'Q1', 'Vòi', 7, '10:09']]));
T('máy này sửa sau: dùng bản máy này, vẫn hỏi', r.conf && r.win === 'l' && r.it.map(x => x[3]).join() === '5,2');
r = c.m3(b, S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:20', ''], [['I1', 'Q1', 'Van', 1, '10:20'], ['I2', 'Q1', 'Vòi', 2, '10:20']]), S(['Q1', 'BG', 'cũ', 'Nháp', '', '10:09', ''], [['I1', 'Q1', 'Van', 3, '10:09'], ['I2', 'Q1', 'Vòi', 2, '10:09']]));
T('máy này chỉ bấm Lưu lại, máy kia sửa thật: lấy máy kia, không hỏi', !r.conf && r.win === 'r' && r.it[0][3] === 3 && r.row[5] === '10:20', r);
r = c.m3(b, S(['Q1', 'BG', 'cũ', 'Nháp', 'PO2612-001', '10:20', ''], [['I1', 'Q1', 'Van', 1, '10:20'], ['I2', 'Q1', 'Vòi', 2, '10:20']]), S(['Q1', 'BG', 'mới', 'Đã gửi', '', '10:09', '{"pct":2}'], [['I1', 'Q1', 'Van', 1, '10:09'], ['I2', 'Q1', 'Vòi', 2, '10:09']]));
T('một máy chuyển PO, một máy sửa ghi chú: giữ cả hai, không hỏi', !r.conf && r.row[2] === 'mới' && r.row[4] === 'PO2612-001' && r.row[3] === 'Đã gửi' && r.row[6] === '{"pct":2}', r);
r = c.m3(b, S(['Q1', 'BG', 'x', 'Nháp', '', '10:20', ''], [['I1', 'Q1', 'Van', 1, 'a']]), S(['Q1', 'BG', 'x', 'Nháp', '', '10:09', ''], [['I1', 'Q1', 'Van', 1, 'b']]));
T('hai bên sửa giống nhau: không hỏi', !r.conf);

console.log('2. Dấu nội dung khi lưu');
const cu = A('save', { table: 'customers', rec: { name: 'Khách Mẫu' } }), pj = A('save', { table: 'projects', rec: { name: 'Dự án Mẫu', customer_id: cu.id } });
const L = [{ name: 'Van cổng', unit: 'Cái', qty: 2, price: 100000, cost: 70000 }, { name: 'Vòi', unit: 'Cuộn', qty: 3, price: 50000 }], G = id => A('get', { table: 'quotes', id });
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: L }).quote, g1 = G(q.id);
T('mở báo giá có rev, mở lại không đổi', g1.rev && G(q.id).rev === g1.rev);
const s1 = A('save', { table: 'quotes', rec: g1.quote, items: g1.items, rev: g1.rev }); T('lưu bình thường: không hỏi, trả rev mới khớp lần mở sau', !s1.quoteConf && s1.rev === G(q.id).rev);
A('save', { table: 'quotes', rec: Object.assign({}, g1.quote, { note: 'Máy B' }), items: g1.items.map((x, i) => i ? x : Object.assign({}, x, { qty: 9 })) });
let k = A('save', { table: 'quotes', rec: Object.assign({}, g1.quote, { note: 'Máy A' }), items: g1.items, rev: g1.rev });
T('nội dung đã đổi từ lúc mở: hỏi, chưa ghi gì', k.quoteConf && k.quoteConf.cur.quote.note === 'Máy B' && k.quoteConf.cur.items[0].qty === 9 && G(q.id).quote.note === 'Máy B', k);
const plan = A('quotePlanSave', { id: q.id, plan: { pct: 3 } }), g2 = G(q.id); T('đổi ô chỉnh Báo cáo báo giá: không tính là sửa báo giá', plan.ok && !A('save', { table: 'quotes', rec: g2.quote, items: g2.items, rev: k.quoteConf && g2.rev }).quoteConf);
k = A('save', { table: 'quotes', rec: Object.assign({}, g1.quote, { note: 'Máy A' }), items: g1.items, rev: g1.rev, rev_ok: 1 }); T('chọn lưu bản đang nhập: ghi', k.quote.note === 'Máy A' && G(q.id).items[0].qty === 2);
T('nơi khác gọi lưu không gửi rev: như cũ', !A('save', { table: 'quotes', rec: g1.quote, items: g1.items }).quoteConf);
const st = A('quoteStatus', { id: q.id, status: 'Đã gửi' }); T('đổi trạng thái trả rev trước và sau', st.rev0 !== st.rev && st.rev === G(q.id).rev);

console.log('3. So hai bản, ghi bản đã chọn');
const cur = G(q.id), a = { quote: cur.quote, items: cur.items }, o = { quote: Object.assign({}, cur.quote, { note: 'Khác', deliver_place: 'Kho Mẫu' }), items: [Object.assign({}, cur.items[0], { qty: 5, price: 120000 }), { name: 'Trụ', qty: 1, price: 900000 }] };
const d = A('quoteCmp', { a, b: o }); T('tổng tiền hai bản đúng công thức', d.a.total === 385000 && d.b.total === 1650000 && d.a.n === 2 && d.b.n === 2, d);
T('nêu đúng chỗ khác', d.head.map(x => x.f).join() === 'Địa điểm giao,Ghi chú' && JSON.stringify(d.lines.map(x => [x.name, x.only || x.d.map(y => y.f + ':' + y.a + '>' + y.b).join()])) === JSON.stringify([['Van cổng', 'Số lượng:2>5,Đơn giá:100000>120000'], ['Vòi', 'a'], ['Trụ', 'b']]), d);
const pk = A('quotePick', { side: o, label: 'bản máy kia' }), g3 = G(q.id); T('ghi trọn bản đã chọn, mã và bản sửa giữ nguyên, trả lại nội dung trước đó', g3.quote.note === 'Khác' && g3.items.map(x => x.name).join() === 'Van cổng,Trụ' && g3.quote.code === q.code && g3.items.every(x => x.id && x.quote_id === q.id) && pk.before.items.length === 2 && pk.rev === g3.rev, g3);
T('nhật ký có dòng Chọn bản', /Chọn bản/.test(JSON.stringify(vm.runInContext(`ss_().getSheetByName('AUDIT').getDataRange().getValues()`, E.ctx))));
T('ô chỉnh Báo cáo báo giá còn nguyên', JSON.stringify(vm.runInContext(`readTable_('QUOTES')[0].plan`, E.ctx)).includes('3'));
const cv = A('convertQuote', { quote_id: q.id, id: q.id, type: 'PO' }), g4 = G(q.id); T('báo giá đã thành PO: chọn bản khác vẫn giữ liên kết, dự án', (A('quotePick', { side: { quote: Object.assign({}, o.quote, { converted_to: '', project_id: 'P_sai' }), items: o.items } }), G(q.id).quote.converted_to) === g4.quote.converted_to && !!g4.quote.converted_to && G(q.id).quote.project_id === pj.id, cv);
T('bản rỗng, báo giá không còn: từ chối', !X('quotePick', { side: { quote: o.quote, items: [] } }).ok && /đã bị xóa/.test(X('quotePick', { side: { quote: { id: 'Q_khong_co' }, items: L } }).error));
const q9 = A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: L }).quote, g9 = G(q9.id); A('remove', { table: 'quotes', id: q9.id });
let ask = A('save', { table: 'quotes', rec: g9.quote, items: g9.items, rev: g9.rev }); T('đang sửa mà máy khác đã xóa báo giá: hỏi lưu thành báo giá mới', ask.askQ && ask.askQ.key === 'as_new', ask);
ask = A('save', { table: 'quotes', rec: g9.quote, items: g9.items, rev: g9.rev, as_new: 1 }); T('đồng ý: mã mới, id dòng mới', ask.quote.id !== q9.id && ask.quote.code !== q9.code && G(ask.quote.id).items.every(x => !g9.items.some(y => y.id === x.id)), ask);

console.log('4. Bài bắt buộc: xóa chứng từ đang được tham chiếu');
const doc = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, vat_pct: 10, doc_no: 'PO-MẪU', sign_date: '2026-12-31' }, items: L }).doc, di = A('get', { table: 'docs', id: doc.id }).items;
const no = (t, id, re, n) => { const x = X('remove', { table: t, id }); T(n, !x.ok && re.test(x.error), x); }, yes = (t, id, n) => { const x = X('remove', { table: t, id }); T(n, x.ok, x); };
const dl = A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-31', status: 'NHAP' }, items: [{ doc_id: doc.id, doc_item_id: di[0].id, name: di[0].name, unit: 'Cái', qty: 1 }] }).delivery;
no('docs', doc.id, /phiếu giao hàng/, 'PO đã có phiếu giao: không xóa'); T('PO và dòng hàng còn nguyên', A('get', { table: 'docs', id: doc.id }).items.length === 2);
A('remove', { table: 'deliveries', id: dl.id });
const pay = A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: doc.id, date: '2026-12-31', amount: 1000 }, pay_ok: 1 });
no('docs', doc.id, /tạm ứng\/thanh toán/, 'PO đã có khoản thu: không xóa'); A('remove', { table: 'payments', id: pay.id || (pay.rec || {}).id }); yes('docs', doc.id, 'gỡ hết tham chiếu: xóa được');
no('customers', cu.id, /đã có dự án/, 'khách đã có dự án: không xóa'); no('projects', pj.id, /đã có dữ liệu/, 'dự án đã có dữ liệu: không xóa');
const cvq = X('remove', { table: 'quotes', id: q.id }); T('báo giá đã thành văn bản: phải xác nhận riêng', !cvq.ok && /đã chuyển thành văn bản/.test(cvq.error), cvq);
console.log('5. Bài bắt buộc: token Google hết hạn (401)');
const mk = codes => { const g = { token: { v: 'cu', exp: 1 }, seen: [], signed: 0, logEv() { }, window: {}, fetch() { }, signIn() { if (!g.token.v) { g.token = { v: 'moi' + (++g.signed), exp: 1 }; } return Promise.resolve(); }, driveCall(f, u, o) { g.seen.push(o.headers.Authorization); const s = codes.shift(); return s === 200 ? Promise.resolve('ok') : Promise.reject(Object.assign(new Error('x'), { status: s })); } }; g.fetch.bind = () => g.fetch; vm.createContext(g); vm.runInContext(cut('    function f(url, opts, retry, o)', '    function rd(how)') + ';this.f=f', g); return g; };
(async () => {
  let g = mk([401, 200]); T('hết hạn: xin vé mới, gọi lại một lần bằng vé mới', await g.f('u') === 'ok' && g.seen.join() === 'Bearer cu,Bearer moi1');
  g = mk([401, 401, 200]); T('vé mới vẫn bị từ chối: báo lỗi, không lặp mãi', await g.f('u').then(() => 0, e => e.status) === 401 && g.seen.length === 2);
  g = mk([403]); T('bị từ chối quyền ghi: không xin vé lại', await g.f('u').then(() => 0, e => e.status) === 403 && g.seen.length === 1 && !g.signed);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
})();

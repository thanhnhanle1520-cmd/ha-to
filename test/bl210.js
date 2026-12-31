// Bản 210: Dashboard điều hành, phần số (dashWork_): trạng thái đơn, đơn tắc + lý do, việc đến hạn, tiền sắp đến hạn, dự án giảm lãi, ngưỡng ở Cấu hình.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-31T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const D = n => new Date(Date.UTC(2026, 11, 31) + n * 864e5).toISOString().slice(0, 10);
F(`function aged_(tb,id,d){const sh=ss_().getSheetByName(tb),n=sh.getLastRow(),cs=TABLES[tb];for(let i=2;i<=n;i++){if(id&&String(sh.getRange(i,1,1,1).getValues()[0][0])!==id)continue;['updated_at','created_at'].forEach(k=>{const c=cs.indexOf(k);if(c>=0)sh.getRange(i,c+1,1,1).setValues([[d]])})}bump_(tb);RT={}}`);      // upsert_ luôn ghi updated_at = bây giờ nên phải sửa thẳng ô
const old = (tb, id, n) => F(`aged_('${tb}','${id}','${D(-n)} 08:00:00');1`);
const W = p => A('dashReport', Object.assign({ part: 'work' }, p || {})), st = (d, id) => (d.orders.rows.find(r => r.id === id) || {}).st, stuck = (d, id) => d.stuck.find(r => r.id === id);
const ca = A('save', { table: 'customers', rec: { name: 'Khách Mẫu A' } }), cb = A('save', { table: 'customers', rec: { name: 'Khách Mẫu B' } }), ncc = A('supplierSave', { rec: { name: 'NCC Mẫu' } });
const PJ = (n, c) => A('save', { table: 'projects', rec: { name: n, customer_id: (c || ca).id, status: 'Đang thực hiện' } });
const L = () => [{ name: 'Cuộn vòi D50', unit: 'Cuộn', qty: 100, price: 500000, cost: '', cost_list: 400000 }, { name: 'Lăng phun', unit: 'Cái', qty: 10, price: 100000, cost: '', cost_list: 80000 }];
const DOC = (pj, o, its) => { const d = A('save', { table: 'docs', rec: Object.assign({ type: 'PO', project_id: pj.id, sign_date: D(-20), vat_pct: 10 }, o || {}), items: its || L() }).doc; d.items = A('get', { table: 'docs', id: d.id }).items; return d; };
const PU = (pj, d, k, qty, price, eta, st2) => { const p = A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: D(-18), eta: eta || '', vat_pct: 10, status: st2 || 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: d.id, doc_item_id: d.items[k].id, name: d.items[k].name, unit: d.items[k].unit, qty, price }] }); const r = p.purchase || p; r.items = F(`readTable_('PURCHASE_ITEMS')`).filter(x => x.purchase_id === r.id); return r; };
const RC = (p, qty) => A('receiptSave', { rec: { purchase_id: p.id, date: D(-10) }, items: [{ purchase_item_id: p.items[0].id, qty }] });
const GH = (pj, d, ns, date, s) => { const r = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date, status: s }, items: ns.map((q, i) => ({ doc_id: d.id, doc_item_id: d.items[i].id, name: d.items[i].name, unit: d.items[i].unit, qty: q })).filter(x => x.qty) }); return r.delivery; };

console.log('— 0. Chưa có gì');
let d = W(); T('không có đơn, việc, tiền: trả về rỗng, không lỗi', d.orders.n === 0 && !d.stuck.length && !d.tasks.length && !d.money.length && !d.margin.rows.length, d);
T('ngưỡng mặc định 3 / 5 / 15 / 3', d.lim.task_days === 3 && d.lim.stuck_days === 5 && d.lim.money_days === 15 && d.lim.margin_drop === 3, d.lim);

console.log('— 1. Trạng thái đơn hàng');
const p1 = PJ('Dự án 1'), o1 = DOC(p1); d = W();
T('PO mới, chưa đặt mua: Đang mua hàng, còn lại = giá trị PO', st(d, o1.id) === 'mua' && d.orders.left === 51000000, d.orders);
T('vừa sửa hôm nay: không tính là tắc', !stuck(d, o1.id));
old('DOCS', o1.id, 5); T('5 ngày không đổi: chưa tắc (quá 5 ngày mới tính)', !stuck(W(), o1.id));
old('DOCS', o1.id, 6); d = W(); T('6 ngày không đổi, 2 dòng chưa đặt → tắc ở Mua hàng', (stuck(d, o1.id) || {}).at === 'Mua hàng' && stuck(d, o1.id).why === '2 dòng chưa đặt' && stuck(d, o1.id).page === 'purchases', d.stuck);
const u1 = PU(p1, o1, 0, 100, 400000, D(-3)), u2 = PU(p1, o1, 1, 10, 80000, D(-3)); T('vừa đặt hàng: hết tắc', !stuck(W(), o1.id));
RC(u1, 52); [u1, u2].forEach(u => old('PURCHASES', u.id, 8)); old('RECEIPTS', '', 8);
d = W(); T('NCC quá hẹn: nêu tên hàng, số thiếu, ngày hẹn, số dòng khác', stuck(d, o1.id) && stuck(d, o1.id).why === 'Cuộn vòi D50 thiếu 48, NCC hẹn 28/12 (và 1 dòng khác)' && stuck(d, o1.id).ref === u1.id, d.stuck);
F(`readTable_('PURCHASES').forEach(x=>upsert_('PURCHASES',Object.assign({},x,{eta:'${D(4)}'})))`); old('PURCHASES', '', 8); T('NCC hẹn ngày còn ở phía trước: không tắc', !stuck(W(), o1.id), W().stuck);
F(`readTable_('PURCHASES').forEach(x=>upsert_('PURCHASES',Object.assign({},x,{eta:''})))`); old('PURCHASES', '', 8); d = W(); T('chưa có ngày NCC hẹn: tắc, nói rõ', /chưa có ngày NCC hẹn/.test((stuck(d, o1.id) || {}).why), d.stuck);
RC(u1, 48); RC(u2, 10); old('RECEIPTS', '', 8); [u1, u2].forEach(u => old('PURCHASES', u.id, 8)); d = W();
T('hàng về đủ: Đang giao, tắc vì chưa hẹn ngày giao', st(d, o1.id) === 'giao' && (stuck(d, o1.id) || {}).why === 'Hàng đã về, chưa hẹn ngày giao' && stuck(d, o1.id).at === 'Giao hàng', [st(d, o1.id), d.stuck]);
const g1 = GH(p1, o1, [100, 10], D(-2), 'NHAP'); old('DELIVERIES', g1.id, 9); d = W(); T('phiếu giao quá hẹn chưa giao: tắc, mở đúng phiếu', stuck(d, o1.id) && stuck(d, o1.id).why === g1.code + ' hẹn 29/12, chưa giao' && stuck(d, o1.id).ref === g1.id, d.stuck);
F(`(()=>{const x=readTable_('DELIVERIES').find(t=>t.id==='${g1.id}');upsert_('DELIVERIES',Object.assign({},x,{date:'${D(2)}'}))})()`); old('DELIVERIES', g1.id, 9); T('phiếu giao hẹn ngày tới: không tắc', !stuck(W(), o1.id));
F(`(()=>{const x=readTable_('DELIVERIES').find(t=>t.id==='${g1.id}');upsert_('DELIVERIES',Object.assign({},x,{date:'${D(-2)}',status:'DA_GIAO'}))})()`); d = W();
T('giao đủ, thiếu xuất xưởng và bảo hành: Giao đủ, chờ hồ sơ', st(d, o1.id) === 'hs' && d.orders.rows.find(r => r.id === o1.id).why === 'Thiếu xuất xưởng, bảo hành' && d.orders.left === 0 && d.orders.st.hs.v === 51000000, d.orders);
T('giao đủ thì không còn tính tắc', !stuck(d, o1.id));
A('save', { table: 'certs', rec: { project_id: p1.id, doc_id: o1.id, delivery_id: g1.id, issue_date: D(0), items: [{ name: 'Cuộn vòi D50', qty: 100, unit: 'Cuộn', params: [] }] } });
T('đã có xuất xưởng: chỉ còn thiếu bảo hành', W().orders.rows.find(r => r.id === o1.id).why === 'Thiếu bảo hành');
A('save', { table: 'warranties', rec: { project_id: p1.id, doc_id: o1.id, delivery_id: g1.id, start_date: D(0), months: 12, items: [{ name: 'Cuộn vòi D50', qty: 100, unit: 'Cuộn' }] } });
T('đủ hồ sơ: đơn xong, không còn trong danh sách', !st(W(), o1.id), W().orders);

console.log('— 2. Chờ ký, HĐ có PO, giao một phần');
const p2 = PJ('Dự án 2', cb), q2 = A('save', { table: 'quotes', rec: { project_id: p2.id, vat_pct: 10, status: 'Đã gửi' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 2000000, cost: 1500000 }] }).quote;
const cv = A('convertQuote', { quote_id: q2.id, type: 'HD', tasks: [{ k: 'sign', title: 'Gửi hợp đồng cho khách ký', type: 'Hợp đồng / PO', end_date: D(1) }, { k: 'deliv', title: 'Hẹn ngày giao đợt đầu', type: 'Giao hàng', end_date: D(6) }] });
const h2 = F(`RT={};readTable_('DOCS')`).filter(x => x.project_id === p2.id)[0], t2 = F(`RT={};readTable_('TASKS')`).find(x => /cho khách ký/.test(x.title));
d = W(); T('HĐ từ báo giá, việc gửi ký còn mở: Chờ ký', h2 && st(d, h2.id) === 'ky' && d.orders.st.ky.v === 20000000, [h2, d.orders]);
A('taskSave', { rec: { id: t2.id, title: t2.title, type: t2.type, end_date: D(2), status: 'Đang làm' } }); T('sửa, dời hạn việc: đơn vẫn Chờ ký', st(W(), h2.id) === 'ky');
old('DOCS', h2.id, 9); d = W(); T('quá 5 ngày chưa ký: tắc ở Chờ ký', (stuck(d, h2.id) || {}).why === 'Khách chưa ký hợp đồng', d.stuck);
A('taskDone', { id: t2.id }); T('xong việc gửi ký: sang Đang mua hàng', st(W(), h2.id) === 'mua');
const it2 = A('get', { table: 'docs', id: h2.id }).items, po2 = A('save', { table: 'docs', rec: { type: 'PO', project_id: p2.id, parent_id: h2.id, sign_date: D(-1), vat_pct: 10 }, items: [Object.assign({}, it2[0], { id: '', qty: 4 })] }).doc; d = W();
T('HĐ có PO: gộp 1 đơn, tính theo tổng PO', d.orders.rows.length === 1 && st(d, h2.id) === 'mua' && d.orders.left === 8000000, d.orders);
po2.items = A('get', { table: 'docs', id: po2.id }).items; GH(p2, po2, [1], D(-1), 'DA_GIAO'); d = W(); T('giao một phần: Đang giao, còn lại 6.000.000', st(d, h2.id) === 'giao' && d.orders.left === 6000000, d.orders);
h2.items = it2; const u3 = PU(p2, h2, 0, 10, 1500000, D(-4)); old('DOCS', h2.id, 9); old('DOCS', po2.id, 9); old('PURCHASES', u3.id, 9); old('DELIVERIES', '', 9); d = W();
T('hàng đặt theo dòng HĐ vẫn tính cho PO: không báo "chưa đặt"', stuck(d, h2.id) && !/chưa đặt/.test(stuck(d, h2.id).why) && /NCC hẹn 27\/12/.test(stuck(d, h2.id).why), d.stuck);

console.log('— 3. Lọc, dự án đã hủy');
T('lọc theo khách: chỉ còn đơn của khách đó', W({ customer_id: ca.id }).orders.n === 0 && W({ customer_id: cb.id }).orders.n === 1);
T('lọc theo dự án', W({ project_id: p1.id }).orders.n === 0 && W({ project_id: p2.id }).orders.n === 1);
F(`(()=>{const x=readTable_('PROJECTS').find(t=>t.id==='${p2.id}');upsert_('PROJECTS',Object.assign({},x,{status:'Hủy'}))})()`); T('dự án Hủy: không tính', W().orders.n === 0);

console.log('— 4. Việc đến hạn, trễ hạn');
const TK = (t, n, o) => A('taskSave', { rec: Object.assign({ title: t, start_date: D(-10), end_date: D(n), project_id: p1.id }, o || {}) });
TK('Trễ 2', -2); TK('Hôm nay', 0); TK('Còn 3', 3); TK('Còn 4', 4); TK('Xong rồi', -1, { status: 'Xong' }); d = W();
T('gồm việc trễ, hôm nay, trong 3 ngày; bỏ việc xong và việc xa', d.tasks.map(t => t.title).filter(t => /^(Trễ|Hôm|Còn|Xong)/.test(t)).join() === 'Trễ 2,Hôm nay,Còn 3' && d.tasks.find(t => t.title === 'Trễ 2').gap === -2, d.tasks);

console.log('— 5. Tiền sắp đến hạn');
const p5 = PJ('Dự án 5'), o5 = DOC(p5, { terms: [{ name: 'Đợt 1', pct: 30, base: 'sign', days: 30 }, { name: 'Đợt 2', pct: 40, base: 'sign', days: 60 }, { name: 'Đợt 3', pct: 30, base: 'sign', days: 10 }] }); const PP = A('payPlan', {}).rows; d = W();
T('chỉ khoản có hạn trong 15 ngày hoặc đã trễ, số khớp Kế hoạch thu tiền', d.money.length === 2 && d.money[0].gap === -10 && d.money[1].gap === 10 && d.money.reduce((a, r) => a + r.left, 0) === PP.filter(r => r.due_date && r.due_date <= D(15)).reduce((a, r) => a + r.left, 0), [d.money, PP.map(r => [r.due_date, r.left])]);

console.log('— 6. Dự án giảm lãi');
const p6 = PJ('Dự án 6'), o6 = DOC(p6), m = () => W().margin.rows.find(r => r.pid === p6.id); T('chưa mua: lãi như dự kiến', !m());
PU(p6, o6, 0, 100, 410000); T('giá mua tăng ít (dưới 3 điểm %): chưa báo', !m(), m());
const p7 = PJ('Dự án 7'), o7 = DOC(p7); PU(p7, o7, 0, 100, 440000); let r7 = W().margin.rows.find(r => r.pid === p7.id);
T('giá mua 400.000 → 440.000: 20% còn 12,2%, nêu đúng mặt hàng', r7 && Math.abs(r7.plan - (51e6 - 40.8e6) / 51e6) < 1e-9 && Math.abs(r7.now - (51e6 - 44.8e6) / 51e6) < 1e-9 && r7.why === 'Giá mua Cuộn vòi D50 tăng' && r7.add === 4000000, r7);
const c6 = A('save', { table: 'costs', rec: { project_id: p6.id, doc_id: o6.id, date: D(0), type: 'Vận chuyển', amount: 3000000, payer: 'HATO' } }); T('chi phí phát sinh lớn hơn phần giá mua tăng: nêu loại chi phí', m() && m().why === 'Phát sinh vận chuyển', m());
const p8 = PJ('Dự án 8'), o8 = DOC(p8, {}, [{ name: 'Hàng chưa có giá mua', unit: 'Cái', qty: 1, price: 1000000 }]); T('dự án còn hàng thiếu giá mua: không so, đếm riêng', W().margin.n_miss >= 1 && !W().margin.rows.some(r => r.pid === p8.id));
const p9 = PJ('Dự án 9'), q9 = A('save', { table: 'quotes', rec: { project_id: p9.id, vat_pct: 10, status: 'Đã gửi', plan: { costs: [{ t: 'Vận chuyển', v: 5000000 }] } }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 5000000, cost: 4000000 }] }).quote; F(`(()=>{const x=readTable_('QUOTES').find(t=>t.id==='${q9.id}');upsert_('QUOTES',Object.assign({},x,{plan:{costs:[{t:'Vận chuyển',v:5000000}]}}))})()`); A('convertQuote', { quote_id: q9.id, type: 'PO' });
A('save', { table: 'costs', rec: { project_id: p9.id, date: D(0), type: 'Vận chuyển', amount: 5000000, payer: 'HATO' } }); T('chi phí đã tính trong báo giá: không coi là phát sinh', !W().margin.rows.some(r => r.pid === p9.id), W().margin);
A('save', { table: 'costs', rec: { project_id: p9.id, date: D(0), type: 'Vận chuyển', amount: 2000000, payer: 'HATO' } }); const r9 = W().margin.rows.find(r => r.pid === p9.id); T('vượt chi phí đã tính 2.000.000: báo, 10% còn 6%', r9 && Math.abs(r9.plan - 0.1) < 1e-9 && Math.abs(r9.now - 0.06) < 1e-9 && r9.add === 2000000, r9);

console.log('— 7. Ngưỡng ở Cấu hình');
T('lưu ngưỡng mới dùng ngay', A('saveConfig', { cfg: { dash_task_days: '4', dash_stuck_days: '20', dash_money_days: '40', dash_margin_drop: '4,5' } }) && W().lim.margin_drop === 4.5 && W().tasks.some(t => t.title === 'Còn 4') && W().money.length === 3, W().lim);
for (const [k, v] of [['dash_stuck_days', '0'], ['dash_task_days', 'abc'], ['dash_money_days', ''], ['dash_task_days', '1,5'], ['dash_margin_drop', '-3']]) { const r = X('saveConfig', { cfg: { [k]: v } }); T('từ chối ' + k + ' = "' + v + '"', !r.ok && /phải là số/.test(r.error), r); }
F(`upsert_('CONFIG',{key:'dash_stuck_days',value:'hỏng'})`); T('giá trị hỏng trong dữ liệu: dùng mặc định 5', W().lim.stuck_days === 5);
T('lưu cấu hình khác không đụng ngưỡng', A('saveConfig', { cfg: { hotline: '1' } }) && W().lim.margin_drop === 4.5);

console.log('— 8. Chỉ đọc, tab cũ như trước');
const cnt = () => F(`JSON.stringify(['DOCS','TASKS','DELIVERIES','PURCHASES','PAYMENTS'].map(t=>readTable_(t)))`), b4 = cnt(); W(); T('mở Dashboard không ghi gì', cnt() === b4);
const gr = A('dashReport', { mode: 'year', at: D(0) }); T('gọi không ghi part: vẫn là Tăng trưởng', gr.months && gr.months.length === 12 && gr.quarters.length === 4);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);

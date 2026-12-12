// Bản 106: số chứng từ (Loại + YYMM + STT) theo NGÀY của chứng từ; sửa ngày sang tháng khác → hỏi đổi số (recode yes / no); không cấp trùng, số cũ không cấp lại.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-12T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), X = (a, p) => E.X.api(a, p), A = (a, p) => { const r = X(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách GT 106' } });
const pj = A('save', { table: 'projects', rec: { name: 'Dự án GT 106', customer_id: cu.id, status: 'Đang thực hiện' } });
const L = [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 200000 }, { name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 1500000 }];

console.log('— 1. Chứng từ mới: tháng trong số theo ngày chứng từ (hôm nay 12/12/2026)');
const q1 = A('save', { table: 'quotes', rec: { project_id: pj.id, date: '2026-11-28', vat_pct: 10 }, items: L }).quote;
T('báo giá ngày 28/11 → BG2611-…', /^BG2611-\d{3}$/.test(q1.code), q1.code);
const q0 = A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: L }).quote;
T('báo giá không ghi ngày → tháng hiện tại BG2612-…', /^BG2612-\d{3}$/.test(q0.code), q0.code);
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, sign_date: '2027-01-05', vat_pct: 10 }, items: L }).doc;
T('HĐ ký 05/01/2027 → HD2701-001', hd.code === 'HD2701-001', hd.code);
const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, sign_date: '2026-12-01', vat_pct: 10 }, items: L }).doc;
T('PO ký 01/12 → PO2612-001', po.code === 'PO2612-001', po.code);
const its = A('get', { table: 'docs', id: po.id }).items;
const dlR = (date, extra) => Object.assign({ table: 'deliveries', force: true, rec: { project_id: pj.id, date, status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 2 }] }, extra || {});
const dl = A('save', dlR('2026-12-12')).delivery;
T('phiếu giao 12/12 → GH2612-001', dl.code === 'GH2612-001', dl.code);

console.log('— 2. Sửa ngày sang tháng khác: hỏi trước, chưa lưu gì');
const cert = A('save', { table: 'certs', rec: { project_id: pj.id, doc_id: po.id, delivery_id: dl.id, issue_date: '2026-12-12', items: [{ name: 'Bình bột 4kg', qty: 2, unit: 'Bình', params: [] }] } });
const cid = (cert.cert || cert).id, ccode = (cert.cert || cert).code;
T('chứng nhận xuất xưởng theo số phiếu giao: XX2612-001', ccode === 'XX2612-001', ccode);
const ask = A('save', Object.assign(dlR('2027-01-03'), { rec: { id: dl.id, project_id: pj.id, date: '2027-01-03', status: 'NHAP' } }));
T('trả về câu hỏi đổi số (từ 12/2026 sang 01/2027)', ask.askRecode && ask.askRecode.old === 'GH2612-001' && ask.askRecode.month === '01/2027' && ask.askRecode.from === '12/2026', ask);
let g = A('get', { table: 'deliveries', id: dl.id }); g = g.delivery || g;
T('chưa lưu: ngày và số giữ nguyên', g.date === '2026-12-12' && g.code === 'GH2612-001', [g.date, g.code]);

console.log('— 3. Chọn "Đổi số"');
const r3 = X('save', Object.assign(dlR('2027-01-03'), { rec: { id: dl.id, project_id: pj.id, date: '2027-01-03', status: 'NHAP' }, recode: 'yes' }));
g = A('get', { table: 'deliveries', id: dl.id }); g = g.delivery || g;
T('đổi thành GH2701-001, ngày 03/01/2027', g.code === 'GH2701-001' && g.date === '2027-01-03', [g.code, g.date]);
T('báo cho người dùng: "Đã đổi số GH2612-001 → GH2701-001"', (r3.notes || []).some(n => /Đã đổi số GH2612-001 → GH2701-001/.test(n)), r3.notes);
T('dòng hàng phiếu giao còn nguyên', (A('get', { table: 'deliveries', id: dl.id }).items || []).length === 1);
const c2 = F('readTable_')('CERTS').find(x => x.id === cid);
T('chứng nhận xuất xưởng đổi theo: XX2701-001 (số lô theo)', c2.code === 'XX2701-001' && c2.lot === 'XX2701-001', [c2.code, c2.lot]);
const dl2 = A('save', dlR('2026-12-15')).delivery;
T('phiếu giao mới tháng 12 → GH2612-002 (số cũ 001 không cấp lại)', dl2.code === 'GH2612-002', dl2.code);

console.log('— 4. Chọn "Giữ số cũ"');
const rq = A('save', { table: 'quotes', rec: { id: q1.id, project_id: pj.id, date: '2026-12-02', vat_pct: 10 }, items: L });
T('báo giá 11 → 12: hỏi', !!rq.askRecode, rq);
A('save', { table: 'quotes', rec: { id: q1.id, project_id: pj.id, date: '2026-12-02', vat_pct: 10 }, items: L, recode: 'no' });
let qq = F('readTable_')('QUOTES').find(x => x.id === q1.id);
T('giữ số cũ, ngày đã đổi', qq.code === q1.code && qq.date === '2026-12-02', [qq.code, qq.date]);
const rq2 = A('save', { table: 'quotes', rec: { id: q1.id, project_id: pj.id, date: '2026-12-03', vat_pct: 10 }, items: L });
T('lưu lại lần sau (cùng tháng): không hỏi lại', !rq2.askRecode && rq2.quote, rq2);

console.log('— 5. Không hỏi');
const rs = A('save', { table: 'docs', rec: { id: po.id, type: 'PO', project_id: pj.id, sign_date: '2026-12-20', vat_pct: 10 }, items: its });
T('đổi ngày trong cùng tháng: không hỏi, giữ PO2612-001', !rs.askRecode && F('readTable_')('DOCS').find(x => x.id === po.id).code === 'PO2612-001');
const rv = A('reviseQuote', { id: q0.id }); const qv = rv.quote || rv;
const rr = A('save', { table: 'quotes', rec: { id: qv.id, project_id: pj.id, date: '2027-02-01', vat_pct: 10 }, items: L });
T('báo giá đã có bản sửa (.R1): không đổi số, giữ chuỗi', !rr.askRecode && F('readTable_')('QUOTES').find(x => x.id === qv.id).code === q0.code, rr.askRecode);
const rq0 = A('save', { table: 'quotes', rec: { id: q0.id, project_id: pj.id, date: '2027-02-01', vat_pct: 10 }, items: L });
T('bản đầu của báo giá có bản sửa: cũng không đổi số', !rq0.askRecode);
// mã kiểu cũ BG-2026-…
const qo = A('save', { table: 'quotes', rec: { project_id: pj.id, date: '2026-12-05', vat_pct: 10 }, items: L }).quote;
F(`(()=>{const t=readTable_('QUOTES').find(x=>x.id===${JSON.stringify(qo.id)});upsert_('QUOTES',Object.assign({},t,{code:'BG-2026-099'}));return 1})()`);
const ro = A('save', { table: 'quotes', rec: { id: qo.id, project_id: pj.id, date: '2027-03-01', vat_pct: 10 }, items: L });
T('mã kiểu cũ BG-2026-099: không hỏi, giữ nguyên', !ro.askRecode && F('readTable_')('QUOTES').find(x => x.id === qo.id).code === 'BG-2026-099');

console.log('— 6. Các loại khác');
const ncc = A('supplierSave', { rec: { name: 'NCC 106' } });
const pu = A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-11-30', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: po.id, doc_item_id: its[0].id, name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 100000 }] });
const puc = (pu.purchase || pu).code; T('đơn mua đặt 30/11 → DM2611-…', /^DM2611-\d{3}$/.test(puc), puc);
const pid = (pu.purchase || pu).id, pis = F('readTable_')('PURCHASE_ITEMS').filter(x => x.purchase_id === pid);
const ap = A('purchaseSave', { rec: { id: pid, supplier_id: ncc.id, order_date: '2026-12-01', vat_pct: 10, status: 'DA_DAT' }, items: pis.map(x => ({ id: x.id, project_id: pj.id, doc_id: po.id, doc_item_id: its[0].id, name: x.name, unit: x.unit, qty: x.qty, price: x.price })) });
T('đơn mua sang tháng 12: hỏi', !!ap.askRecode, ap);
const rc = A('receiptSave', { rec: { purchase_id: pid, date: '2027-01-02' }, items: [{ purchase_item_id: pis[0].id, qty: 5 }] });
const rcc = (rc.receipt || rc).code; T('hàng về 02/01/2027 → NH2701-…', /^NH2701-\d{3}$/.test(rcc), rcc);
const ad = A('save', { table: 'advances', rec: { project_id: pj.id, doc_id: po.id, date: '2026-10-10', amount: 1000000 } });
T('tạm ứng ngày 10/10 → TU2610-…', /^TU2610-\d{3}$/.test((ad.advance || ad).code), ad.code);
console.log(ok + ' đạt, ' + bad + ' lỗi');
process.exit(bad ? 1 : 0);

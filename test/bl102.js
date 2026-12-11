// Bản 102: báo cáo dự án A4 chi tiết (1 dự án): văn bản, tiến độ giao (không giao bản 98), thanh toán + bảo lãnh, lãi cây (bản 99), việc còn tồn.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-11T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Công ty A4' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Nhà máy A4', customer_id: cu.id, status: 'Đang thực hiện' } }).data;
const items = [{ name: 'Tủ chữa cháy', unit: 'Bộ', qty: 10, price: 1000000, cost: 600000 }, { name: 'Bình bột 4kg', unit: 'Bình', qty: 5, price: 200000, cost: 150000 }, { name: 'Van góc', unit: 'Cái', qty: 2, price: 400000, cost: 500000 }];
const hdR = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-11-20', doc_no: '15/2026/HĐ', terms: [{ name: 'Tạm ứng', pct: 30, days: 7, base: 'sign', remind: 5 }, { name: 'Còn lại', pct: 70, days: 30, base: 'deliv' }] }, items });
if (!hdR.ok) console.log(hdR.error);
const hd = hdR.data.doc, its = A('get', { table: 'docs', id: hd.id }).data.items;
A('docItemSkip', { id: its[1].id, skip_qty: 5, skip_reason: 'Khách không mua' });
A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bộ', qty: 4 }] });
A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-08', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bộ', qty: 2 }] });
A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: '2026-12-05', type: 'Vận chuyển', amount: 300000, payer: 'HATO' } });
A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, date: '2026-11-25', amount: 1000000, term_index: 1, note: 'Tạm ứng một phần' } });
A('save', { table: 'guarantees', rec: { project_id: pj.id, doc_id: hd.id, kind: 'THHD', no: 'BL-01', bank: 'VCB', amount: 1000000, start_date: '2026-11-20', end_date: '2026-12-20' } });
const tk = A('taskSave', { rec: { title: 'Gọi khách chốt lịch giao đợt 2', project_id: pj.id, start_date: '2026-12-01', end_date: '2026-12-09', status: 'Đang làm', type: 'Giao hàng' } });
if (!tk.ok) console.log('taskSave', tk.error);

console.log('— 1. projectReport 1 dự án có phần chi tiết; nhiều dự án thì không');
const r = A('projectReport', { ids: [pj.id] }), b = r.data[0], x = b.detail;
T('có detail', r.ok && !!x, r);
const pj2 = A('save', { table: 'projects', rec: { name: 'Kho B', customer_id: cu.id } }).data;
T('2 dự án → không có detail (giữ mẫu bảng gộp)', A('projectReport', { ids: [pj.id, pj2.id] }).data.every(o => !o.detail));

console.log('— 2. Văn bản + dòng hàng');
T('1 HĐ: số 15/2026/HĐ, giá trị có VAT 12.980.000 (ký, gồm cả dòng không giao), đã thu 1.000.000', x.docs.length === 1 && x.docs[0].doc_no === '15/2026/HĐ' && x.docs[0].total === 12980000 && x.docs[0].got === 1000000, x.docs);
const L = x.lines;
T('dòng 1: SL 10, đã giao 4 (phiếu nháp không tính), còn 6', L[0].qty === 10 && L[0].delivered === 4 && L[0].left === 6, L[0]);
T('dòng 2: không giao 5 + lý do, còn 0', L[1].skip === 5 && L[1].skip_reason === 'Khách không mua' && L[1].left === 0, L[1]);
T('2 đợt giao: Đã giao + Trễ hẹn (nháp ngày đã qua)', x.deliveries.length === 2 && x.deliveries[0].status === 'Đã giao' && x.deliveries[1].status === 'Trễ hẹn' && x.deliveries[1].warn === 2, x.deliveries);

console.log('— 3. Thanh toán + bảo lãnh');
const t1 = x.pay[0], t2 = x.pay[1];
T('đợt Tạm ứng: hạn 27/11 (ký + 7), phải thu 30% = 3.894.000, đã thu 1.000.000, quá hạn 14 ngày', t1.due_date === '2026-11-27' && t1.due === 3894000 && t1.got === 1000000 && t1.left === 2894000 && t1.state === 'Quá hạn 14 ngày' && t1.warn === 2, t1);
T('đợt Còn lại theo giao đủ: chưa giao đủ → chưa có hạn', t2.due_date === '' && t2.state === 'Chưa có hạn' && !t2.warn, t2);
T('bảo lãnh THHD hết 20/12 → sắp hết hạn (nhắc 15 ngày)', x.guars.length === 1 && x.guars[0].state === 'Sắp hết hạn' && x.guars[0].warn === 1, x.guars);

console.log('— 4. Lãi cây (dùng lại profitByDoc_, cùng số với tab Lãi)');
const H0 = () => A('export', { kind: 'bcda', ids: pj.id, format: 'html' }).data.html;
const P = x.profit, tr = P.tree, row = lb => tr.find(t => t.label === lb);
T('Doanh thu dự kiến = giá trị thực hiện 10.800.000 (bỏ 5 bình không giao)', row('Doanh thu (giá trị thực hiện, chưa VAT)').plan === 10800000, tr[0]);
T('Giá vốn dự kiến 7.000.000, Chi phí khác 300.000 (Vận chuyển)', row('Giá vốn hàng bán').plan === 7000000 && row('Chi phí khác').plan === 300000 && row('Vận chuyển').plan === 300000, tr);
T('Lãi gộp dự kiến 3.500.000 = doanh thu − giá vốn − chi phí; trùng calcProject_.profit', row('Lãi gộp').plan === 3500000 && b.profit.profit === 3500000, row('Lãi gộp'));
T('Lãi gộp % = 32,41% trên doanh thu dự kiến', row('Lãi gộp').pct === 32.41, row('Lãi gộp'));
T('thẻ số dùng cùng % với cây (lãi / giá trị thực hiện)', H0().includes('Lãi gộp dự kiến · 32,41%'));
T('dòng lỗ: Van góc −200.000', P.loss.length === 1 && P.loss[0].name === 'Van góc' && P.loss[0].profit === -200000, P.loss);

console.log('— 5. Việc còn tồn');
T('việc của dự án chưa xong: trễ 2 ngày', x.tasks.length === 1 && x.tasks[0].left === 'Trễ 2 ngày' && x.tasks[0].warn === 2, x.tasks);

console.log('— 6. Mẫu A4 (PDF/HTML) + ẩn lãi + Excel');
const H = A('export', { kind: 'bcda', ids: pj.id, format: 'html' }).data.html, Hh = A('export', { kind: 'bcda', ids: pj.id, format: 'html', hide: 1 }).data.html;
T('có 5 mục: Hợp đồng / PO · Tiến độ · Thanh toán & bảo lãnh · Lãi gộp · Việc còn tồn', ['1. Hợp đồng / PO', '2. Tiến độ', '3. Thanh toán &amp; bảo lãnh', '4. Lãi gộp', '5. Việc còn tồn'].every(k => H.includes(k)), H.length);
T('dòng Doanh số có giá trị ký chưa VAT 11.800.000', /Doanh số: giá trị ký chưa VAT <b>11.800.000/.test(H));
T('có thẻ số, thanh %, dòng quá hạn tô đỏ, cột Không giao', /class="kp"/.test(H) && /class="bar"/.test(H) && /<tr class="w2">/.test(H) && /Không giao/.test(H));
T('việc tồn gồm thu tiền quá hạn + bảo lãnh sắp hết hạn + việc trễ', /Thu tiền .*Tạm ứng/.test(H) && /Bảo lãnh thực hiện HĐ số BL-01/.test(H) && /Gọi khách chốt lịch/.test(H));
T('ẩn lãi: không có Lãi gộp / Giá vốn / dòng lỗ, mục Việc còn tồn đánh số 4', !/Lãi gộp|Giá vốn|Dòng hàng lỗ/.test(Hh) && /4\. Việc còn tồn/.test(Hh));
T('tiêu đề ghi mã + tên dự án, khách hàng', H.includes(b.code + ' · Nhà máy A4') && H.includes('Công ty A4'));
const xl = A('exportXlsx', { kind: 'bcda', ids: pj.id }).data, rows = xl.sheets[0].rows.map(rr => rr.map(c => c && typeof c === 'object' ? c.v : c).join('|')).join('\n');
T('Excel có các phần Hợp đồng / PO, Giao hàng theo dòng, Thanh toán, Bảo lãnh, Lãi gộp (dạng cây), Công việc còn tồn', ['Hợp đồng / PO', 'Giao hàng theo dòng', 'Thanh toán', 'Bảo lãnh', 'Lãi gộp (dạng cây)', 'Công việc còn tồn'].every(k => rows.includes(k)), rows.slice(0, 400));
const xm = A('export', { kind: 'bcda', ids: pj.id + ',' + pj2.id, format: 'html' }).data.html;
T('nhiều dự án: giữ mẫu bảng gộp, tên chuẩn "Chi phí khác"', /<th>Dự án<\/th>/.test(xm) && /Chi phí khác/.test(xm) && !/Chi phí phát sinh/.test(xm));
console.log(ok + ' đạt, ' + bad + ' lỗi');
process.exit(bad ? 1 : 0);

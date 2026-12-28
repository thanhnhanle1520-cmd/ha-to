// Bản 202: Dashboard mới – số tháng = quý = năm = tổng khách; HĐ có PO tính theo PO; số các năm trước; mục tiêu năm; quyền xem lãi; in; Excel
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-28T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx);
const A = (a, p) => { const r = E.X.api(a, p || {}); if (!r.ok) throw new Error(a + ': ' + r.error); return JSON.parse(JSON.stringify(r.data)); }, err = (a, p) => { const r = E.X.api(a, p || {}); return r.ok ? '' : r.error; };
A('taskList', {});
const KH = n => A('save', { table: 'customers', rec: { name: n } }), PJ = (n, c) => A('save', { table: 'projects', rec: { name: n, customer_id: c.id, status: 'Đang thực hiện' } });
const L = (name, qty, price, cost) => ({ name, unit: 'Cái', qty, price, cost, cost_list: cost, disc_pct: 0 });
const DOC = (type, pj, date, items, x) => { const d = A('save', { table: 'docs', rec: Object.assign({ type, project_id: pj.id, sign_date: date, hd2: 'new', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, x), items }); const doc = d.doc || d; return { d: doc, its: A('get', { table: 'docs', id: doc.id }).items }; };
const DEL = (pj, date, D, q, st) => A('save', { table: 'deliveries', rec: { project_id: pj.id, date, status: st || 'DA_GIAO' }, items: [{ doc_id: D.d.id, doc_item_id: D.its[0].id, name: D.its[0].name, unit: 'Cái', qty: q }] });
const R = p => A('dashReport', Object.assign({ mode: 'year', at: '2026-12-28' }, p));

console.log('— 1. App chưa có dữ liệu');
{
  const d = R({ part: 'all' });
  T('không lỗi, mọi số bằng 0, không có kỳ trước', d.cur.signed === 0 && !d.cur.has && !d.prev.has && d.months.length === 12 && d.quarters.length === 4 && d.cust.rows.length === 0, d.cur);
  T('chưa có năm nào có tên khách → không báo khách mới', d.cur.isNew === null, d.cur.isNew);
  T('câu tóm tắt ghi chưa có số liệu', /chưa có số liệu/.test(F('dashSay_')(d).b));
  for (const k of ['months', 'quarters', 'years']) T('biểu đồ ' + k + ' rỗng không có NaN', !/NaN|Infinity/.test(F('dashChart_')(d, k, 'signed', 600, 200).svg));
}
const c1 = KH('Công ty Searefico'), c2 = KH('Công ty Minh Long'), c3 = KH('Công ty Đoàn Nhất');
const p1 = PJ('Grand Mercure', c1), p2 = PJ('Kho lạnh', c2), p3 = PJ('Nhà xưởng', c3), p4 = PJ('Chung cư', c1);
const o1 = DOC('HD', p1, '2025-03-10', [L('Bình bột', 10, 1000000, 600000)]); DEL(p1, '2025-04-02', o1, 10);
const h2 = DOC('HD', p2, '2026-02-05', [L('Đầu báo khói', 100, 1000000, 700000)]), po2 = DOC('PO', p2, '2026-05-06', [L('Đầu báo khói', 40, 1000000, 700000)], { parent_id: h2.d.id }); DEL(p2, '2026-06-01', po2, 30);
const po3 = DOC('PO', p3, '2026-08-20', [L('Van góc', 20, 500000, 300000)]); DEL(p3, '2026-11-10', po3, 5);
const h4 = DOC('HD', p4, '2026-12-01', [L('Tủ chữa cháy', 5, 2000000, 1500000)]);
A('save', { table: 'costs', rec: { project_id: p2.id, date: '2026-06-02', type: 'Vận chuyển', amount: 300000, payer: 'HATO' } });
const Q = (pj, date, st) => A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8, status: st, date, valid_days: 30 }, items: [L('Bình', 1, 1000000, 600000)] });
Q(p1, '2026-03-03', 'Đã gửi'); Q(p2, '2026-07-07', 'Không chốt'); Q(p2, '2026-07-08', 'Nháp');
const SUM = (l, k) => l.reduce((a, r) => a + r.cur[k], 0);
console.log('— 2. Tháng, quý, năm, khách cộng khớp nhau');
{
  const d = R({ part: 'all' });
  for (const k of ['signed', 'revenue', 'cogs', 'cost', 'profit', 'hd', 'po', 'pohd', 'sent', 'won']) T('12 tháng = 4 quý = cả năm: ' + k, SUM(d.months, k) === d.total.cur[k] && SUM(d.quarters, k) === d.total.cur[k] && d.cur[k] === d.total.cur[k], [SUM(d.months, k), SUM(d.quarters, k), d.cur[k]]);
  T('HĐ có PO: giá trị ký tính tổng PO 40tr, không cộng HĐ 100tr', d.cur.signed === 40000000 + 10000000 + 10000000, d.cur.signed);
  T('2 HĐ, 1 PO riêng, 1 PO thuộc HĐ', d.cur.hd === 2 && d.cur.po === 1 && d.cur.pohd === 1, d.cur);
  T('doanh thu theo ngày giao: T6 30tr, T11 2,5tr', d.months[5].cur.revenue === 30000000 && d.months[10].cur.revenue === 2500000, d.months.map(m => m.cur.revenue));
  T('lãi = doanh thu − giá vốn − chi phí', d.cur.profit === 32500000 - 21000000 - 1500000 - 300000, d.cur.profit);
  T('3 khách ký, 2 khách mới (khách đã ký năm 2025 không tính là mới)', d.cur.kh === 3 && d.cur.isNew === 2, d.cur);
  T('báo giá: 2 đã gửi, nháp không tính', d.cur.sent === 2 && d.cur.lost === 1, d.cur);
  const t = d.cust.total, s = f => d.cust.rows.reduce((a, r) => a + r[f], 0);
  T('tổng theo khách = tổng kỳ, không còn phần chưa chia', s('signed') === d.cur.signed && t.rest.signed === 0 && t.rest.hd === 0 && t.rest.revenue === 0 && t.rest.profit === 0, t.rest);
  T('Searefico năm trước 10tr, năm nay 10tr', d.cust.rows.find(r => r.id === c1.id).ly === 10000000 && d.cust.rows.find(r => r.id === c1.id).signed === 10000000, d.cust.rows);
  T('đã ký chưa giao = 10tr (PO2) + 7,5tr (PO3) + 10tr (HĐ4)', d.backlog.total === 27500000 && R({ part: 'ops' }).backlog.rows.length === 3, d.backlog);
  T('bảng năm có 2025 và 2026', d.years.map(y => y.y).join() === '2025,2026' && d.years[0].cur.signed === 10000000, d.years);
  const old = A('dashboard', { from: '2026-01-01', to: '2026-12-31' }).period.cur; T('khớp số Dashboard cũ cùng kỳ', old.signed === d.cur.signed && old.revenue === d.cur.revenue && old.profit === d.cur.profit, [old, d.cur]);
}
console.log('— 3. Kỳ xem và so sánh');
{
  let d = R({ mode: 'month', at: '2026-06-15' }); T('tháng 6: so tháng 5', d.period.label === 'Tháng 6/2026' && d.prev.from === '2026-05-01' && d.prev.to === '2026-05-31' && d.prev.signed === 40000000, d.period);
  d = R({ mode: 'quarter', at: '2026-05-15' }); T('quý 2 từ 01/04 đến 30/06, so quý 1', d.period.from === '2026-04-01' && d.period.to === '2026-06-30' && d.prev.from === '2026-01-01' && d.prev.to === '2026-03-31');
  d = R({ mode: 'custom', from: '2026-08-20', to: '2026-08-20' }); T('khoảng 1 ngày tính cả 2 đầu', d.cur.po === 1 && d.cur.signed === 10000000, d.cur);
  T('từ ngày sau đến ngày → báo tiếng Việt', /phải trước/.test(err('dashReport', { mode: 'custom', from: '2026-09-01', to: '2026-08-01' })));
  T('tháng 2 năm nhuận', R({ mode: 'month', at: '2024-02-10' }).period.to === '2024-02-29');
  d = R({ customer_id: c2.id, part: 'all' }); T('lọc khách Minh Long: 40tr, 1 HĐ, 1 khách', d.cur.signed === 40000000 && d.cur.hd === 1 && d.cur.kh === 1 && d.cust.rows.length === 1, d.cur);
  d = R({ project_id: p3.id }); T('lọc dự án: 10tr, 1 PO', d.cur.signed === 10000000 && d.cur.po === 1);
  const dt = E.clock.now; E.clock.now = new Date('2026-06-15T10:00:00+07:00'); A('oldStatsSave', { year: '2025', months: [{ month: 9, signed: 77000000 }] });
  d = R({ at: '2026-06-15' }); T('năm đang chạy giữa tháng 6: chỉ so 6 tháng đầu 2025', d.prev.to === '2025-06-30' && d.prev.signed === 10000000 && d.period.what === 'cùng kỳ 2025', d.prev);
  T('tháng 7 trở đi đánh dấu chưa tới', d.months[5].future === false && d.months[6].future === true);
  A('oldStatsSave', { year: '2025', months: [{ month: 9, signed: '' }] }); E.clock.now = dt;
}
console.log('— 4. Số các năm trước nhập tay');
{
  const rows = () => E.X.readTable_('OLD_STATS').length;
  A('oldStatsSave', { year: '2024', months: [{ month: 1, signed: 100000000, n_hd: 2, n_po: 1, revenue: 80000000, profit: 20000000 }, { month: 12, signed: 50000000, n_hd: 1 }], cust: [{ name: 'Công ty Đoàn Nhất', n_hd: 2, signed: 90000000 }, { name: 'Khách lẻ cũ', n_po: 1, signed: 20000000 }] });
  const n = rows(); let d = R({ at: '2024-05-05', part: 'all' });
  T('năm 2024 = tổng các tháng nhập tay', d.cur.signed === 150000000 && d.cur.hd === 3 && d.cur.po === 1 && d.cur.revenue === 80000000 && d.cur.profit === 20000000, d.cur);
  T('số khách 2024 lấy theo tên khách đã nhập', d.cur.kh === 2, d.cur.kh);
  T('phần chưa ghi theo khách = 150 − 110 = 40tr', d.cust.total.rest.signed === 40000000, d.cust.total.rest);
  A('oldStatsSave', { year: '2024', months: [{ month: 1, signed: 100000000, n_hd: 2, n_po: 1, revenue: 80000000, profit: 20000000 }, { month: 12, signed: 50000000, n_hd: 1 }], cust: [{ name: 'CÔNG TY ĐOÀN NHẤT', n_hd: 2, signed: 90000000 }, { name: 'khách lẻ  cũ', n_po: 1, signed: 20000000 }] });
  T('lưu lại lần 2 (gõ hoa thường, thừa khoảng trắng) không nhân đôi', rows() === n && R({ at: '2024-05-05' }).cur.signed === 150000000, rows());
  d = R({}); T('khách Đoàn Nhất có năm 2024 → 2026 không còn là khách mới', d.cur.isNew === 1, d.cur.isNew);
  T('khách nhập bằng tên khớp đúng mã khách trong app', E.X.readTable_('OLD_STATS').some(r => r.kind === 'K' && r.customer_id === c3.id));
  A('oldStatsSave', { year: '2025', months: [{ month: 3, signed: 999000000, n_hd: 9 }, { month: 5, signed: 5000000, n_hd: 1 }, { month: 0, signed: 888000000 }] }); d = R({ at: '2025-01-01' });
  T('tháng 3/2025 đã có chứng từ → không cộng số nhập; tháng 5 cộng thêm 5tr; số cả năm bị bỏ qua', d.cur.signed === 15000000 && d.cur.hd === 2 && d.months[2].cur.signed === 10000000, d.cur);
  T('12 tháng vẫn = cả năm', SUM(d.months, 'signed') === d.total.cur.signed && SUM(d.quarters, 'signed') === d.total.cur.signed);
  A('oldStatsSave', { year: '2023', months: [{ month: 0, signed: 70000000, n_kh: 12, n_hd: 8 }] }); d = R({ at: '2023-01-01' }); T('năm chỉ có số cả năm: 70tr, 12 khách, 8 HĐ', d.cur.signed === 70000000 && d.cur.kh === 12 && d.cur.hd === 8 && d.cur.isNew === null, d.cur);
  T('xem 1 quý của năm chỉ có số cả năm → chưa có số', !R({ mode: 'quarter', at: '2023-02-01' }).cur.has);
  A('oldStatsSave', { year: '2022', cust: [{ name: 'Công ty Minh Long', signed: 30000000, n_hd: 1 }] }); T('năm chỉ có số theo khách → tổng = cộng khách', R({ at: '2022-01-01' }).cur.signed === 30000000);
  A('oldStatsSave', { year: '2022', cust: [] }); T('bỏ khách khỏi bảng → số hết, dòng để trống (đồng bộ không hiện lại)', !R({ at: '2022-01-01' }).cur.has && E.X.readTable_('OLD_STATS').some(r => r.id === 'NK2022_' + c2.id));
  T('khách ghi 2 lần → báo lỗi', /ghi 2 dòng/.test(err('oldStatsSave', { year: '2024', cust: [{ name: 'A', signed: 1 }, { name: 'a', signed: 2 }] })));
  T('số âm → báo lỗi', /không được âm/.test(err('oldStatsSave', { year: '2024', months: [{ month: 2, signed: -5 }] })));
  T('lãi âm được phép', !err('oldStatsSave', { year: '2024', months: [{ month: 2, signed: 1000, revenue: 1000, profit: -5 }] }));
  T('chữ thay số → báo lỗi', /không phải là số/.test(err('oldStatsSave', { year: '2024', months: [{ month: 2, signed: 'abc' }] })));
  T('có số mà thiếu tên khách → báo lỗi', /chưa ghi tên khách/.test(err('oldStatsSave', { year: '2024', cust: [{ name: '', signed: 1 }] })));
  A('oldStatsSave', { year: '2026', target: 100000000 }); d = R({}); T('mục tiêu 2026 = 100tr', d.target === 100000000); T('đang lọc 1 khách thì không hiện mục tiêu', R({ customer_id: c1.id }).target === 0);
  A('oldStatsSave', { year: '2026', target: '' }); T('xóa mục tiêu', R({}).target === 0);
  A('oldStatsSave', { year: '2021', months: [{ month: 0, signed: 5000000, revenue: 5000000 }] }); d = R({ at: '2021-01-01' }); T('có doanh thu mà chưa nhập lãi → lãi để trống, không ghi 0', d.cur.profit === null, d.cur.profit);
  const g = A('oldStatsGet', { year: '2025' }); T('hộp nhập báo tháng nào đã có chứng từ', g.months[3].appS === true && g.months[5].appS === false && g.months[5].row.signed === 5000000, g.months[3]);
}
console.log('— 5. Tab Vận hành, quyền xem lãi');
{
  const d = R({ part: 'ops' }); T('nhóm hàng: chưa khớp Bảng giá gom 1 dòng, tổng = doanh thu', d.groups.total === d.cur.revenue && d.groups.rows.reduce((a, r) => a + r.value, 0) === d.cur.revenue, d.groups);
  T('tiền: chưa thu thì còn phải thu = giá trị đã giao gồm VAT', d.money.got === 0 && d.money.left > 0, d.money);
  A('save', { table: 'payments', rec: { project_id: p1.id, doc_id: o1.d.id, date: '2026-01-15', amount: 4000000 } }); const e = R({ part: 'ops' }); T('ghi thu 4tr → đã thu +4tr, còn phải thu −4tr', e.money.got === 4000000 && d.money.left - e.money.left === 4000000, [d.money, e.money]);
  const pv = F('PERMS').costs.view; F('PERMS').costs.view = []; const S = JSON.stringify(['growth', 'cust', 'ops'].map(x => R({ part: x }))), H = A('export', { kind: 'dash', format: 'html', mode: 'year', at: '2026-12-28' }).html, X = JSON.stringify(A('exportXlsx', { kind: 'dash', mode: 'year', at: '2026-12-28' })); F('PERMS').costs.view = pv;
  T('không có quyền giá vốn → số trả về, bản in, Excel không có lãi, giá vốn', !/"(profit|cogs|cost)":\d/.test(S) && !/Lãi gộp|% lãi/.test(H + X), S.match(/.{40}"(profit|cogs|cost)":\d.{30}/));
  A('oldStatsSave', { year: '2020', cust: [{ name: 'Công ty Mới Thêm', signed: 1000000, n_hd: 1 }] }); const c9 = KH('Công ty Mới Thêm'); T('khách nhập tay trước, tạo trong app sau → tự khớp mã khách', R({ at: '2020-01-01', part: 'cust' }).cust.rows[0].id === c9.id);
}
console.log('— 6. In A4, Excel, hình');
{
  const h = A('export', { kind: 'dash', format: 'html', mode: 'year', at: '2026-12-28' }); T('bản in đủ 12 tháng, 4 quý, cả năm', /Tháng 12</.test(h.html) && /Quý 4</.test(h.html) && /Cả năm 2026/.test(h.html) && !/undefined|NaN|null/.test(h.html.replace(/<style[\s\S]*?<\/style>/g, '')), h.html.match(/.{60}(undefined|NaN|null).{40}/));
  T('không có các khung đã bỏ', !/Cần để ý|khách lớn nhất|Cách đếm|chưa ký/.test(h.html));
  const x = A('exportXlsx', { kind: 'dash', mode: 'year', at: '2026-12-28' }); T('Excel có 3 trang', !!x.name && (x.sheets || []).length === 3, Object.keys(x));
  if (x.sheets) T('Excel: tổng cuối trang khách = tổng năm', x.sheets[2].rows[x.sheets[2].rows.length - 1][5].v === R({}).cur.signed);
  const V = F('dashPct_'), v = (a, b) => V({ v: a }, { has: 1, v: b }).t; T('% : +20,0% / −50,0% / gấp 5 lần / bằng / —', v(120, 100) === '▲ +20,0%' && v(50, 100) === '▼ −50,0%' && v(500, 100) === '▲ gấp 5 lần' && v(1, 1) === 'bằng' && V({ v: 1 }, { has: 0 }).t === '—', [v(120, 100), v(50, 100), v(500, 100)]);
}
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);

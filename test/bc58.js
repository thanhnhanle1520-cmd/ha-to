// Bản 58: Báo cáo dự án gửi sếp. Phần phân tích báo giá đã thay bằng Báo cáo báo giá ở bản 200, kiểm ở bl200.js
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const CODE = path.join(__dirname, '../src/Code.gs');
const E = makeEnv(CODE), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách Sếp' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Nhà xưởng B', customer_id: cu.id } }).data;
console.log('— 1. Báo cáo dự án (tiến độ, doanh số, lãi — ẩn được phần lãi)');
{
  const d = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-11-10' }, items: [{ name: 'Tủ chữa cháy', qty: 2, price: 1300000, cost: 1000000, unit: 'Cái' }, { name: 'Bình bột 4kg', qty: 10, price: 210000, cost: 200000, unit: 'Bình' }] });
  T('lập HĐ thử', d.ok, d);
  const r = A('projectReport', { ids: [pj.id] });
  T('lấy được báo cáo', r.ok && r.data.length === 1, r);
  const b = r.ok ? r.data[0] : {};
  T('doanh số: giá trị ký 4.700.000, có VAT 5.170.000, đã thu 0', b.sales && b.sales.value === 4700000 && b.sales.value_vat === 5170000 && b.sales.paid === 0, b.sales);
  T('tiến độ: % đã giao = 0, có đặt mua / hàng về / thông quan', b.progress && b.progress.delivered_pct === 0 && 'ordered_pct' in b.progress && 'received_pct' in b.progress && b.progress.customs, b.progress);
  T('lãi: giá vốn 4.000.000, lãi gộp dự kiến 700.000 = 14,89%', b.profit && b.profit.cost_goods === 4000000 && b.profit.profit === 700000 && b.profit.pct === 14.89, b.profit);
  const txt = F('projectReportText_')(r.data, false), txtH = F('projectReportText_')(r.data, true);
  T('tin Zalo ngắn (≤ 9 dòng cho 1 dự án) có tên dự án, giá trị ký, % giao', txt.split('\n').length <= 9 && /Nhà xưởng B/.test(txt) && /5\.170\.000/.test(txt) && /14,89%/.test(txt) && /Đã giao/.test(txt), txt);
  T('tin Zalo ẩn lãi: không có chữ Lãi', /Lãi/.test(txt) && !/Lãi/.test(txtH), txtH);
  const x = A('export', { kind: 'bcda', ids: pj.id, format: 'html' }), xh = A('export', { kind: 'bcda', ids: pj.id, format: 'html', hide: 1 });
  T('PDF báo cáo dự án: tiêu đề BÁO CÁO DỰ ÁN, có logo / đầu trang công ty', x.ok && /BÁO CÁO DỰ ÁN/.test(x.data.html) && /class="hd lh"|COMPANY|CÔNG TY/i.test(x.data.html), x.ok ? '' : x);
  T('PDF ẩn lãi: không có Lãi gộp / Giá vốn', xh.ok && !/Lãi gộp|Giá vốn/.test(xh.data.html) && /Lãi gộp/.test(x.data.html));
  const pj2 = A('save', { table: 'projects', rec: { name: 'Kho C', customer_id: cu.id } }).data;
  const xm = A('export', { kind: 'bcda', ids: pj.id + ',' + pj2.id, format: 'xls' });
  T('gộp nhiều dự án vào 1 file Excel', xm.ok && /\.xls$/.test(xm.data.name) && /BaoCao_DuAn/.test(xm.data.name), xm.ok ? xm.data.name : xm);
  const bad2 = A('projectReport', { ids: [] });
  T('không chọn dự án → báo lỗi tiếng Việt', !bad2.ok && /Chưa chọn dự án/.test(bad2.error || ''), bad2);
}
console.log(ok + ' đạt, ' + bad + ' lỗi');

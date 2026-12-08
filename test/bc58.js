// Bản 58: Phân tích báo giá – NỘI BỘ (lãi từng dòng, tính thử giảm giá, áp vào phiên bản mới) + Báo cáo dự án gửi sếp
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const CODE = path.join(__dirname, '../src/Code.gs');
const E = makeEnv(CODE), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const L = [
  { name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, cost: 1000000, price: 1300000, disc_pct: 0 },
  { name: 'Bình bột 4kg', unit: 'Bình', qty: 10, cost: 200000, price: 210000, disc_pct: 0 },
  { name: 'Van góc', unit: 'Cái', qty: 1, cost: 500000, price: 450000, disc_pct: 0 },
  { name: 'Công lắp đặt', unit: 'Gói', qty: 1, cost: 0, price: 300000, disc_pct: 0 }
];
const QA = (q, ls, cut) => F('quoteAnalysis_')(q, ls, cut);

console.log('— 1. Lãi từng dòng và tổng (giá bán trước VAT, lãi % = lãi / giá bán)');
{
  const a = QA({ vat_pct: 10 }, L), r = a.rows, t = a.now;
  T('dòng 1: thành tiền 2.600.000, giá mua 2.000.000, lãi 600.000 = 23,08%, hệ số 1,3', r[0].amount === 2600000 && r[0].cost_amt === 2000000 && r[0].profit === 600000 && r[0].pct === 23.08 && r[0].coef === 1.3 && r[0].flag === '', r[0]);
  T('dòng 2: lãi 4,76% < 10% → vàng (low)', r[1].pct === 4.76 && r[1].flag === 'low', r[1]);
  T('dòng 3: bán dưới giá mua → đỏ (loss)', r[2].profit === -50000 && r[2].flag === 'loss', r[2]);
  T('dòng 4: chưa có giá mua → đánh dấu nocost', r[3].flag === 'nocost', r[3]);
  T('tổng: bán 5.450.000, mua 4.500.000, lãi 950.000 = 17,43%', t.sell === 5450000 && t.cost === 4500000 && t.profit === 950000 && t.pct === 17.43, t);
  T('đếm dòng chưa có giá mua = 1', t.nocost === 1, t);
  T('dòng trống tên bị bỏ qua', QA({}, L.concat([{ name: '', qty: 5, price: 9 }])).rows.length === 4);
}

console.log('— 2. Tính thử giảm 3 / 5 / 10% và mức giảm tối đa còn lãi 10%');
{
  const a = QA({ vat_pct: 10 }, L), t5 = a.tries.filter(x => x.pct === 5)[0].total;
  T('có 3 mức thử 3, 5, 10', a.tries.map(x => x.pct).join() === '3,5,10', a.tries);
  T('giảm 5%: bán 5.177.500, giảm 272.500, lãi 677.500 = 13,09%', t5.sell === 5177500 && t5.cut === 272500 && t5.profit === 677500 && t5.pct === 13.09, t5);
  T('mức giảm tối đa giữ lãi ≥ 10%: 8,2% (bán 5.003.300, lãi 10,06%)', a.max.pct === 8.2 && a.max.total.sell === 5003300 && a.max.total.pct === 10.06, a.max);
  const n83 = QA({}, L, { mode: 'pct', value: 8.3 }).cut.total;
  T('đối chứng: giảm 8,3% thì lãi < 10%', n83.pct < 10, n83);
}

console.log('— 3. Điền tay % giảm hoặc số tiền giảm → đơn giá mới (chia theo tỷ lệ, tròn 100đ)');
{
  const p = QA({ vat_pct: 10 }, L, { mode: 'pct', value: 5 }).cut;
  T('giảm 5%: đơn giá 1.235.000 · 199.500 · 427.500 · 285.000', p.rows.map(x => x.price).join() === '1235000,199500,427500,285000', p.rows.map(x => x.price));
  T('hệ số mới dòng 1 = 1,24 (1.235.000 / 1.000.000)', p.rows[0].coef === 1.24, p.rows[0]);
  const m = QA({ vat_pct: 10 }, L, { mode: 'amt', value: 545000 }).cut;
  T('giảm 545.000đ (= 10%): đơn giá 1.170.000 · 189.000 · 405.000 · 270.000', m.rows.map(x => x.price).join() === '1170000,189000,405000,270000', m.rows.map(x => x.price));
  T('tổng sau giảm 4.905.000, lãi 405.000 = 8,26%', m.total.sell === 4905000 && m.total.profit === 405000 && m.total.pct === 8.26, m.total);
  T('có tổng thanh toán gồm VAT (công thức chung linesTotals_)', m.total.total_vat === 5395500, m.total);
  T('đơn giá luôn tròn trăm', QA({}, [{ name: 'x', qty: 3, cost: 1, price: 123457 }], { mode: 'pct', value: 3.3 }).cut.rows[0].price % 100 === 0);
  let e1 = null; try { QA({}, L, { mode: 'amt', value: 9999999 }); } catch (e) { e1 = e; }
  T('giảm lớn hơn giá bán → báo lỗi tiếng Việt', e1 && /lớn hơn tổng giá bán/.test(e1.message), e1 && e1.message);
  let e2 = null; try { QA({}, L, { mode: 'pct', value: -2 }); } catch (e) { e2 = e; }
  T('giảm âm → báo lỗi', e2 && /không hợp lệ/.test(e2.message), e2 && e2.message);
  T('ô trống → không tính (cut = null)', QA({}, L, { mode: 'pct', value: '' }).cut === null);
}

console.log('— 4. Báo giá đã có giảm giá tổng / CK dòng cũ: tính từ giá đang chào thực');
{
  const a = QA({ vat_pct: 10, disc_mode: 'amt', disc_value: 450000 }, L);
  T('đang giảm tổng 450.000 → bán 5.000.000, lãi 500.000 = 10%', a.now.disc === 450000 && a.now.sell === 5000000 && a.now.pct === 10, a.now);
  const c = QA({ vat_pct: 10, disc_mode: 'amt', disc_value: 450000 }, L, { mode: 'pct', value: 0 }).cut;
  T('giảm thêm 0% → đơn giá mới đã gồm phần giảm tổng, tổng ≈ 5.000.000 (lệch do tròn trăm < 1.000)', Math.abs(c.total.sell - 5000000) < 1000, c.total);
  const k = QA({}, [{ name: 'CK cũ', qty: 2, cost: 100000, price: 200000, disc_pct: 10 }]);
  T('CK% dòng cũ: giá bán = 180.000', k.rows[0].price === 180000 && k.rows[0].amount === 360000, k.rows[0]);
}

console.log('— 5. Áp vào báo giá: phiên bản mới, bản cũ giữ nguyên');
const cu = A('save', { table: 'customers', rec: { name: 'Khách Sếp' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Nhà xưởng B', customer_id: cu.id } }).data;
const q1 = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, disc_mode: 'amt', disc_value: 0 }, items: L }).data.quote;
{
  const r = A('quoteApplyDisc', { id: q1.id, mode: 'pct', value: 5 });
  T('tạo được phiên bản mới v2', r.ok && r.data.version === 2, r);
  const g2 = A('get', { table: 'quotes', id: r.data.id }).data, g1 = A('get', { table: 'quotes', id: q1.id }).data;
  T('v2: đơn giá đã giảm 5%, CK dòng = 0', g2.items.map(x => x.price).join() === '1235000,199500,427500,285000' && g2.items.every(x => !Number(x.disc_pct)), g2.items.map(x => [x.price, x.disc_pct]));
  T('v2: hệ số dòng cập nhật theo giá mới', Number(g2.items[0].coef) === 1.24, g2.items[0]);
  T('v2: giữ giá mua, tên, số lượng', g2.items[1].cost == 200000 && g2.items[1].qty == 10 && g2.items[1].name === 'Bình bột 4kg', g2.items[1]);
  T('v2: không còn giảm giá tổng (đã chia vào đơn giá), trạng thái Nháp', !Number(g2.quote.disc_value) && g2.quote.status === 'Nháp', g2.quote);
  T('v1 giữ nguyên giá cũ', g1.items.map(x => x.price).join() === '1300000,210000,450000,300000', g1.items.map(x => x.price));
  const bad1 = A('quoteApplyDisc', { id: q1.id, mode: 'pct', value: '' });
  T('chưa nhập mức giảm → báo lỗi, không tạo bản', !bad1.ok && /Chưa nhập mức giảm/.test(bad1.error || ''), bad1);
}

console.log('— 6. Xuất PTBG: tiêu đề NỘI BỘ, tên file PTBG_<mã>, mẫu gửi khách không bị ảnh hưởng');
{
  const x = A('export', { kind: 'ptbg', id: q1.id, format: 'html', mode: 'pct', value: 5 });
  T('xuất được', x.ok, x);
  const html = x.ok ? x.data.html : '';
  T('tiêu đề PHÂN TÍCH BÁO GIÁ – NỘI BỘ', /PHÂN TÍCH BÁO GIÁ – NỘI BỘ/.test(html));
  T('tên file PTBG_<mã>.pdf', x.ok && /^PTBG_BG\d{4}-\d{3}.*\.pdf$/.test(x.data.name), x.data && x.data.name);
  T('có giá mua, lãi, bảng tính thử và phương án giảm 5%', /Giá mua/.test(html) && /Lãi/.test(html) && /Tính thử/.test(html) && /Phương án giảm 5%/.test(html));
  const bq = A('export', { kind: 'quote', id: q1.id, format: 'html' }).data.html;
  T('mẫu báo giá gửi khách KHÔNG có giá mua / lãi / chữ NỘI BỘ', !/NỘI BỘ|Giá mua|Lãi gộp/.test(bq));
  const xl = A('export', { kind: 'ptbg', id: q1.id, format: 'xls' });
  T('xuất Excel PTBG_<mã>.xls', xl.ok && /^PTBG_.*\.xls$/.test(xl.data.name), xl.data && xl.data.name);
}

console.log('— 7. Báo cáo dự án (tiến độ, doanh số, lãi — ẩn được phần lãi)');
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

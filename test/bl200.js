// Bản 200: Báo cáo báo giá – NỘI BỘ (công thức, chia mức giảm, chi phí khác, lịch thu tiền, áp vào báo giá, in, Excel)
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs')), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const R = (q, l, p, d) => JSON.parse(JSON.stringify(F('quoteReport_')(q, l, p, d))), err = f => { try { f(); return ''; } catch (e) { return e.message; } };
const L8 = [['Tủ chữa cháy vách tường', 120, 820000, 1189000], ['Vòi chữa cháy DN50', 120, 410000, 553500], ['Van góc DN50', 120, 265000, 371000], ['Lăng phun DN50', 120, 62000, 93000], ['Bình bột ABC 4kg', 240, 168000, 193200], ['Bình khí CO2 MT3', 120, 415000, 406700], ['Đầu phun Sprinkler', 1800, 39000, 58500], ['Nội quy tiêu lệnh', 120, 38000, 68400]].map(x => ({ name: x[0], qty: x[1], cost: x[2], price: x[3], unit: 'Cái' }));
const TM = [{ name: 'Tạm ứng', pct: 20, base: 'sign', days: 0 }, { name: 'Sau giao hàng', pct: 70, base: 'deliv', days: 30 }, { name: 'Sau khi đủ hồ sơ', pct: 0, base: 'docs', days: 45 }];
const P0 = { pct: 5, costs: [{ t: 'Vận chuyển', v: 6e6 }, { t: 'Bốc xếp', v: 4e6 }, { t: 'In hồ sơ đệ trình', v: 1.5e6 }], pkg_coef: 1.2, date: '2026-12-28', deliver: 30, docs: 7, rate: 8, min: 10, terms: TM }, P = o => Object.assign({}, P0, o), Q8 = { vat_pct: 8 };

console.log('— 1. Đúng số bản chạy thử anh đã duyệt');
{
  let r = R(Q8, L8, P({ pkg: 1 }));
  T('trọn gói, giảm 5%: giá chào 487.488.000, bán 463.272.000', r.base.sell === 487488000 && r.sell === 463272000, [r.base.sell, r.sell]);
  T('lãi cuối cùng 96.742.587 (20,9%)', Math.abs(r.profit - 96742587) <= 2 && F('qrPc_')(r.pct) === '20,9%', [r.profit, r.pct]);
  T('thu đủ tiền sau 82 ngày, 20/03/2027', r.sched.end === 82 && r.sched.end_date === '2027-03-20', r.sched);
  r = R(Q8, L8, P());
  T('không cộng: bán 449.880.000, lãi 83.312.547 (18,5%)', r.sell === 449880000 && Math.abs(r.profit - 83312547) <= 2 && F('qrPc_')(r.pct) === '18,5%', [r.sell, r.profit, r.pct]);
  r = R(Q8, L8, P({ pct: '', want: 480000000, pkg: 1 }));
  T('khách chốt 480 triệu gồm VAT → tổng đúng 480.000.000, phần lẻ vào giảm giá tổng', r.total_vat === 480000000 && r.disc > 0 && r.disc < 500000, [r.total_vat, r.disc]);
  r = R(Q8, L8, P({ pkg: 1, cmp: '8; 3;5 25 5' }));
  T('so sánh mức: bỏ trùng, xếp tăng dần, mức 25% báo không so được', r.cmp.map(x => x.label).join() === 'Đang chào,Giảm 3%,Giảm 5%,Giảm 8%' && r.cmp[2].on && /25%/.test(r.warns.join()), [r.cmp, r.warns]);
  T('ô mức so sánh trống → không có cột so sánh', R(Q8, L8, P()).cmp.length === 0);
}
console.log('— 2. Chia mức giảm');
{
  let r = R(Q8, L8, P());
  T('hàng lãi dày: dòng đang lỗ (bình CO2) không bị giảm thêm, không dòng nào dưới 10%', r.rows[5].price === 406700 && r.rows.filter((x, i) => i !== 5).every(x => x.pct >= 10), r.rows.map(x => [x.price, x.pct]));
  T('đơn giá mới tròn trăm, không dòng nào cao hơn giá chào', r.rows.every(x => x.price % 100 === 0 && x.price <= x.base));
  r = R(Q8, L8, P({ how: 'even' }));
  T('giảm đều: mỗi dòng giảm khoảng 5%', r.rows.every(x => Math.abs(x.price / x.base - .95) < .002), r.rows.map(x => x.price / x.base));
  r = R(Q8, L8, P({ pct: 60 }));
  T('giảm quá mức → báo mức tối đa, các dòng vẫn giữ 10%', /Chỉ giảm được tối đa/.test(r.warns.join()) && r.rows.filter((x, i) => i !== 5).every(x => x.pct >= 10), r.warns);
  r = R(Q8, L8, P({ over: [{ i: 0, name: L8[0].name, price: 1000000 }] }));
  T('giá sửa tay được giữ, đánh dấu manual', r.rows[0].price === 1000000 && r.rows[0].manual && !r.rows[1].manual, r.rows[0]);
  T('dòng đã đổi tên thì bỏ giá sửa tay cũ', !R(Q8, L8, P({ over: [{ i: 0, name: 'khác', price: 1000000 }] })).rows[0].manual);
  r = R(Q8, L8, P({ want: 480000000, over: [{ i: 0, name: L8[0].name, price: 1100000 }] }));
  T('khách chốt tổng + một giá sửa tay → vẫn khớp 480.000.000', r.total_vat === 480000000 && r.rows[0].price === 1100000, [r.total_vat, r.warns]);
  const mv = L8.map((l, i) => Object.assign({}, l, { vat_line: i % 2 ? 10 : 8 })); r = R(Q8, mv, P({ want: 470000000 }));
  T('nhiều mức VAT: tổng chốt vẫn đúng 470.000.000', r.total_vat === 470000000, [r.total_vat, r.disc]);
  r = R(Q8, mv, P({ want: 470000000, how: 'even' })); T('nhiều mức VAT + giảm đều: đúng 470.000.000', r.total_vat === 470000000, [r.total_vat, r.disc]);
  r = R(Q8, L8, P({ want: 900000000 })); T('tổng chốt cao hơn giá chào → báo, giá giữ nguyên', /cao hơn giá chào/.test(r.warns.join()) && r.sell === r.base.sell, r.warns);
  r = R(Q8, L8, P({ want: 100000000 })); T('tổng chốt quá thấp → báo thấp nhất làm được', /Không đạt được tổng 100\.000\.000đ/.test(r.warns.join()), r.warns);
  T('dòng đơn giá lẻ dưới 100đ không bị tăng do làm tròn', R({}, [{ name: 'vít', qty: 1000, cost: 20, price: 50 }], { pct: 5 }).rows[0].price === 50);
}
console.log('— 3. Dữ liệu đặc biệt: 0, trống, thiếu giá nhập, giảm giá cũ');
{
  let r = R({ vat_pct: 10 }, [{ name: 'A', qty: 2, cost: 0, price: 300000 }, { name: 'B', qty: 1, cost: 100000, price: 200000 }, { name: '', qty: 9, price: 9 }], { pct: 10 });
  T('dòng thiếu giá nhập: báo tên, không tự giảm giá, dòng trống bỏ qua', r.nocost === 1 && /1 mặt hàng chưa có giá nhập \(A\)/.test(r.warns.join()) && r.rows[0].price === 300000 && r.rows.length === 2, r);
  r = R({}, [], {}); T('báo giá trống không lỗi, không có số NaN', !/null|NaN/.test(JSON.stringify([r.sell, r.profit, r.pct, r.sched.end])), r);
  r = R({}, [{ name: 'A', qty: 0, cost: 5, price: 9 }], { pct: 5 }); T('số lượng 0: không lỗi', r.rows[0].price === 9 && r.rows[0].pct === 0, r.rows);
  r = R({ vat_pct: 10, disc_mode: 'amt', disc_value: 450000 }, [{ name: 'A', qty: 2, cost: 1000000, price: 2725000 }], {});
  T('không chỉnh gì: giữ nguyên giá, giảm giá tổng cũ trừ vào giá bán', r.sell === 5000000 && r.disc === 450000 && !r.touched, r);
  r = R({ vat_pct: 10, disc_mode: 'amt', disc_value: 450000 }, [{ name: 'A', qty: 2, cost: 1000000, price: 2725000 }], { pct: 5 });
  T('giảm 5% tính trên giá đang chào 5.000.000, giảm giá tổng cũ còn riêng', r.sell === 4750000 && r.disc === 450000, [r.sell, r.disc]);
  r = R({}, [{ name: 'CK', qty: 2, cost: 100000, price: 200000, disc_pct: 10 }], {}); T('CK dòng của dữ liệu cũ: giá 180.000', r.rows[0].price === 180000 && r.sell === 360000);
  T('không có chi phí thì trọn gói không đổi giá', R(Q8, L8, { pkg: 1 }).sell === R(Q8, L8, {}).sell);
  T('ô sai → báo tiếng Việt', /% giảm phải từ 0 đến 99/.test(err(() => R(Q8, L8, { pct: 120 }))) && /không được âm/.test(err(() => R(Q8, L8, { costs: [{ t: 'Vận chuyển', v: -5 }] }))) && /từ 1 trở lên/.test(err(() => R(Q8, L8, { pkg_coef: .5 }))));
}
console.log('— 4. Lịch thu tiền, chi phí vốn');
{
  let r = R({ vat_pct: 10 }, [{ name: 'A', qty: 1, cost: 73000000, price: 100000000 }], { rate: 10, deliver: 0, date: '2026-12-28', terms: [{ name: 'Hết', pct: 100, base: 'deliv', days: 50 }] });
  T('trả hết sau 50 ngày: chi phí vốn = 73 triệu × 50 ngày × 10% / 365 = 1.000.000', r.cap === 1000000 && r.profit === 26000000, [r.cap, r.profit]);
  T('tiền các đợt cộng đúng tổng gồm VAT', (x => x.sched.rows.reduce((s, t) => s + t.amount, 0) === x.total_vat)(R(Q8, L8, P({ pct: 3.33 }))));
  T('đợt cuối tự nhận % còn lại (10%), cộng dồn 100%', (x => x[2].pct === 10 && x[2].cum === 100)(R(Q8, L8, P()).sched.rows));
  T('các đợt quá 100% → báo', /quá 100%/.test(R(Q8, L8, { terms: [{ name: 'a', pct: 70 }, { name: 'b', pct: 60 }, { name: 'c', pct: 0 }] }).warns.join()));
  T('tạm ứng 100%: không có chi phí vốn', R(Q8, L8, { terms: [{ name: 'a', pct: 100, base: 'sign', days: 0 }] }).cap === 0);
  const q = F('qrTerms_'), C = F('PAY_PRESETS_').filter(x => /^[A-D]$/.test(x.id));
  T('mẫu C (TƯ 10%, đợt giao 95% lũy kế, QT 95%, giữ lại 5%) → 10 + 85 + 5', q(C[2].terms).map(x => x.pct).join() === '10,85,5' && q(C[2].terms)[2].days === 395, q(C[2].terms));
  T('mọi mẫu nhiều đợt cộng đúng 100%', C.every(c => q(c.terms).reduce((s, x) => s + x.pct, 0) === 100), C.map(c => q(c.terms)));
}
console.log('— 5. Lấy sẵn điều kiện thanh toán: dự án > khách > báo giá');
const cu = A('save', { table: 'customers', rec: { name: 'Khách Sếp & Co', pay_terms: { HD: { adv: 20, when: 'after', days: 45, base: 'docs' } } } }).data, pj = A('save', { table: 'projects', rec: { name: 'Nhà xưởng B', customer_id: cu.id } }).data;
const cu2 = A('save', { table: 'customers', rec: { name: 'Khách Hai' } }).data, pj2 = A('save', { table: 'projects', rec: { name: 'Kho C', customer_id: cu2.id } }).data;
{
  let d = A('quoteReportDef', { project_id: pj.id });
  T('theo khách: 20% khi ký, 80% sau đủ hồ sơ 45 ngày', d.ok && d.data.def.terms.map(x => [x.pct, x.base, x.days].join()).join('|') === '20,sign,0|80,docs,45' && /khách hàng/.test(d.data.def.terms_src), d);
  d = A('quoteReportDef', { project_id: pj2.id, pay_method: 'Tạm ứng 30%, còn lại thanh toán trong vòng 60 ngày sau khi giao hàng', deliver_time: '4-6 tuần kể từ ngày ký HĐ' }).data.def;
  T('khách chưa có điều kiện: đọc câu trong báo giá, giao sau 42 ngày', d.terms.map(x => [x.pct, x.base, x.days].join()).join('|') === '30,sign,0|70,deliv,60' && d.deliver === 42 && /báo giá/.test(d.terms_src), d);
  d = A('quoteReportDef', { project_id: pj2.id }).data.def; T('không có gì: tạm tính 100% sau giao 30 ngày và nói rõ', d.terms.length === 1 && d.terms[0].days === 30 && /tạm tính/.test(d.terms_src), d);
  T('loại chi phí lấy từ danh mục', d.cost_types.indexOf('Bốc xếp') >= 0 && d.cost_types.indexOf('In hồ sơ đệ trình') >= 0, d.cost_types);
}
console.log('— 6. Áp vào báo giá: phiên bản mới, bản cũ giữ nguyên');
const q1 = A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: L8.map((l, i) => i ? l : Object.assign({ name_kh: 'Tủ theo khách' }, l)) }).data.quote;
{
  const r = A('quoteApplyPlan', { id: q1.id, plan: { want: 480000000, how: 'even' } }); T('tạo được v2, tổng 480.000.000', r.ok && r.data.version === 2 && r.data.total_vat === 480000000, r);
  const g = A('get', { table: 'quotes', id: r.data.id }).data, g1 = A('get', { table: 'quotes', id: q1.id }).data, t = F('quoteTotals_')(g.quote, g.items);
  T('v2 lưu ra đúng tổng 480.000.000, CK dòng 0, giữ tên theo khách và giá nhập', t.total === 480000000 && g.items.every(x => !Number(x.disc_pct)) && g.items[0].name_kh === 'Tủ theo khách' && Number(g.items[0].cost) === 820000, [t.total, g.items[0]]);
  T('v1 giữ nguyên giá', g1.items.map(x => +x.price).join() === L8.map(x => x.price).join());
  const n = A('quoteApplyPlan', { id: q1.id, plan: {} }); T('chưa chỉnh gì → báo, không tạo bản', !n.ok && /Chưa có mức giảm/.test(n.error || ''), n);
  T('không tạo thêm bản nào', A('list', { table: 'quotes' }).data.filter(x => x.code === q1.code).length <= 2);
}
console.log('— 7. In A4, Excel, tin Zalo; mẫu gửi khách không lẫn');
{
  const x = A('export', { kind: 'ptbg', id: q1.id, format: 'html', plan: P({ pkg: 1 }) }), h = x.ok ? x.data.html : '';
  T('bản in có câu kết luận, 4 số, hình tròn, bảng đợt, ô duyệt', /Giảm 5,0%: bán 463\.272\.000đ/.test(h) && /Lãi cuối cùng/.test(h) && /<svg/.test(h) && /Đã thu cộng dồn/.test(h) && /Ý kiến lãnh đạo/.test(h), x.ok ? h.slice(0, 300) : x);
  T('khổ A4 dọc, tên tệp PTBG_, tên khách thoát ký tự &', /size:A4;/.test(h) && /^PTBG_BG/.test(x.data.name) && /Khách Sếp &amp; Co/.test(h), x.data && x.data.name);
  T('không ghi mức so sánh thì bản in không có mục này; ghi thì có', !/So sánh các mức giảm/.test(h) && /So sánh các mức giảm/.test(A('export', { kind: 'ptbg', id: q1.id, format: 'html', plan: P({ cmp: '3; 8' }) }).data.html));
  T('không còn chữ nhóm lãi tốt / lãi mỏng', !/lãi tốt|lãi mỏng/i.test(h));
  const b = A('export', { kind: 'quote', id: q1.id, format: 'html' }).data.html; T('mẫu gửi khách không có giá nhập, lãi, nội bộ', !/nội bộ|Giá nhập|Lãi/i.test(b));
  const xl = A('exportXlsx', { kind: 'ptbg', id: q1.id, plan: P({ cmp: '3' }) }); T('Excel có đủ mục', xl.ok && /Lãi từng mặt hàng/.test(JSON.stringify(xl.data)) && /So sánh các mức giảm/.test(JSON.stringify(xl.data)) && /Bao lâu thu được tiền/.test(JSON.stringify(xl.data)), xl);
  const g = A('get', { table: 'quotes', id: q1.id }).data, z = F('ptbgText_')(g.quote, F('quoteReport_')(g.quote, g.items, P0)); T('tin Zalo: giá bán, lãi cuối cùng, ngày thu đủ tiền', /Lãi cuối cùng: 83\.312\.5/.test(z) && /20\/03\/2027/.test(z), z);
}
console.log(ok + ' đạt, ' + bad + ' lỗi');

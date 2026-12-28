// Bản 201: ô điều chỉnh của Báo cáo báo giá: tự lưu theo báo giá, trọn gói, đợt thanh toán mang sang báo giá mới và HĐ / PO
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs')), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p), D = (a, p) => { const r = A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = D('save', { table: 'customers', rec: { name: 'Khách 201', pay_terms: { HD: { adv: 20, when: 'after', days: 30, base: 'deliv' } } } }), pj = D('save', { table: 'projects', rec: { name: 'DA 201', customer_id: cu.id } });
const L = [{ name: 'Tủ', unit: 'Cái', qty: 10, cost: 800000, price: 1200000 }, { name: 'Vòi', unit: 'Cuộn', qty: 20, cost: 300000, price: 400000 }];
const mk = x => D('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, vat_pct: 8, pay_method: 'Thanh toán 100% trước khi giao hàng' }, x || {}) , items: L }).quote, get = id => D('get', { table: 'quotes', id }), plan = id => D('quoteReportDef', { id, project_id: pj.id }).plan;
const TM = [{ name: 'Tạm ứng', pct: 30, base: 'sign', days: 0 }, { name: 'Sau giao', pct: 60, base: 'deliv', days: 45 }, { name: 'Đủ hồ sơ', pct: 0, base: 'docs', days: 60 }];

console.log('— 1. Tự lưu các ô theo báo giá');
const q = mk();
{
  T('báo giá chưa có ô nào: plan trống', JSON.stringify(plan(q.id)) === '{}', plan(q.id));
  const r = A('quotePlanSave', { id: q.id, plan: { pct: 5, want: '', cmp: '3; 5', pkg: 1, costs: [{ t: 'Vận chuyển', v: 1000000 }], terms: TM, over: [], la: 'x' } }), p = plan(q.id);
  T('lưu rồi đọc lại đủ, ô trống và ô lạ không ghi', r.ok && p.pct === 5 && p.costs[0].v === 1000000 && p.terms.length === 3 && !('want' in p) && !('over' in p) && !('la' in p), p);
  T('đọc báo giá và danh sách không kèm số nội bộ này', !('plan' in get(q.id).quote) && D('list', { table: 'quotes' }).every(x => !('plan' in x)));
  D('save', { table: 'quotes', rec: Object.assign({}, get(q.id).quote, { note: 'sửa', plan: { pct: 99 } }), items: get(q.id).items });
  T('lưu lại báo giá từ màn hình: các ô báo cáo không mất, không bị ghi đè', plan(q.id).pct === 5, plan(q.id));
  T('báo giá đã lưu, màn hình chưa kịp có dự án: vẫn lấy đúng điều kiện của khách', D('quoteReportDef', { id: q.id }).def.terms.map(t => t.pct).join() === '20,80');
  const e = A('quotePlanSave', { id: q.id, plan: { pct: 150 } }); T('ô sai thì không lưu', !e.ok && plan(q.id).pct === 5, e);
  T('copy sang báo giá mới: không mang chi phí, giá thử', JSON.stringify(plan(D('copyQuote', { id: q.id }).id)) === '{}');
  T('dữ liệu cũ cột plan là [] vẫn đọc được', JSON.stringify(F('qrSaved_')({ plan: [] })) === '{}' && F('qrOwnTerms_')({ plan: [] }) === null && F('qrOwnTerms_')({}) === null);
}
console.log('— 2. Áp trọn gói: chi phí vào đơn giá đúng một lần');
{
  const x = D('quoteApplyPlan', { id: q.id, plan: plan(q.id) }), g = get(x.id), p = plan(x.id), r1 = F('quoteReport_')(get(q.id).quote, get(q.id).items, plan(q.id)), r2 = F('quoteReport_')(g.quote, g.items, p);
  T('giá bán bản mới = giá bán trong báo cáo', r2.sell === r1.sell && r1.pkg_add >= 1200000, [r1.sell, r2.sell]);
  T('mở báo cáo bản mới: lãi cuối cùng không đổi, không giảm / cộng lần nữa', Math.abs(r2.profit - r1.profit) <= 1 && !p.pct && !p.pkg && p.pkg_done === 1, [r1.profit, r2.profit, p]);
  T('chọn trọn gói lần nữa ở bản mới → báo cộng hai lần', /cộng thêm lần nữa/.test(F('quoteReport_')(g.quote, g.items, Object.assign({}, p, { pkg: 1 })).warns.join()));
  D('quotePlanSave', { id: x.id, plan: { costs: p.costs, terms: p.terms } }); T('lưu ô ở bản mới vẫn nhớ chi phí đã nằm trong giá', plan(x.id).pkg_done === 1 && !!plan(x.id).terms_txt);
  T('câu thanh toán của báo giá mới theo các đợt', g.quote.pay_method === 'Tạm ứng 30% khi ký; 60% trong vòng 45 ngày sau khi giao hàng; 10% trong vòng 60 ngày sau khi nhận đủ hồ sơ', g.quote.pay_method);
  T('bản cũ giữ nguyên giá và câu thanh toán', get(q.id).items[0].price == 1200000 && /trước khi giao hàng/.test(get(q.id).quote.pay_method));

  console.log('— 3. Chuyển HĐ / PO theo các đợt đã chốt');
  const ask = D('quoteBalAsk', { quote_id: x.id }); T('hộp Chuyển biết báo giá có đợt đã chốt', ask.pay.HD.bg.own === 1 && ask.pay.HD.src === 'KH', ask.pay.HD);
  const hd = D('convertQuote', { quote_id: x.id, type: 'HD' }).doc; T('HĐ nhận 30 / 60 / 10, đúng mốc và số ngày', hd.terms.map(t => [t.pct, t.base, t.days].join()).join('|') === '30,sign,0|60,deliv,45|10,docs,60', hd.terms);
  const y = mk(), z = D('quoteApplyPlan', { id: y.id, plan: { terms: TM } }); T('chỉ đổi đợt thanh toán cũng áp được, giá giữ nguyên', get(z.id).items[0].price == 1200000);
  const s = get(z.id); D('save', { table: 'quotes', rec: Object.assign({}, s.quote, { pay_method: 'Thanh toán 100% trong vòng 15 ngày sau khi giao hàng' }), items: s.items });
  T('sửa câu thanh toán bằng tay sau đó: không dùng các đợt cũ nữa', D('quoteBalAsk', { quote_id: z.id }).pay.HD.bg.own === 0);
  const w = mk(), h3 = D('convertQuote', { quote_id: w.id, type: 'HD', hd2: 'new' }); T('báo giá không chỉnh đợt: HĐ vẫn theo điều kiện của khách như trước', (h3.doc || { terms: [] }).terms.map(t => t.pct).join() === '20,80' || !!h3.askQ, h3);
}
console.log('— 4. Câu thanh toán');
{
  const f = F('qrTermsText_');
  T('một đợt: Thanh toán 100% trong vòng 30 ngày sau khi giao hàng', f([{ pct: 100, base: 'deliv', days: 30 }]) === 'Thanh toán 100% trong vòng 30 ngày sau khi giao hàng', f([{ pct: 100, base: 'deliv', days: 30 }]));
  T('0 ngày: "ngay sau khi", đợt 0% bỏ qua', f([{ pct: 50, base: 'sign', days: 0 }, { pct: 50, base: 'deliv', days: 0 }, { pct: 0, base: 'docs', days: 5 }]) === 'Tạm ứng 50% khi ký; 50% ngay sau khi giao hàng');
}
console.log(ok + ' đạt, ' + bad + ' lỗi');

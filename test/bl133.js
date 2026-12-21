// Bản 133: điều khoản BG đi theo khi chuyển sang HĐ / PO (đợt thanh toán, bảo hành, hạn giao, địa điểm, thời gian giao).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Kỹ thuật Hưng Thịnh' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho Hưng Thịnh', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const today = await E(`today_()`);
  const plus = n => { const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const mk = async (rec) => (await A('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, rec), items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 1000000 }] })).data.quote;
  const conv = async (q, type) => { const r = await A('convertQuote', { quote_id: q.id, type: type }); if (!r.data) console.log('conv', JSON.stringify(r)); return (await A('get', { table: 'docs', id: r.data.doc.id })).data.doc; };

  console.log('— 1. HĐ: tạm ứng 30%, còn lại sau giao 15 ngày; bảo hành 24 tháng; 2-3 tuần kể từ ngày ký HĐ');
  let q = await mk({ pay_method: 'Tạm ứng 30% khi ký HĐ / xác nhận PO; thanh toán 70% còn lại trong vòng 15 ngày sau khi giao hàng', warranty_text: '24 tháng kể từ ngày giao hàng hoặc 30 tháng kể từ ngày giao hàng cuối cùng, tùy điều kiện nào đến trước', deliver_place: 'Nơi phương tiện có thể dừng, đỗ được', deliver_time: '2-3 tuần kể từ ngày ký HĐ' });
  let d = await conv(q, 'HD');
  T('2 đợt: Tạm ứng 30% (từ ngày ký) + còn lại 70% sau giao 15 ngày', d.terms.length === 2 && d.terms[0].pct === 30 && d.terms[0].base === 'sign' && d.terms[1].pct === 70 && d.terms[1].days === 15 && d.terms[1].base === 'deliv', d.terms);
  T('bản 169: Hình thức thanh toán KHÔNG chép câu điều kiện của BG (in "chuyển khoản")', !d.pay_method, d.pay_method);
  T('bảo hành 24 tháng (lấy vế đầu)', d.ext.wvalue === 24 && d.ext.wunit === 'tháng' && Number(d.warranty_months) === 24, [d.ext.wvalue, d.warranty_months]);
  T('nội dung HĐ: địa điểm + thời gian giao theo BG', d.ext.place === 'Nơi phương tiện có thể dừng, đỗ được' && d.ext.deliver_time === '2-3 tuần kể từ ngày ký HĐ', d.ext);
  T('hạn giao = ngày ký + 3 tuần (số lớn)', String(d.delivery_date).slice(0, 10) === plus(21), [d.delivery_date, plus(21)]);
  console.log('— 2. PO: 100% trước giao; 12 tháng; 10 ngày kể từ ngày xác nhận PO');
  q = await mk({ pay_method: 'Thanh toán 100% trước khi giao hàng', warranty_text: '12 tháng kể từ ngày giao hàng', deliver_time: '10 ngày kể từ ngày xác nhận PO' });
  d = await conv(q, 'PO');
  T('PO: bảo hành 12 tháng, hạn giao +10 ngày, không có đợt', Number(d.warranty_months) === 12 && String(d.delivery_date).slice(0, 10) === plus(10) && (!d.terms || !d.terms.length), [d.warranty_months, d.delivery_date, d.terms]);
  console.log('— 3. Câu gõ tay khác mẫu → giữ cách cũ (Đợt 1 100%)');
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Kho Hưng Thịnh 2', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  q = await mk({ project_id: pj2.id, pay_method: 'Theo tiến độ chủ đầu tư', warranty_text: 'Theo nhà sản xuất', deliver_time: 'Theo tiến độ công trình' });
  d = await conv(q, 'HD');
  T('đợt thanh toán giữ mặc định Đợt 1 100% 30 ngày, không hạn giao', d.terms.length === 1 && d.terms[0].pct === 100 && d.terms[0].days === 30 && !d.delivery_date, [d.terms, d.delivery_date]);
  T('thời gian giao "kể từ ngày nhận tạm ứng" → không tự đặt hạn giao', !(await E(`quoteDocTerms_({deliver_time:'2 tuần kể từ ngày nhận tạm ứng'},'HD','2026-12-16')`)).delivery_date);
  T('tạm ứng 100% → không tạo đợt (giữ mặc định)', !(await E(`quoteDocTerms_({pay_method:'Tạm ứng 100% khi ký HĐ / xác nhận PO'},'HD','2026-12-16')`)).terms);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

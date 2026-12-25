// Bản 180: cân chi phí khi chuyển / cập nhật theo báo giá. quoteToItems_ dùng chung; nhận dòng vận chuyển theo chữ có dấu; văn bản đã cân thì cập nhật vẫn cân. Không đổi cấu trúc dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const E = makeEnv(process.env.CODE || path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-25T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách 180' } }).data;
let n = 0; const pj = () => A('save', { table: 'projects', rec: { name: 'DA 180 ' + (++n), customer_id: cu.id } }).data;
const qt = (items, rec, old) => A('save', { table: 'quotes', force: true, rec: Object.assign({ project_id: old ? old.project_id : pj().id, customer_id: cu.id, vat_pct: 10 }, old || {}, rec), items }).data.quote;
const its = id => A('get', { table: 'docs', id }).data.items.slice().sort((a, b) => a.line_no - b.line_no).map(x => [x.name, +x.qty, +x.price]);
const tot = l => l.reduce((s, x) => s + x[1] * x[2], 0);
const HANG = [{ name: 'Bình', unit: 'Bình', qty: 100, price: 400000, cost: 300000 }, { name: 'Tủ', unit: 'Cái', qty: 10, price: 1000000, cost: 700000 }], VC = { name: 'Vận chuyển', unit: 'Gói', qty: 1, price: 5000000 };

console.log('— Nhận dòng chi phí');
const auto = (name, unit, note) => { const q = qt([{ name, unit: unit || 'Gói', qty: 1, price: 1000, note: note || '' }, HANG[0]]); return A('costBalancePreview', { quote_id: q.id }).data.lines[0].auto_cost; };
['Vận chuyển', 'Vận chuyển đến công trình', 'Phí vận chuyển', 'Cước vận chuyển', 'Phí giao hàng', 'Cước xe', 'Bốc xếp', 'Phí bốc dỡ', 'Chi phí ngoài', 'VẬN CHUYỂN'].forEach(x => T('chi phí: ' + x, auto(x)));
['Van chuyển hướng DN100', 'Van chuyên dụng', 'Vận hành thử', 'Bình bột', 'Cẩu trục', 'Phích cắm'].forEach(x => T('hàng hóa: ' + x, !auto(x)));
T('ĐVT Chuyến và ghi chú "Cân vào đơn giá" vẫn nhận như cũ', auto('Xe tải', 'Chuyến') && auto('Khác', 'Lần', 'Cân vào đơn giá'));

console.log('— Chuyển báo giá');
const q1 = qt(HANG.concat([VC])), ask = A('quoteBalAsk', { quote_id: q1.id }).data;
T('quoteBalAsk: 1 dòng chi phí 5.000.000, tổng trước = sau', ask.n_cost === 1 && ask.cost_total === 5000000 && ask.before === 55000000 && ask.after === 55000000 && !ask.vat_mix, ask);
T('không có dòng chi phí → không hỏi', A('quoteBalAsk', { quote_id: qt(HANG).id }).data.n_cost === 0);
T('báo giá chỉ có dòng chi phí → trả lỗi kèm, không ném', /Không còn dòng hàng/.test(A('quoteBalAsk', { quote_id: qt([VC]).id }).data.error || ''));
const d0 = A('convertQuote', { quote_id: q1.id, type: 'PO' }).data.doc; T('không cân: giữ 3 dòng, tổng 55tr', its(d0.id).length === 3 && tot(its(d0.id)) === 55000000, its(d0.id));
for (const type of ['HD', 'PO', 'PLHD']) {
  const q = qt(HANG.concat([VC])); if (type === 'PLHD') A('save', { table: 'docs', rec: { type: 'HD', project_id: q.project_id, customer_id: cu.id }, items: HANG });
  const r = A('convertQuote', { quote_id: q.id, type, balance: true }); const l = r.ok ? its(r.data.doc.id) : [];
  T(type + ': cân → 2 dòng, tổng 55tr', l.length === 2 && tot(l) === 55000000 && l[0][2] === 440000 && l[1][2] === 1100000, r.error || l);
}

console.log('— Cập nhật theo báo giá');
const q2 = qt(HANG.concat([VC])), d2 = A('convertQuote', { quote_id: q2.id, type: 'PO', balance: true }).data.doc;
T('hỏi: văn bản này đã cân', A('quoteBalAsk', { quote_id: q2.id, doc_ids: [d2.id] }).data.docs[d2.id] === true);
T('văn bản giữ dòng riêng: chưa cân', A('quoteBalAsk', { quote_id: q1.id, doc_ids: [d0.id] }).data.docs[d0.id] === false);
A('syncDocFromQuote', { quote_id: q2.id, doc_id: d2.id }); T('cập nhật (không nói gì): vẫn giữ đơn giá đã cân, không hiện lại dòng vận chuyển', JSON.stringify(its(d2.id)) === JSON.stringify([['Bình', 100, 440000], ['Tủ', 10, 1100000]]), its(d2.id));
A('syncDocFromQuote', { quote_id: q2.id, doc_id: d2.id }); T('chạy lại lần 2: không cộng dồn', tot(its(d2.id)) === 55000000, its(d2.id));
A('syncDocFromQuote', { quote_id: q2.id, doc_id: d2.id, balance: false }); T('chọn giữ riêng: 3 dòng, giá gốc', its(d2.id).length === 3 && its(d2.id)[0][2] === 400000, its(d2.id));
A('syncDocFromQuote', { quote_id: q2.id, doc_id: d2.id, balance: true }); T('chọn cân: 2 dòng', its(d2.id).length === 2, its(d2.id));
qt(HANG, {}, q2); T('báo giá bỏ dòng vận chuyển rồi cập nhật → không lỗi, giá gốc', A('syncDocFromQuote', { quote_id: q2.id, doc_id: d2.id }).ok && its(d2.id)[0][2] === 400000, its(d2.id));
A('syncDocFromQuote', { quote_id: q1.id, doc_id: d0.id }); T('văn bản không cân: cập nhật như cũ (3 dòng)', its(d0.id).length === 3 && tot(its(d0.id)) === 55000000);

console.log('— VAT khác mức, giảm giá, chiết khấu');
const q3 = qt([{ name: 'Bình', unit: 'Bình', qty: 100, price: 400000, vat_line: 10 }, Object.assign({}, VC, { vat_line: 8 })]), a3 = A('quoteBalAsk', { quote_id: q3.id }).data;
T('VAT 8% và 10%: báo tổng có thuế 49.400.000 → 49.500.000', a3.vat_mix && a3.total_keep === 49400000 && a3.total_bal === 49500000 && a3.vat_cost[0] === 8 && a3.vat_goods[0] === 10, a3);
const d3 = A('convertQuote', { quote_id: q3.id, type: 'PO', balance: true }).data.doc; T('số báo trước đúng với văn bản tạo ra', tot(its(d3.id)) * 1.1 === 49500000 || Math.round(tot(its(d3.id)) * 1.1) === 49500000, its(d3.id));
const q4 = qt(HANG.concat([VC]), { disc_mode: 'pct', disc_value: 10 }), d4 = A('convertQuote', { quote_id: q4.id, type: 'PO', balance: true }).data; T('giảm giá tổng 10% + cân: tổng 49,5tr', tot(its(d4.doc.id)) === 49500000 && d4.discount.amount === 5500000, [its(d4.doc.id), d4.discount]);
const q5 = qt([{ name: 'Bình', unit: 'Bình', qty: 3, price: 100000 }, { name: 'Vận chuyển', unit: 'Lần', qty: 1, price: 100 }]), a5 = A('quoteBalAsk', { quote_id: q5.id }).data;
T('lẻ không chia hết: báo phần lệch', a5.diff !== 0 && a5.before - a5.after === a5.diff, a5);
T('sai mã báo giá → báo lỗi tiếng Việt', /Không tìm thấy báo giá/.test(A('quoteBalAsk', { quote_id: 'x' }).error || ''));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

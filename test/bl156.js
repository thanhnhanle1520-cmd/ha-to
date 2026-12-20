// Bản 156: in chia theo khu vực — BG (HTML/Word + Excel), HĐ, BBGH/TBGH. Có dòng "Cộng khu vực" ở BG, HĐ; BBGH/TBGH chỉ tiêu đề. Không có khu vực → in như cũ.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-19T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const txt = h => h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const cu = A('save', { table: 'customers', rec: { name: 'Khách 156' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA 156', customer_id: cu.id } }).data;
const items = [{ area: 'Tầng hầm', name: 'Đầu phun TY325', unit: 'Cái', qty: 10, price: 100000 }, { area: 'Khối B', name: 'Bình bột 4kg', unit: 'Bình', qty: 2, price: 300000 },
  { area: 'tầng hầm', name: 'Lăng phun D13', unit: 'Cái', qty: 1, price: 185000 }, { name: 'Vận chuyển', unit: 'Lô', qty: 1, price: 500000 }];
console.log('— 1. Hàm gom (Code.gs)');
const seq = E.ctx.areaSeq_(items, r => r.qty * r.price);
T('gom theo khu vực, không phân biệt hoa/thường; dòng không ghi vào "Khác"; STT liên tục', seq.map(x => x.t === 'row' ? x.n + ':' + x.r.name : x.t === 'head' ? x.letter + ':' + x.text : 'Σ' + x.amount).join(' | ') ===
  'A:Tầng hầm | 1:Đầu phun TY325 | 2:Lăng phun D13 | Σ1185000 | B:Khối B | 3:Bình bột 4kg | Σ600000 | C:Khác | 4:Vận chuyển | Σ500000', seq);
T('không dòng nào có khu vực → chỉ dòng hàng, không tiêu đề', E.ctx.areaSeq_([{ name: 'a' }, { name: 'b', area: '  ' }]).every(x => x.t === 'row'));
console.log('— 2. Báo giá');
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items }).data.quote;
const hq = A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html, tq = txt(hq);
T('BG: tiêu đề "A KHU VỰC: TẦNG HẦM", "B KHU VỰC: KHỐI B", "C KHU VỰC: KHÁC"', /A KHU VỰC: TẦNG HẦM .*B KHU VỰC: KHỐI B .*C KHU VỰC: KHÁC/.test(tq), tq.slice(0, 900));
T('BG: dòng "Cộng khu vực Tầng hầm 1.185.000" và "Cộng khu vực Khối B 600.000"', /Cộng khu vực Tầng hầm 1\.185\.000/.test(tq) && /Cộng khu vực Khối B 600\.000/.test(tq), tq.slice(0, 1400));
T('BG: Cộng tiền hàng vẫn = tổng mọi dòng (2.285.000)', /Cộng tiền hàng 2\.285\.000/.test(tq));
T('BG: hàng dòng tiêu đề có đủ số ô (STT + 1 ô gộp hết bảng)', (() => { const tr = (hq.match(/<tr class="kv">[\s\S]*?<\/tr>/) || [''])[0]; const th = (hq.match(/<table class="it"[\s\S]*?<\/tr>/) || [''])[0]; const cs = +((tr.match(/colspan="(\d+)"/) || [])[1]); return cs + 1 === (th.match(/<th/g) || []).length; })());
const xs = A('exportXlsx', { kind: 'quote', id: q.id }); const xr = xs && xs.data ? JSON.stringify(xs.data.sheets[0].rows) : JSON.stringify(xs);
T('Excel BG: có tiêu đề khu vực và dòng cộng khu vực', /KHU VỰC: TẦNG HẦM/.test(xr) && /Cộng khu vực Khối B/.test(xr), xr.slice(0, 400));
console.log('— 3. Hợp đồng');
const cv = A('convertQuote', { quote_id: q.id, type: 'HD' }).data.doc;
const th = txt(A('export', { kind: 'hd', id: cv.id, format: 'html' }).data.html);
T('HĐ: tiêu đề khu vực + Cộng khu vực, TỔNG = 2.285.000', /A KHU VỰC: TẦNG HẦM/.test(th) && /Cộng khu vực Tầng hầm 1\.185\.000/.test(th) && /TỔNG 2\.285\.000/.test(th), th.slice(th.indexOf('ĐIỀU 1'), th.indexOf('ĐIỀU 1') + 900));
console.log('— 4. Biên bản giao');
const its = A('get', { table: 'docs', id: cv.id }).data.items;
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-19', status: 'DA_GIAO' }, items: its.map(i => ({ doc_id: cv.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: i.qty })) }).data.delivery;
['bbgh', 'tbgh'].forEach(k => { const t = txt(A('export', { kind: k, id: dl.id, format: 'html' }).data.html);
  T(k + ': có tiêu đề khu vực theo dòng HĐ, không có dòng cộng tiền', /A KHU VỰC: TẦNG HẦM/.test(t) && /B KHU VỰC: KHỐI B/.test(t) && !/Cộng khu vực/.test(t), t.slice(0, 900)); });
console.log('— 5. Không có khu vực → như cũ');
const q2 = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: items.map(x => Object.assign({}, x, { area: '' })) }).data.quote;
const h2 = A('export', { kind: 'quote', id: q2.id, format: 'html' }).data.html;
T('BG không khu vực: không có dòng tiêu đề / cộng khu vực', !/class="kv/.test(h2) && !/KHU VỰC/.test(h2));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);

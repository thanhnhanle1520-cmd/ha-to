// Bản 48: "Cần xử lý hôm nay" (todayList) + tình trạng báo giá (quoteState_) — kiểm ở máy chủ
// Phần 1 ghi lại hành vi cũ (giao trễ, bảo hành sắp hết, Bỏ qua) — phải đúng cả trước và sau bản 48.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const ONLY_OLD = process.env.ONLY_OLD === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }   // chờ app nhận tài khoản cục bộ (máy chậm)
  const td = await E(`today()`), add = n => E(`addD(today(),${n})`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thương mại Dịch vụ Kỹ thuật Phòng cháy Chữa cháy Đặng Thị Ngọc Hân' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng KCN Tân Uyên', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tomoken','Bình chữa cháy','Bình chữa cháy bột ABC 4kg','MFZL4','Bình',250000,360000,'Đang bán'],[2,'Hochiki','Báo cháy','Đầu báo khói quang','SLR-24','Cái',400000,560000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cat = (await A('catalogList', { q: '', size: 50 })).data.rows, X = cat.find(x => x.model === 'MFZL4').code, Y = cat.find(x => x.model === 'SLR-24').code;
  const it = (code, name, qty, unit) => ({ code, name, unit: unit || 'Cái', qty, price: 500000, cost: '', disc_pct: 0 });
  const hdA = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: 'HĐ-48-A', sign_date: await add(-5), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [it(X, 'Bình chữa cháy bột ABC 4kg', 10, 'Bình'), it(Y, 'Đầu báo khói quang', 5), it('', 'Chi phí vận chuyển', 1, 'Chuyến')] })).data.doc;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Bình Dương', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hdB = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj2.id, doc_no: 'HĐ-48-B', sign_date: await add(-90), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [it(X, 'Bình chữa cháy bột ABC 4kg', 2, 'Bình')] })).data.doc;
  const dvLate = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-2) }, items: [{ doc_id: hdA.id, code: X, name: 'Bình', unit: 'Bình', qty: 1 }], force: true })).data;
  const wr = (await A('save', { table: 'warranties', rec: { project_id: pj.id, doc_id: hdA.id, months: 12, start_date: await addMonthsBack(E, 12, 20), items: [{ name: 'Bình ABC 4kg', qty: 4 }] } }));
  const qOld = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8, status: 'Đã gửi', date: await add(-40), valid_days: 30 }, items: [it(X, 'Bình', 1)] })).data.quote;

  console.log('— 1. Hành vi cũ: giao trễ, bảo hành sắp hết, Bỏ qua');
  let r = (await A('todayList', {})).data, items = r.items;
  const dl = items.find(x => x.kind === 'delivery');
  T('giao hàng trễ 2 ngày có trong danh sách', dl && /Giao hàng trễ/.test(dl.title) && dl.late, items);
  const w = items.find(x => x.kind === 'warranty');
  T('bảo hành hết hạn trong 30 ngày có trong danh sách', !!w, { wr, items });
  T('sắp xếp theo ngày (hạn sớm đứng trước)', items.every((x, i) => i === 0 || String(items[i - 1].end_date || '9999') <= String(x.end_date || '9999')));
  await A('taskDone', { ref: w.ref });
  items = (await A('todayList', {})).data.items;
  T('Bỏ qua: mục bảo hành không hiện lại', !items.some(x => x.ref === w.ref));
  T('Bỏ qua 1 mục không ẩn mục khác', items.some(x => x.kind === 'delivery'));
  if (ONLY_OLD) { console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0); }

  console.log('— 2. Báo giá không còn nhắc');
  T('báo giá hết hạn 10 ngày KHÔNG có trong danh sách', !items.some(x => x.kind === 'quote' || /Báo giá/.test(x.title)), items.map(x => x.title));

  console.log('— 3. HĐ / PO chưa đặt mua');
  const buy = items.filter(x => x.kind === 'buy');
  T('HĐ ký 5 ngày trước: 2 dòng chưa đặt mua (không tính dòng chi phí vận chuyển)', buy.length === 1 && /HĐ .*: 2 dòng chưa đặt mua/.test(buy[0].title) && buy[0].link[1] === hdA.id, buy);
  T('HĐ ký 90 ngày trước không nhắc', !buy.some(x => x.link[1] === hdB.id));
  await A('save', { table: 'projects', rec: Object.assign({}, pj, { status: 'Hoàn thành' }) });
  T('dự án Hoàn thành không nhắc đặt mua', !(await A('todayList', {})).data.items.some(x => x.kind === 'buy'));
  await A('save', { table: 'projects', rec: Object.assign({}, pj, { status: 'Đang thực hiện' }) });
  await A('taskDone', { ref: buy[0].ref });
  T('Bỏ qua mục đặt mua → ẩn', !(await A('todayList', {})).data.items.some(x => x.kind === 'buy'));

  console.log('— 4. Tờ khai chưa gắn HĐ');
  const tk = (await A('importSave', { rec: { decl_no: '107700048001', reg_date: await add(-3), release_date: await add(-2), exporter_name: 'Tomoken Co., Ltd' }, items: [{ line_no: 1, description: 'Bình chữa cháy bột ABC 4kg', model: 'ABC4', qty: 10, unit: 'Bình', item_code: X }, { line_no: 2, description: 'Đầu báo khói quang', qty: 5, unit: 'Cái', item_code: Y }] }));
  T('lưu tờ khai thử', tk.ok, tk);
  await A('importSave', { rec: { decl_no: '107700048002', reg_date: await add(-40), exporter_name: 'Hochiki' }, items: [{ line_no: 1, description: 'Đầu báo nhiệt', qty: 3, unit: 'Cái' }] });
  items = (await A('todayList', {})).data.items;
  let tki = items.filter(x => x.kind === 'import');
  T('tờ khai 3 ngày trước: 2 dòng chưa gắn', tki.length === 1 && /107700048001: 2 dòng chưa gắn/.test(tki[0].title), tki);
  T('tờ khai 40 ngày trước không nhắc', !tki.some(x => /107700048002/.test(x.title)));
  const tkId = tk.data && (tk.data.id || (tk.data.decl && tk.data.decl.id));
  const g = (await A('importGet', { id: tkId })).data, hdItems = (await A('get', { table: 'docs', id: hdA.id })).data.items;
  const ar = await A('importAllocSet', { decl_item_id: g.items[0].id, doc_id: hdA.id, doc_item_id: hdItems.find(x => x.code === X).id, qty: 10 });
  T('gắn dòng 1 vào HĐ', ar.ok, ar);
  tki = (await A('todayList', {})).data.items.filter(x => x.kind === 'import');
  T('gắn 1 dòng → còn "1 dòng chưa gắn" (mục mới, không bị Bỏ qua cũ che)', tki.length === 1 && /1 dòng chưa gắn/.test(tki[0].title), tki);

  console.log('— 5. Giao sắp tới mà kho chưa đủ');
  await A('stockVoucherSave', { rec: { kind: 'DAU_KY', date: await add(-60) }, items: [{ item_code: X, qty: 4, cost: 250000 }] });
  // tờ khai trên cũng nhập kho X 10, Y 5 → tồn X = 14, Y = 5 (trừ 1 đã giao? phiếu giao trễ chưa giao nên chưa trừ)
  const stk = (await A('stockAt', { date: td })).data; const q = c0 => (stk.find(x => x.code === c0) || { book_qty: 0 }).book_qty;
  const hx = q(X), hy = q(Y);
  const d1 = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(1) }, items: [{ doc_id: hdA.id, code: X, name: 'Bình', unit: 'Bình', qty: hx - 1 }] , force: true })).data;
  const d2 = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(2) }, items: [{ doc_id: hdA.id, code: X, name: 'Bình', unit: 'Bình', qty: 3 }, { doc_id: hdA.id, code: Y, name: 'Đầu báo', unit: 'Cái', qty: hy }], force: true })).data;
  const d3 = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(10) }, items: [{ doc_id: hdA.id, code: Y, name: 'Đầu báo', unit: 'Cái', qty: 999 }], force: true })).data;
  items = (await A('todayList', {})).data.items; const sh = items.filter(x => x.kind === 'short');
  T('tồn kho đọc được (X, Y > 0)', hx > 1 && hy > 0, { hx, hy });
  T('đợt giao ngày mai đủ hàng → không nhắc', !sh.some(x => x.link[1] === d1.delivery.id), sh);
  T('đợt giao ngày kia: cộng dồn sau đợt trước → thiếu X 2, Y đủ', sh.length === 1 && new RegExp(X + ' thiếu 2\\b').test(sh[0].title) && !new RegExp(Y + ' thiếu').test(sh[0].title), sh);
  T('đợt giao sau 10 ngày không nhắc', sh.length === 1);
  T('đợt giao trễ (hôm qua) vẫn là "Giao hàng trễ", không tính thiếu hàng', items.some(x => x.kind === 'delivery') && !sh.some(x => /trễ/.test(x.title)));

  console.log('— 6. Tình trạng báo giá (tô màu danh sách)');
  const mk = async (days, extra) => (await A('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, vat_pct: 8, status: 'Đã gửi', date: await add(-days), valid_days: 30 }, extra || {}) , items: [it(X, 'Bình', 1)] })).data.quote;
  const qs = { g7: await mk(7), g8: await mk(8), s27: await mk(27), s30: await mk(30), e31: await mk(31), nhap: await mk(50, { status: 'Nháp' }), kchot: await mk(50, { status: 'Không chốt' }), vd0: await mk(25, { valid_days: '' }) };
  const qc = await mk(3); await A('convertQuote', { quote_id: qc.id, type: 'PO' });
  const qv1 = await mk(20); const qv2 = (await A('reviseQuote', { id: qv1.id })).data;
  const L = (await A('list', { table: 'quotes', project_id: pj.id })).data, S = id => (L.find(x => x.id === id) || {}).qstate || {};
  T('gửi đúng 7 ngày: Đã gửi, không tô', S(qs.g7.id).s === 'sent' && !S(qs.g7.id).watch, S(qs.g7.id));
  T('gửi 8 ngày: vàng "Gửi 8 ngày"', S(qs.g8.id).s === 'stale' && S(qs.g8.id).label === 'Gửi 8 ngày' && S(qs.g8.id).watch, S(qs.g8.id));
  T('còn 3 ngày hết hạn: vàng "Còn 3 ngày"', S(qs.s27.id).s === 'soon' && S(qs.s27.id).label === 'Còn 3 ngày', S(qs.s27.id));
  T('hết hạn hôm nay: vàng "Hết hạn hôm nay"', S(qs.s30.id).s === 'soon' && S(qs.s30.id).label === 'Hết hạn hôm nay', S(qs.s30.id));
  T('quá hạn 1 ngày: đỏ "Hết hạn 1 ngày"', S(qs.e31.id).s === 'expired' && S(qs.e31.id).label === 'Hết hạn 1 ngày', S(qs.e31.id));
  T('báo giá cũ 40 ngày: đỏ "Hết hạn 10 ngày"', S(qOld.id).label === 'Hết hạn 10 ngày', S(qOld.id));
  T('Nháp 50 ngày: không tô', S(qs.nhap.id).s === 'draft' && !S(qs.nhap.id).watch, S(qs.nhap.id));
  T('Không chốt: không tô', S(qs.kchot.id).s === 'lost' && !S(qs.kchot.id).watch, S(qs.kchot.id));
  T('ô hạn báo giá trống → mặc định 30 ngày (25 ngày: "Gửi 25 ngày")', S(qs.vd0.id).s === 'stale' && S(qs.vd0.id).left === 5, S(qs.vd0.id));
  T('đã chuyển PO: "Đã chốt"', S(qc.id).s === 'won' && S(qc.id).label === 'Đã chốt', S(qc.id));
  T('nhiều bản: bản cũ = "Đã thay thế", chỉ tô bản mới nhất', S(qv1.id).s === 'old' && S((qv2.quote || qv2).id).s !== 'old', [S(qv1.id), qv2]);
  T('danh sách chung (không lọc dự án) cũng có tình trạng', (await A('list', { table: 'quotes' })).data.every(x => x.qstate && x.qstate.s));

  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

// ngày bắt đầu bảo hành sao cho hết hạn (start + months) rơi vào hôm nay + afterDays
async function addMonthsBack(E, months, afterDays) {
  return E(`(function(){var d=new Date(addD(today(),${afterDays})+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-${months});return d.toISOString().slice(0,10)})()`);
}

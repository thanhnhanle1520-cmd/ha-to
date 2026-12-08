// Bản 55: nhân bản HĐ / PO và đơn mua; gắn tờ khai theo mã; dòng thời gian dự án — kiểm ở máy chủ
// Phần 1 ghi lại hành vi bản 54 cần giữ (PART1=1 chạy được trên bản 54).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const add = n => E(`addD(today(),${n})`);
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],
    [1,'Tomoken','Bình','Bình chữa cháy bột ABC 4kg','MFZL4','Bình',250000,360000,'Đang bán'],
    [2,'Hochiki','Báo cháy','Đầu báo khói quang','SLR-24','Cái',400000,650000,'Đang bán'],
    [3,'Tyco','Sprinkler','Đầu phun sprinkler hướng lên','TY3151','Cái',90000,150000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cat = (await A('catalogList', { q: '', size: 50 })).data.rows, X = cat.find(x => x.model === 'MFZL4').code, Y = cat.find(x => x.model === 'SLR-24').code, Z = cat.find(x => x.model === 'TY3151').code;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Đầu tư Xây dựng Phước Thành' } })).data;
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy dệt Phước Thành', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Văn phòng Phước Thành Quận 3', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const L = (code, name, qty, price, cost, extra) => Object.assign({ code, name, unit: 'Cái', qty, price, cost: cost == null ? '' : cost, cost_list: 0, disc_pct: 0 }, extra || {});
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, doc_no: 'HĐ-55-01', sign_date: await add(-20), delivery_date: await add(5), pay_method: 'Chuyển khoản', terms: [{ name: 'Tạm ứng', pct: 30, days: 0 }, { name: 'Còn lại', pct: 70, days: 30 }] },
    items: [L(X, 'Bình chữa cháy bột ABC 4kg', 10, 360000, null, { cost_list: 250000 }), L(Y, 'Đầu báo khói quang', 6, 650000, 380000, { cost_list: 400000 }), L('', 'Chi phí vận chuyển', 1, 500000)] })).data.doc;
  const hdI = () => A('get', { table: 'docs', id: hd.id }).then(r => r.data.items);
  let its = await hdI(); const I = n => its.find(x => x.name === n);
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Bình Minh' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: await add(-15), vat_pct: 10, status: 'DA_DAT', note: 'Giao tại kho' }, items: [{ project_id: p1.id, doc_id: hd.id, doc_item_id: I('Bình chữa cháy bột ABC 4kg').id, code: X, name: 'Bình ABC 4kg', unit: 'Bình', qty: 4, price: 240000 }] })).data.purchase;
  its = await hdI();

  console.log('— 1. Hành vi bản 54 giữ nguyên');
  const cq0 = (await A('save', { table: 'quotes', rec: { project_id: p1.id, vat_pct: 10, status: 'Đã gửi' }, items: [L(X, 'Bình', 2, 360000)] })).data.quote;
  const cq = (await A('copyQuote', { id: cq0.id })).data;
  T('copyQuote: mã mới, trạng thái Nháp', cq.code !== cq0.code && (await A('get', { table: 'quotes', id: cq.id })).data.quote.status === 'Nháp');
  T('đơn mua "Đã đặt" điền giá mua chốt vào dòng HĐ', num(I('Bình chữa cháy bột ABC 4kg').cost) === 240000 && I('Bình chữa cháy bột ABC 4kg').cost_src === pu.id, I('Bình chữa cháy bột ABC 4kg'));
  const hd2 = await A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, sign_date: await add(-1) }, items: [L(X, 'Bình', 1, 1)] });
  T('dự án: HĐ thứ 2 cùng khách bị chặn', !hd2.ok && /đã có Hợp đồng/.test(hd2.error), hd2);
  const tk = (await A('importSave', { rec: { decl_no: '107700055001', reg_date: await add(-6), release_date: await add(-5), exporter_name: 'Hochiki Asia Pacific' }, items: [
    { line_no: 1, description: 'Smoke detector SLR-24', model: 'SLR-24', qty: 10, unit: 'Cái', item_code: Y, tax_value: 3500000, nk_amount: 350000 },
    { line_no: 2, description: 'Fire extinguisher ABC 4kg', model: 'MFZL4', qty: 3, unit: 'Bình', item_code: X, tax_value: 600000, nk_amount: 0 },
    { line_no: 3, description: 'Sprinkler upright', qty: 50, unit: 'Cái', item_code: Z, tax_value: 2500000, nk_amount: 0 },
    { line_no: 4, description: 'Spare parts', qty: 2, unit: 'Bộ', tax_value: 100000, nk_amount: 0 }] })).data;
  const tkId = tk.id || tk.decl.id; let tg = (await A('importGet', { id: tkId })).data; const TI = n => tg.items.find(x => x.line_no === n);
  const over = await A('importAllocSet', { decl_item_id: TI(4).id, doc_id: hd.id, doc_item_id: I('Chi phí vận chuyển').id, qty: 3 });
  T('importAllocSet: gắn vượt SL tờ khai bị chặn', !over.ok && /chỉ còn 2/.test(over.error), over);
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }

  console.log('— 2. Nhân bản HĐ / PO (bản sao chưa lưu)');
  const before = JSON.stringify([(await A('get', { table: 'docs', id: hd.id })).data.doc, await hdI()]);
  let cd = await A('docCopyDraft', { id: hd.id });
  T('docCopyDraft trả bản sao', cd.ok, cd.error); cd = cd.data;
  T('không chép số HĐ, ngày ký, ngày giao, liên kết báo giá', cd.doc.doc_no === '' && cd.doc.sign_date === '' && cd.doc.delivery_date === '' && cd.doc.source_quote_id === '' && !cd.doc.id && !cd.doc.code, cd.doc);
  T('giữ điều khoản thanh toán, hình thức thanh toán', cd.doc.terms.length === 2 && cd.doc.pay_method === 'Chuyển khoản');
  const cl = n => cd.items.find(x => x.name === n);
  T('dòng hàng không có id cũ; giữ mã, SL, giá bán', cd.items.length === 3 && cd.items.every(x => !x.id && !x.ref_item_id) && cl('Đầu báo khói quang').qty === 6 && cl('Đầu báo khói quang').price === 650000);
  T('giá mua từ đơn mua KHÔNG chép (để trống, còn giá bảng giá)', cl('Bình chữa cháy bột ABC 4kg').cost === '' && cl('Bình chữa cháy bột ABC 4kg').cost_src === '' && cl('Bình chữa cháy bột ABC 4kg').cost_list === 250000, cl('Bình chữa cháy bột ABC 4kg'));
  T('giá mua chốt tay giữ nguyên', cl('Đầu báo khói quang').cost === 380000, cl('Đầu báo khói quang'));
  const onlyY = cd.items.filter(x => x.code === Y);      // PO sao chỉ giữ dòng đầu báo (để phần 4 có 3 dòng chờ cùng mã)
  const sv1 = await A('save', { table: 'docs', rec: Object.assign({}, cd.doc, { type: 'PO', project_id: p2.id, customer_id: '' }), items: onlyY });
  const sv2 = await A('save', { table: 'docs', rec: Object.assign({}, cd.doc, { type: 'PO', project_id: p2.id, customer_id: '' }), items: onlyY });
  T('lưu bản sao 2 lần → 2 PO, mã khác nhau', sv1.ok && sv2.ok && sv1.data.doc.code !== sv2.data.doc.code && /^PO/.test(sv1.data.doc.code), [sv1.error, sv2.error]);
  T('bản sao lưu: ngày ký mặc định hôm nay', sv1.data.doc.sign_date === await E('today()'));
  T('HĐ gốc và dòng hàng không đổi', JSON.stringify([(await A('get', { table: 'docs', id: hd.id })).data.doc, await hdI()]) === before);
  const cd2 = (await A('docCopyDraft', { id: hd.id, type: 'PO', project_id: p2.id })).data;
  T('đổi sang PO + dự án khác: bỏ điều khoản HĐ, khách theo dự án mới', cd2.doc.type === 'PO' && cd2.doc.terms.length === 0 && cd2.doc.customer_id === '' && cd2.doc.project_id === p2.id);
  const cdHD = await A('save', { table: 'docs', rec: cd.doc, items: cd.items });
  T('nhân bản HĐ vào cùng dự án: vẫn chặn HĐ thứ 2 (kiểm như văn bản mới)', !cdHD.ok && /đã có Hợp đồng/.test(cdHD.error));
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', status: 'DA_KY', project_id: p1.id, parent_id: hd.id, sign_date: await add(-2) }, items: [L('', 'Kệ để bình', 2, 200000)] })).data.doc;
  T('PLHD không nhân bản', !(await A('docCopyDraft', { id: pl.id })).ok);
  T('không tìm thấy văn bản → lỗi', !(await A('docCopyDraft', { id: 'D_khong_co' })).ok);

  console.log('— 3. Nhân bản đơn mua');
  const pb = JSON.stringify((await A('purchaseGet', { id: pu.id })).data);
  const c1 = await A('copyPurchase', { id: pu.id }), c2 = await A('copyPurchase', { id: pu.id });
  T('chạy 2 lần → 2 đơn, mã DM mới khác nhau', c1.ok && c2.ok && c1.data.code !== c2.data.code && c1.data.code !== pu.code && /^DM/.test(c1.data.code), [c1, c2]);
  const g1 = (await A('purchaseGet', { id: c1.data.id })).data;
  T('đơn sao: Nháp, ngày đặt hôm nay, không có dự kiến về, không có đợt hàng về', g1.purchase.status === 'NHAP' && g1.purchase.order_date === await E('today()') && !g1.purchase.eta && g1.receipts.length === 0, g1.purchase);
  T('đơn sao: giữ NCC, ghi chú, dòng hàng, giá mua, liên kết dòng HĐ', g1.purchase.supplier_id === ncc.id && g1.purchase.note === 'Giao tại kho' && g1.items.length === 1 && g1.items[0].price === 240000 && g1.items[0].doc_item_id === I('Bình chữa cháy bột ABC 4kg').id);
  T('đơn gốc không đổi', JSON.stringify((await A('purchaseGet', { id: pu.id })).data) === pb);
  its = await hdI();
  T('đơn sao Nháp không đổi giá mua chốt của HĐ', num(I('Bình chữa cháy bột ABC 4kg').cost) === 240000 && I('Bình chữa cháy bột ABC 4kg').cost_src === pu.id);

  console.log('— 4. Gắn tờ khai theo mã');
  // HĐ: ABC4 cần 10, đã đặt 4 → chờ 6; SLR-24 cần 6 → chờ 6; 2 PO bản sao (p2) cũng có SLR-24 chờ 6 mỗi PO → SLR-24 có 3 dòng chờ
  let r = (await A('importAutoAlloc', { decl_id: tkId })).data;
  T('dòng có mã + đúng 1 dòng HĐ chờ → gắn luôn (ABC 4kg: 3 = SL tờ khai)', r.done.length === 1 && r.done[0].line_no === 2 && r.done[0].qty === 3 && r.done[0].doc_code === hd.code, r.done);
  T('mã có 3 dòng chờ → để anh chọn, kèm SL còn chờ', r.choose.length === 1 && r.choose[0].line_no === 1 && r.choose[0].cands.length === 3 && r.choose[0].cands.every(x => x.need === 6), r.choose);
  T('dòng không có HĐ chờ / chưa có mã → báo lý do', r.none.length === 2 && r.none.some(x => x.line_no === 3 && /không có dòng HĐ/.test(x.why)) && r.none.some(x => x.line_no === 4 && /chưa có mã/.test(x.why)), r.none);
  its = await hdI();
  T('gắn xong: giá mua chốt dòng HĐ = bình quân đơn mua + tờ khai', num(I('Bình chữa cháy bột ABC 4kg').cost) === Math.round((4 * 240000 + 3 * 200000) / 7), I('Bình chữa cháy bột ABC 4kg'));
  const r2 = (await A('importAutoAlloc', { decl_id: tkId })).data;
  tg = (await A('importGet', { id: tkId })).data;
  T('chạy lại: không gắn chồng (SL đã gắn giữ 3)', r2.done.length === 0 && TI(2).allocated === 3 && tg.allocs.length === 1, [r2.done, tg.allocs]);
  const ch = r.choose[0], pick = ch.cands.find(x => x.doc_id === hd.id);
  T('chọn tay bằng importAllocSet (dòng HĐ chờ 6)', (await A('importAllocSet', { decl_item_id: ch.decl_item_id, doc_id: pick.doc_id, doc_item_id: pick.doc_item_id, qty: 6 })).ok);
  const r3 = (await A('importAutoAlloc', { decl_id: tkId })).data;
  T('sau khi chọn: còn 4 cái, 2 PO cùng chờ → vẫn để chọn, SL còn lại 4', r3.choose.length === 1 && r3.choose[0].remain === 4 && r3.choose[0].cands.length === 2, r3.choose);
  const po3 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: p1.id, sign_date: await add(-1) }, items: [L(Z, 'Đầu phun sprinkler', 80, 150000)] })).data.doc;
  const r4 = (await A('importAutoAlloc', { decl_id: tkId })).data;
  T('PO mới có mã sprinkler → gắn 50/80', r4.done.length === 1 && r4.done[0].qty === 50 && r4.done[0].doc_code === po3.code, r4.done);
  await A('projectArchive', { id: p2.id, on: true });
  const r5 = (await A('importAutoAlloc', { decl_id: tkId })).data;
  T('dự án lưu trữ không tính là dòng chờ → SLR-24 còn 4 nhưng không còn dòng chờ', r5.choose.length === 0 && r5.none.some(x => x.line_no === 1), r5);
  const rn = await A('importAutoAlloc', { decl_id: 'TK_khong_co' });
  T('tờ khai không có → báo lỗi', !rn.ok && /Không tìm thấy tờ khai/.test(rn.error), rn);

  console.log('— 5. Dòng thời gian dự án');
  await A('save', { table: 'deliveries', rec: { project_id: p1.id, date: await add(-3), status: 'DA_GIAO', place: 'Kho nhà máy' }, items: [{ doc_id: hd.id, doc_item_id: I('Đầu báo khói quang').id, name: 'Đầu báo khói quang', unit: 'Cái', qty: 2 }], force: true });
  await A('save', { table: 'payments', rec: { project_id: p1.id, doc_id: hd.id, date: await add(-4), amount: 1500000, note: 'Tạm ứng đợt 1' } });
  await A('receiptSave', { rec: { purchase_id: pu.id, date: await add(-8) }, items: [{ purchase_item_id: (await A('purchaseGet', { id: pu.id })).data.items[0].id, qty: 4 }] });
  const tl = await A('projectTimeline', { id: p1.id });
  T('projectTimeline chạy được', tl.ok, tl.error);
  const K = {}; tl.data.forEach(e => { K[e.kind] = (K[e.kind] || 0) + 1; });
  T('có đủ loại: báo giá, ký HĐ/PL, đặt mua, hàng về, thông quan, giao, thu tiền, nhật ký', ['quote', 'doc', 'buy', 'recv', 'customs', 'delivery', 'pay', 'log'].every(k => K[k] > 0), K);
  T('mới nhất đứng trước', tl.data.every((e, i) => !i || tl.data[i - 1].date >= e.date));
  T('ký HĐ đúng ngày, có số HĐ và giá trị', tl.data.some(e => e.kind === 'doc' && e.date === hd.sign_date.slice(0, 10) && /HĐ-55-01/.test(e.title) && e.amount > 0), tl.data.filter(e => e.kind === 'doc'));
  T('nhật ký: gắn tờ khai theo mã có trong dòng thời gian', tl.data.some(e => e.kind === 'log' && /Gắn/.test(e.title)), tl.data.filter(e => e.kind === 'log'));
  T('không có nhật ký Tạo / Sửa thường', !tl.data.some(e => e.kind === 'log' && /^(Tạo|Sửa):/.test(e.title)));
  T('mỗi mục có link (trừ nhật ký)', tl.data.filter(e => e.kind !== 'log').every(e => e.link));
  const tlE = (await A('projectTimeline', { id: (await A('save', { table: 'projects', rec: { name: 'Dự án trống chưa có gì', customer_id: cu.id } })).data.id })).data;
  T('dự án trống → danh sách rỗng', Array.isArray(tlE) && tlE.length === 0, tlE);
  console.log('Lỗi console:', JSON.stringify(pg.logs || []).slice(0, 300));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
function num(x) { return Number(x) || 0; }

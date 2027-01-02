// Bản 104: chứng từ đã lưu mở ra ô mờ, chỉ đọc; bấm Sửa mới chỉnh; lưu xong về lại chế độ xem. Chứng từ mới sửa được ngay.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  // Trạng thái khóa của trang đang mở
  const ST = () => E(`(()=>{const ed=document.getElementById('btnEdit'),acts=[...document.querySelectorAll('#acts button')];
    const sv=acts.filter(b=>/^\\s*Lưu/.test(b.textContent));
    const parts=[...document.querySelectorAll('#view .vl-on')];
    const f=[...document.querySelectorAll('#view input,#view select,#view textarea')].filter(e=>e.type!=='hidden'&&parts.some(p=>p.contains(e)));
    const open=f.filter(e=>!e.readOnly&&!e.disabled&&!e.closest(".tplbar,.tl-w"));
    return {edit:!!ed&&!ed.hidden, saveShown:sv.filter(b=>!b.hidden).length, saveAll:sv.length, parts:parts.length, fields:f.length, open:open.map(e=>e.getAttribute('aria-label')||e.name||e.placeholder||e.className).slice(0,6),
      leLock:document.querySelectorAll('#view .le-lock').length, le:document.querySelectorAll('#view table.le').length, locked:!!(S.viewLock&&S.viewLock.locked),
      acts:acts.filter(b=>!b.hidden&&!b.disabled).map(b=>(b.textContent||b.getAttribute('aria-label')||'').trim()).join('|')};})()`);
  const clickEdit = async () => { await E(`document.getElementById('btnEdit').click();1`); await sleep(500); };

  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tomoken','Bình','Bình bột ABC 4kg','ABC4','Bình',165000,210000,'Đang bán'],[2,'Ha To','Tủ','Tủ chữa cháy trong nhà','TCC-01','Cái',1500000,2500000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})();1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Phú Hưng' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Phú Hưng', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const L = [{ name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 20, price: 210000, cost: 165000 }, { name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 3, price: 2500000, cost: 1500000 }];
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: L })).data.quote;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: '104/2026/HĐMB', vat_pct: 10, terms: [{ name: 'Tạm ứng', pct: 100, days: 7, base: 'sign' }] }, items: L })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(1), status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 5 }] })).data;
  const dlId = dl.id || (dl.delivery && dl.delivery.id) || (dl.rec && dl.rec.id);
  const ncc = (await A('supplierSave', { rec: { name: 'NCC Bình Minh 104' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: addD(-3), vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 20, price: 160000 }] })).data.purchase;
  const pk = (await A('stockVoucherSave', { rec: { kind: 'NHAP_KHAC', date: addD(-2), note: 'Nhập mẫu' }, items: [{ item_code: 'SP0001', qty: 4, cost: 160000 }] }));
  const pkId = pk.data && pk.data.voucher && pk.data.voucher.id;
  const tk = (await A('importSave', { rec: { decl_no: '107700104001', reg_date: addD(-5), exporter_name: 'Tomoken Co., Ltd' }, items: [{ line_no: 1, description: 'Bình bột ABC 4kg', qty: 20, unit: 'Bình', tax_value: 3000000, nk_amount: 0 }] })).data;
  const tkId = tk.id || (tk.decl && tk.decl.id);
  T('tạo đủ dữ liệu mẫu', q && hd && dlId && pu && pkId && tkId, { q: !!q, hd: !!hd, dlId, pu: !!pu, pk, tkId });

  console.log('— 1. Báo giá đã lưu');
  await go('#/quote/' + q.id, 3000);
  let s = await ST();
  T('BG: mở ra đang khóa, có nút Sửa, ẩn nút Lưu', s.locked && s.edit && s.saveAll > 0 && s.saveShown === 0, s);
  T('BG: mọi ô trong phần đầu và bảng hàng đều chỉ đọc', s.parts >= 2 && s.fields > 3 && s.open.length === 0, s);
  T('BG: bảng hàng khóa (ẩn thêm dòng, xóa dòng)', s.leLock >= 1, s);
  T('BG: In / Xuất / Sao chép vẫn bấm được', /In|Xuất|Sao chép|PDF|Excel/i.test(s.acts), s.acts);
  await clickEdit(); s = await ST();
  T('BG: bấm Sửa → mở khóa, hiện lại Lưu, ẩn Sửa', !s.locked && !s.edit && s.saveShown > 0 && s.leLock === 0, s);
  const qOpen = await E(`[...document.querySelectorAll('#qtHead input:not([type=hidden]),#qtHead textarea')].filter(e=>!e.readOnly&&!e.disabled).length`);
  T('BG: sau khi Sửa, ô phần đầu nhập được', qOpen > 0, qOpen);
  const qa = await E(`(()=>{const i=[...document.querySelectorAll('#view table.le input')].find(e=>!e.readOnly&&!e.disabled&&e.type!=='hidden');return !!i})()`);
  T('BG: sau khi Sửa, ô trong bảng hàng nhập được', qa);
  // Lưu xong về lại chế độ xem
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP();
  T('BG: bấm Lưu → ở lại báo giá, ô mờ (bản 206)', /^#\/quote\//.test(await E('location.hash')), await E('location.hash'));
  await go('#/quote/' + q.id, 3000); s = await ST();
  T('BG: mở lại sau khi lưu → vẫn ở chế độ xem (khóa)', s.locked && s.edit && s.saveShown === 0, s);

  console.log('— 2. Báo giá mới');
  await go('#/quote/new?project=' + pj.id, 2500);
  s = await ST();
  T('BG mới: sửa được ngay, không có nút Sửa', !s.locked && !s.edit && s.parts === 0, s);

  console.log('— 3. Hợp đồng đã lưu');
  await go('#/doc/' + hd.id, 3500);
  s = await ST();
  T('HĐ: mở ra đang khóa, ô chỉ đọc, ẩn Lưu', s.locked && s.edit && s.saveShown === 0 && s.fields > 3 && s.open.length === 0, s);
  await clickEdit(); s = await ST();
  T('HĐ: bấm Sửa → mở khóa', !s.locked && s.saveShown > 0 && s.leLock === 0, s);
  await go('#/doc/new?project=' + pj.id + '&type=PO', 2500);
  s = await ST();
  T('PO mới: sửa được ngay', !s.locked && !s.edit, s);

  console.log('— 4. Phiếu giao đã lưu');
  await go('#/delivery/' + dlId, 3000);
  s = await ST();
  T('Phiếu giao: khóa, ô chỉ đọc, ẩn Lưu', s.locked && s.edit && s.saveShown === 0 && s.open.length === 0, s);
  await clickEdit(); s = await ST();
  T('Phiếu giao: bấm Sửa → mở khóa', !s.locked && s.saveShown > 0, s);

  console.log('— 5. Đơn mua đã lưu');
  await go('#/purchase/' + pu.id, 3000);
  s = await ST();
  T('Đơn mua: khóa, ô chỉ đọc, ẩn Lưu', s.locked && s.edit && s.saveShown === 0 && s.fields > 1 && s.open.length === 0, s);
  await clickEdit(); s = await ST();
  const puOpen = await E(`[...document.querySelectorAll('#view input:not([type=hidden])')].filter(e=>!e.readOnly&&!e.disabled).length`);
  T('Đơn mua: bấm Sửa → mở khóa, ô nhập được', !s.locked && s.saveShown > 0 && puOpen > 0, { s, puOpen });

  console.log('— 6. Phiếu kho đã lưu');
  await go('#/stockv/' + pkId, 3000);
  s = await ST();
  T('Phiếu kho: khóa, ô chỉ đọc, ẩn Lưu', s.locked && s.edit && s.saveShown === 0 && s.fields > 1 && s.open.length === 0, s);
  await clickEdit(); s = await ST();
  const pkOpen = await E(`[...document.querySelectorAll('#view tbody input')].filter(e=>!e.readOnly&&!e.disabled).length`);
  T('Phiếu kho: bấm Sửa → dòng hàng nhập được', !s.locked && pkOpen > 0, { s, pkOpen });

  console.log('— 7. Tờ khai đã lưu');
  await go('#/import/' + tkId, 3500);
  s = await ST();
  T('Tờ khai: khóa, ô chỉ đọc, ẩn Lưu', s.locked && s.edit && s.saveShown === 0 && s.fields > 1 && s.open.length === 0, s);
  await clickEdit(); s = await ST();
  T('Tờ khai: bấm Sửa → mở khóa', !s.locked && s.saveShown > 0, s);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP();
  s = await ST();
  T('Tờ khai: lưu xong ở lại trang → về lại chế độ xem (khóa)', (await E('location.hash')) === '#/import/' + tkId && s.locked && s.edit && s.saveShown === 0, s);

  console.log('— 8. Ctrl+S khi đang xem');
  await go('#/quote/' + q.id, 3000);
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,bubbles:true}));1`); await sleep(400);
  const tt = await E(`[...document.querySelectorAll('#toasts .toast')].map(x=>x.textContent).join('|')`);
  T('Ctrl+S khi đang xem → nhắc bấm Sửa, không lưu', /bấm Sửa/.test(tt), tt);
  const errs = pg.logs.filter(x => !/favicon|manifest|serviceWorker|Not implemented/i.test(x));
  T('không có lỗi console mới', errs.length === 0, errs.slice(0, 5));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.kill && c.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

// Bản 52 (giao diện): ô Dự án có "Theo khách", ô Công trình (gõ / chọn gợi ý), đổi dự án khi chưa chuyển HĐ, khóa khi đã chuyển; phím tắt
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const L = [{ name: 'Bình chữa cháy bột ABC 8kg', unit: 'Bình', qty: 2, price: 300000, cost: 200000, disc_pct: 0 }];
  const cA = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY TNHH CƠ ĐIỆN KIM PHÚC' } })).data;
  const cB = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây lắp Hòa Bình Mới' } })).data;
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy dệt Phước Long', customer_id: cA.id, status: 'Đang chào giá' } })).data;
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Trường tiểu học An Phú', customer_id: cB.id, status: 'Đang chào giá' } })).data;
  const qOld = (await A('save', { table: 'quotes', rec: { project_id: p1.id, customer_id: cA.id, site: 'Xưởng nhuộm số 2', status: 'Nháp' }, items: L })).data.quote;
  await E(`reloadLookups()`); await sleep(800);
  const get = id => A('get', { table: 'quotes', id }).then(r => r.data.quote);
  const lab = t => `[...document.querySelectorAll('#view label')].find(l=>l.textContent.trim().startsWith(${JSON.stringify(t)}))`;
  const inp = t => `(${lab(t)}.querySelector('select.ss-sel')||${lab(t)}.querySelector('select,input,textarea'))`;   // bản 69: ô chọn gõ lọc → lấy select gốc
  const save = async () => { await E(`[...document.querySelectorAll('#acts button.pri')].find(b=>b.textContent==='Lưu').click()`); await sleep(1800); };

  console.log('— 1. Báo giá mới theo khách, gõ công trình');
  await E(`location.hash='#/quote/new'`); await sleep(2200);
  const o0 = await E(`[...${inp('Dự án')}.options].map(o=>o.textContent)`);
  T('ô Dự án có "Theo khách (không có dự án)" đứng đầu, không có hồ sơ "Theo khách – …"', o0[1] === 'Theo khách (không có dự án)' && !o0.some(x => /Theo khách –/.test(x)), o0);
  await E(`(()=>{const s=${inp('Dự án')};s.value='__LE';s.dispatchEvent(new Event('change',{bubbles:true}));const k=${inp('Khách hàng nhận')};k.value=${JSON.stringify(cA.id)};k.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(900);
  T('chú thích: theo khách để trống thì không in Công trình', /không in dòng Công trình/.test(await E(`${inp('Công trình')}.placeholder`)));
  const dl = await E(`[...document.querySelectorAll('#dl_site option')].map(o=>o.value)`);
  T('gợi ý công trình của khách: tên đã dùng + tên dự án', dl.includes('Xưởng nhuộm số 2') && dl.includes('Nhà máy dệt Phước Long'), dl);
  await E(`(()=>{const s=${inp('Công trình')};s.value='Kho xưởng Bình Dương';s.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await E(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/dòng trống/i.test(x.textContent));b.click();return 1})()`); await sleep(300);
  await E(`(()=>{const tr=document.querySelector('table.le tbody tr');const n=tr.querySelector('textarea[data-k="name"]');n.value='Bình CO2 5kg';n.dispatchEvent(new Event('input',{bubbles:true}));const q=tr.querySelector('input[data-num]');q.value='2';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await pg.shot(SHOT + '/ui52_bg_theo_khach.png');
  await save(); await NOPOP();
  const ql = (await A('list', { table: 'quotes' })).data.filter(x => x.site === 'Kho xưởng Bình Dương');
  const leA = (await A('ensureRetail', { customer_id: cA.id })).data;
  T('lưu: vào hồ sơ theo khách của khách, công trình đã gõ', ql.length === 1 && ql[0].project_id === leA.id, ql.map(x => [x.project_id, x.site]));
  const pv = (await A('export', { kind: 'quote', id: ql[0].id, format: 'html' })).data.html;
  T('bản in: Công trình = Kho xưởng Bình Dương, không còn "Theo khách –"', /Công trình:<\/td><td[^>]*>Kho xưởng Bình Dương</.test(pv) && !/Theo khách –/.test(pv));

  console.log('— 2. Mở lại báo giá theo khách: đổi khách, đổi sang dự án');
  await E(`location.hash='#/quote/${ql[0].id}'`); await sleep(2200); await SUA();
  T('mở lại: ô Dự án = Theo khách, sửa được', await E(`${inp('Dự án')}.value==='__LE'&&!${inp('Dự án')}.disabled&&!${inp('Khách hàng nhận')}.disabled`));
  await E(`(()=>{const s=${inp('Dự án')};s.value=${JSON.stringify(p2.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(500);
  T('chọn dự án: khách tự đổi theo dự án, chú thích in tên dự án', await E(`${inp('Khách hàng nhận')}.value`) === cB.id && /Trường tiểu học An Phú/.test(await E(`${inp('Công trình')}.placeholder`)));
  await save(); await NOPOP();
  T('lưu: báo giá chuyển sang dự án mới', (await get(ql[0].id)).project_id === p2.id, (await get(ql[0].id)).project_id);

  console.log('— 3. Báo giá đã chuyển HĐ / PO: khóa');
  await A('save', { table: 'quotes', rec: Object.assign({}, await get(qOld.id), { status: 'Đã gửi' }), items: L });
  const cv = await A('convertQuote', { quote_id: qOld.id, type: 'PO', doc_no: 'PO-52' });
  await E(`location.hash='#/quote/${qOld.id}'`); await sleep(2200);
  T('ô Dự án, Khách khóa + chú thích; ô Công trình vẫn sửa được', cv.ok && await E(`${inp('Dự án')}.disabled&&${inp('Khách hàng nhận')}.disabled&&!!document.querySelector('#pjLock')&&!${inp('Công trình')}.disabled`), cv.error);
  await pg.shot(SHOT + '/ui52_bg_da_chuyen.png');
  if (process.env.ONLY_BG === '1') { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }
  console.log('— 4. Tìm nhanh thêm mã hàng, tờ khai, đơn mua, nhà cung cấp');
  await NOPOP();
  const cat = await A('catalogSave', { rec: { code: 'BCC-ABC8', name: 'Bình chữa cháy bột ABC 8kg', unit: 'Bình', brand: 'Tomoken', sale: 350000, cost: 250000 } });
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Tân Phong', tax_code: '0312345678' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, sign_date: await E('today()'), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: 'Bình ABC 8kg', unit: 'Bình', qty: 5, price: 300000, cost: 200000 }] })).data.doc;
  const hdi = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const po = await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: await E('today()'), vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: p1.id, doc_id: hd.id, doc_item_id: hdi.id, name: 'Bình ABC 8kg', unit: 'Bình', qty: 5, price: 200000 }] });
  T('dữ liệu thử: đơn mua lưu được', po.ok, po.error);
  const tk = await A('importSave', { rec: { decl_no: '107700052001', reg_date: await E('today()'), exporter_name: 'Hochiki Asia Pacific' }, items: [{ line_no: 1, description: 'Đầu báo khói', qty: 8, unit: 'Cái', tax_value: 4000000, nk_amount: 400000 }] });
  const s1 = (await A('search', { q: 'Tân Phong' })).data;
  T('tìm tên NCC → nhà cung cấp + đơn mua của NCC', s1.suppliers.length === 1 && s1.purchases.length >= 1, s1);
  const s2 = (await A('search', { q: '107700052001' })).data;
  T('tìm số tờ khai → tờ khai', s2.imports.length === 1 && /107700052001/.test(s2.imports[0].label), s2.imports);
  const s3 = (await A('search', { q: 'BCC-ABC8' })).data;
  T('tìm mã hàng → mã trong Bảng giá (hoặc báo rõ Bảng giá lỗi)', (cat.ok && s3.items.length >= 1 && s3.items[0].id === 'BCC-ABC8') || (!cat.ok && s3.errors.length === 1 && /Bảng giá/.test(s3.errors[0])), [cat.error, s3.items, s3.errors]);
  const s4 = (await A('search', { q: 'Kho xưởng' })).data;
  T('tìm theo công trình của báo giá', s4.quotes.length >= 1 && /Kho xưởng/.test(s4.quotes[0].sub), s4.quotes);
  await E(`location.hash='#/tasks'`); await sleep(1200);
  await E(`(()=>{const i=document.querySelector('#gs');i.focus();i.value='Tân Phong';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(1200);
  const dd = await E(`document.querySelector('#gsw .dd').textContent`);
  T('ô tìm nhanh hiện nhóm Nhà cung cấp, Đơn mua', /Nhà cung cấp/.test(dd) && /Đơn mua/.test(dd), dd.slice(0, 200));
  await pg.shot(SHOT + '/ui52_tim_nhanh.png');
  await E(`[...document.querySelectorAll('#gsw .dd .it')].find(x=>/Tân Phong/.test(x.textContent)&&!/^DM/.test(x.textContent)).dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))`); await sleep(1800);
  T('chọn NCC → trang Nhà cung cấp mở sẵn hộp NCC đó', /suppliers/.test(await E('location.hash')) && /Tân Phong/.test(await E(`[...document.querySelectorAll('#modals .ov input')].map(x=>x.value).join('|')`)), [await E('location.hash'), await E(`[...document.querySelectorAll('#modals .ov input')].map(x=>x.value).join('|')`)]);
  await NOPOP();
  await E(`(()=>{const i=document.querySelector('#gs');i.focus();i.value='107700052001';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(1200);
  await E(`document.querySelector('#gsw .dd .it').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))`); await sleep(1800);
  T('chọn tờ khai → mở tờ khai', /#\/import\//.test(await E('location.hash')), await E('location.hash'));

  console.log('— 5. Phím tắt');
  const key = (k, o) => E(`(()=>{const t=document.activeElement||document.body;const e=new KeyboardEvent('keydown',Object.assign({key:${JSON.stringify(k)},bubbles:true,cancelable:true},${JSON.stringify(o || {})}));t.dispatchEvent(e);return e.defaultPrevented})()`);
  await E(`location.hash='#/tasks'`); await sleep(1200); await E(`document.activeElement&&document.activeElement.blur()`);
  await key('/'); T('/ → con trỏ vào ô Tìm nhanh', await E(`document.activeElement.id`) === 'gs');
  await key('n'); T('đang gõ trong ô: phím N không làm gì', await E(`!document.querySelector('#modals .ov')&&document.activeElement.id==='gs'`));
  await E(`document.activeElement.blur()`); await key('?');
  T('? → bảng phím tắt', await E(`!!document.querySelector('#kbHelp')&&/Ctrl/.test(document.querySelector('#kbHelp').textContent)`));
  await pg.shot(SHOT + '/ui52_phim_tat.png');
  await key('Escape'); await sleep(300); T('Esc đóng bảng phím tắt', await E(`!document.querySelector('#kbHelp')`));
  await E(`location.hash='#/suppliers'`); await sleep(1500); await E(`document.activeElement&&document.activeElement.blur()`);
  await key('n'); await sleep(400);
  T('N ở danh sách NCC → mở hộp thêm NCC', /nhà cung cấp/i.test(await E(`(document.querySelector('#modals .ov')||{}).textContent||''`)));
  await NOPOP();
  // Ctrl+S trên báo giá: sửa công trình rồi lưu bằng phím
  await E(`location.hash='#/quote/${qOld.id}'`); await sleep(2200); await SUA();
  await E(`(()=>{const s=${inp('Công trình')};s.focus();s.value='Xưởng nhuộm số 3';s.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  const pv1 = await key('s', { ctrlKey: true }); await sleep(2000);
  T('Ctrl+S trong ô nhập → lưu báo giá (chặn hộp Lưu trang của trình duyệt)', pv1 && (await get(qOld.id)).site === 'Xưởng nhuộm số 3', [pv1, (await get(qOld.id)).site]);
  await NOPOP();
  await E(`location.hash='#/tasks'`); await sleep(1200); await E(`document.activeElement&&document.activeElement.blur()`);
  const pv2 = await key('s', { ctrlKey: true }); await sleep(300);
  T('Ctrl+S ở trang không có nút Lưu: báo nhẹ, không lỗi', pv2 && /không có nút Lưu/.test(await E(`[...document.querySelectorAll('.toast')].map(x=>x.textContent).join('|')`)));
  await NOPOP();
  // Ctrl+Enter trong hộp thoại: bấm nút chính; không bấm nút Xóa
  await E(`(()=>{window.__ok=0;window.__del=0;modal({title:'Thử',body:h('input',{id:'kt'}),buttons:[{label:'Xóa',cls:'dng',fn:function(c){__del++;c()}},{label:'Lưu',cls:'pri',fn:function(c){__ok++;c()}}]});document.querySelector('#kt').focus();return 1})()`);
  await key('Enter', { ctrlKey: true }); await sleep(300);
  T('Ctrl+Enter trong hộp thoại → nút chính, không bấm Xóa', await E(`__ok===1&&__del===0&&!document.querySelector('#modals .ov')`), await E(`[__ok,__del]`));
  await E(`confirmBox('Xóa thử?',function(){window.__del2=1},'Xóa')`); await sleep(300);
  await key('Enter', { ctrlKey: true }); await key('s', { ctrlKey: true }); await sleep(300);
  T('hộp xác nhận xóa: Ctrl+Enter / Ctrl+S không tự xóa', await E(`!window.__del2`));
  await NOPOP();
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

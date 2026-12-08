// Bản 74 — dán cột Excel vào bảng dòng hàng (như Excel) + hộp nhập: cột Model/Đơn giá, dòng không SL, dò tên gần giống, thêm hàng mới vào Bảng giá
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  // Bảng giá thử: SP0004/SP0005 cùng model MFZ4 (khác size), SP0006 cùng model AB-8 nhưng ngừng bán, SP0007 + SP0008 trùng tên
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','Kích cỡ','Xuất xứ','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],
    [1,'Tyco','Sprinkler','Đầu phun sprinkler hướng lên 74°C K5.6','TY7126','','Mỹ','Cái',450000,600000,'Đang bán'],
    [2,'Walter','Lăng phun','Lăng phun chữa cháy cố định DN100','FFM-1','','Đức','Cái',9000000,12000000,'Đang bán'],
    [3,'Ha To','Tủ','Tủ chữa cháy trong nhà','TCC-01','','Việt Nam','Cái',1500000,2500000,'Đang bán'],
    [4,'Mitsuboshi','Bình','Bình chữa cháy bột ABC','MFZ4','4kg','Trung Quốc','Bình',180000,260000,'Đang bán'],
    [5,'Mitsuboshi','Bình','Bình chữa cháy bột ABC','MFZ4','8kg','Trung Quốc','Bình',260000,380000,'Đang bán'],
    [6,'Tomoken','Bình','Bình chữa cháy bột ABC 8kg (mẫu cũ)','AB-8','8kg','Nhật','Bình',300000,420000,'Ngừng bán'],
    [7,'Ha To','Phụ kiện','Van góc D50','VG50','','Việt Nam','Cái',150000,220000,'Đang bán'],
    [8,'Ha To','Phụ kiện','Van góc D50','','','Việt Nam','Cái',160000,230000,'Đang bán']];
    sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Hòa Bình' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư Sunrise Q7', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>{const g=k=>{const i=t.querySelector('input[data-k="'+k+'"]');return i?i.value:null};return {name:g('name'),unit:g('unit'),qty:g('qty'),price:g('price'),model:g('model')}})`);
  const pasteOn = (sel, t) => E(`(()=>{const el=${sel};const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});el.dispatchEvent(ev);return ev.defaultPrevented})()`);
  const cell = (i, k) => `document.querySelector('table.le tbody input[data-k="${k}"][data-i="${i}"]')`;
  const toastTxt = () => E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' || ')`);
  const go = async hs => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(600); if (await E(`!!document.getElementById('leaveBox')`)) await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); await sleep(2500); await NOPOP(); };

  console.log('— 1. Đọc vùng dán / file mẫu (Js_import)');
  let P = await E(`(()=>{const g=qiPaste('STT\\tMã HA TO\\tModel\\tTên hàng\\tHãng\\tĐVT\\tSL\\tĐơn giá\\tGhi chú\\n1\\t\\tTY7126\\tĐầu phun\\tTyco\\tCái\\t120\\t95.000\\t\\n2\\tSP0004\\t\\tBình 4kg\\t\\tBình\\t\\t\\t\\n3\\t\\t\\tLăng phun D13\\t\\tCái\\t\\t185.000\\t\\n');const hi=qiHeaderAt(g);const ro=qiAutoRoles(g,hi);return {hi,ro,rows:qiRows(g,ro,hi)}})()`);
  T('file mẫu mới 9 cột: nhận Mã HA TO, Model, Đơn giá', P.hi === 0 && JSON.stringify(P.ro) === JSON.stringify(['', 'code', 'model', 'name', 'brand', 'unit', 'qty', 'price', 'note']), P.ro);
  T('đơn giá kiểu VN "95.000" → 95000, model riêng', P.rows[0].price === 95000 && P.rows[0].model === 'TY7126' && P.rows[0].qty === 120, P.rows[0]);
  T('dòng có mã HA TO, trống SL (có cột SL) → vẫn là dòng mục như bản 54', P.rows[1].kind === 'muc', P.rows[1]);
  T('dòng có Đơn giá nhưng trống SL → là dòng hàng (SL trống)', P.rows[2].kind === 'item' && P.rows[2].qty === '' && P.rows[2].price === 185000, P.rows[2]);
  const one = 'Tủ trong nhà 1200*1200*400\nHộp đựng phương tiện\nCuộn vòi D50 - 20 m\nLăng phun D13\nVan góc kèm van giảm áp D50\nHọng tiếp nước 2 cửa D65\nTrụ chữa cháy ngoài nhà 3 cửa\nTủ ngoài nhà 500*700*200\nCuộn vòi D65 - 20 m\nLăng phun D19\nBình chữa cháy ABC 8kg\nVan góc DN65';
  P = await E(`(()=>{const g=qiPaste(${JSON.stringify(one)});const hi=qiHeaderAt(g);const ro=qiAutoRoles(g,hi);return {hi,ro,rows:qiRows(g,ro,hi)}})()`);
  T('dán 1 cột 12 tên hàng (ảnh anh gửi) → 12 dòng hàng, không còn "Dòng mục"', P.rows.length === 12 && P.rows.every(r => r.kind === 'item' && r.qty === ''), P.rows.map(r => r.kind));
  P = await E(`(()=>{const g=qiPaste('I. HỆ THỐNG CHỮA CHÁY\\nLăng phun D13\\nVan góc D50\\n');const ro=qiAutoRoles(g,-1);return qiRows(g,ro,-1)})()`);
  T('1 cột tên: đề mục chữ hoa vẫn bỏ qua', P[0].kind === 'muc' && P[1].kind === 'item' && P.length === 3, P);
  P = await E(`(()=>{const g=qiPaste('Lăng phun D13\\t10\\t185.000\\nVan góc D50\\t5\\t420.000\\nTrụ 3 cửa\\t1\\t8.900.000\\n');return qiAutoRoles(g,-1)})()`);
  T('không tiêu đề: cột số lớn → Đơn giá, cột số nhỏ → SL', JSON.stringify(P) === JSON.stringify(['name', 'qty', 'price']), P);
  P = await E(`(()=>{const g=qiPaste('Tên\\tĐơn giá\\nLăng phun\\tabc\\n');const hi=qiHeaderAt(g);return qiRows(g,qiAutoRoles(g,hi),hi)})()`);
  T('đơn giá "abc" → lỗi rõ', P.some(r => /Đơn giá "abc" không phải số/.test(r.err || '')), P);
  P = await E(`(()=>{const g=qiPaste('STT\\tModel\\tTên hàng\\tSL\\n1\\tMFZ4\\tBình\\t2\\n');const hi=qiHeaderAt(g);return qiAutoRoles(g,hi)})()`);
  T('chỉ có cột Model (file bản 54) → vẫn là "Mã / Model"', JSON.stringify(P) === JSON.stringify(['', 'code', 'name', 'qty']), P);

  console.log('— 2. Máy chủ: dò tên gần giống + thêm mã không nhân đôi');
  const MT = async r => (await A('quoteMatchLines', { customer_id: cu.id, rows: r })).data;
  let m = await MT([{ name: 'Đầu phun sprinkler hướng lên 68 độ' }, { model: 'XYZ-9', name: 'Lăng phun chữa cháy cố định DN100 loại mới' }, { name: 'Lăng' }, { name: 'Ống thép mạ kẽm D100' }, { model: 'TY7126', name: 'tên khác hẳn' }, { name: 'Tủ chữa cháy trong nhà' }]);
  T('tên gần giống → Cần chọn (không tự chọn), có ghi chú', m[0].status === 'pick' && m[0].by === 'gan' && m[0].cands[0].code === 'SP0001' && /gần giống/.test(m[0].note), m[0]);
  T('model không có trong Bảng giá → dò tiếp theo tên', m[1].status === 'pick' && m[1].cands[0].code === 'SP0002', m[1]);
  T('tên 1 chữ → không dò gần giống', m[2].status === 'none', m[2].status);
  T('không giống gì → Chưa có mã', m[3].status === 'none', m[3].status);
  T('model khớp thì tên khác vẫn khớp theo model', m[4].status === 'ok' && m[4].by === 'model' && m[4].item.code === 'SP0001', m[4]);
  T('tên trùng hẳn vẫn khớp như cũ', m[5].status === 'ok' && m[5].item.code === 'SP0003', m[5]);
  const r1 = await A('catalogAddMany', { dedupe: 1, from: 'quote', rows: [{ key: 1, name: 'Ống thép mạ kẽm D100', unit: 'm' }, { key: 2, name: 'Ống thép mạ kẽm  d100', unit: 'm' }] });
  T('thêm mã: 2 dòng giống nhau trong 1 lần → 1 mã', r1.ok && r1.data[0].code === r1.data[1].code && !r1.data[0].existed && r1.data[1].existed, r1);
  const r2 = await A('catalogAddMany', { dedupe: 1, from: 'quote', rows: [{ key: 1, name: 'Ống thép mạ kẽm D100', unit: 'm' }] });
  T('gửi lại (mất mạng giữa chừng) → trả mã cũ, không thêm', r2.ok && r2.data[0].code === r1.data[0].code && r2.data[0].existed, r2);
  const r3 = await A('catalogAddMany', { rows: [{ name: 'Ống thép mạ kẽm D100', unit: 'm' }] });
  T('không có dedupe (tờ khai, đơn mua) → giữ như cũ: thêm mã mới', r3.ok && r3.data[0].code !== r1.data[0].code, r3);
  await A('catalogRemove', { codes: [r3.data[0].code] });

  console.log('— 3. Hộp nhập: dán tên + giá, thêm vào Bảng giá, giữ tên');
  await go('#/quote/new?project=' + pj.id);
  await E(`document.querySelector('#btnQImp').click()`); await sleep(400);
  await pasteOn(`document.querySelector('#qiPaste')`, 'Tủ chữa cháy trong nhà\t2.400.000\nĐầu phun sprinkler hướng lên 68 độ\t95.000\nCuộn vòi chữa cháy D50 20m Việt Nam\t650.000\nCuộn vòi chữa cháy D50 20m Việt Nam\t650.000\n');
  await sleep(1500);
  const sm = () => E(`document.querySelector('.qisum').textContent`);
  T('tóm tắt: 1 khớp · 1 cần chọn · 2 chưa có mã (2 thêm vào Bảng giá)', /^1 khớp · 1 cần chọn · 2 chưa có mã \(2 thêm vào Bảng giá\)/.test(await sm()), await sm());
  T('bảng xem trước có cột Đơn giá', /2\.400\.000/.test(await E(`document.querySelector('table.qit').textContent`)) && await E(`[...document.querySelectorAll('table.qit thead th')].some(t=>t.textContent==='Đơn giá')`));
  T('có chữ hướng dẫn ngắn', /Chỉ cần cột Tên hàng hoặc Model/.test(await E(`document.querySelector('.qi').textContent`)));
  await E(`[...document.querySelectorAll('table.qit tbody tr.qi-pick button')].find(b=>b.textContent==='Chọn mã').click()`); await sleep(300);
  T('Cần chọn có nút "Thêm mới vào Bảng giá"', await E(`[...document.querySelectorAll('.qibox button')].some(b=>b.textContent==='Thêm mới vào Bảng giá')`));
  await E(`document.querySelector('table.qicand tbody tr button.qich').click()`); await sleep(300);
  T('chọn mã gần giống → có ô "Giữ tên trong file"', await E(`[...document.querySelectorAll('.qikn')].some(l=>/Giữ tên trong file/.test(l.textContent))`));
  await E(`(()=>{const l=[...document.querySelectorAll('.qikn')].find(l=>/Giữ tên trong file/.test(l.textContent));l.querySelector('input').click();return 1})()`);
  await pg.shot(SHOT + '/ui74_2_hop_nhap.png');
  await E(`document.querySelector('.mf button.pri').click()`); await sleep(2000);
  let L = await rows();
  T('thêm 4 dòng, SL trống = 1', L.length === 4 && L.every(x => x.qty === '1'), L);
  T('giá trong file thắng giá Bảng giá (2.400.000, không phải 2.500.000)', L[0].price === '2.400.000' && L[0].name === 'Tủ chữa cháy trong nhà', L[0]);
  T('"Giữ tên trong file" → tên dòng theo file, mã theo Bảng giá', L[1].name === 'Đầu phun sprinkler hướng lên 68 độ' && L[1].model === 'TY7126' && L[1].price === '95.000', L[1]);
  const cat2 = await MT([{ name: 'Cuộn vòi chữa cháy D50 20m Việt Nam' }]);
  T('hàng chưa có → đã thêm 1 mã vào Bảng giá (2 dòng giống nhau dùng chung mã)', cat2[0].status === 'ok' && /^SP\d+$/.test(cat2[0].item.code), cat2[0]);
  T('thông báo có số mã mới', /1 mã mới vào Bảng giá/.test(await toastTxt()), await toastTxt());
  await NOPOP(); await E(`[...document.querySelectorAll('#acts button.pri')].find(b=>b.textContent==='Lưu').click()`); await sleep(2000);
  const qs0 = (await A('list', { table: 'quotes' })).data || [];
  T('Lưu báo giá nhập từ hộp', qs0.length === 1, qs0.length);

  console.log('— 4. Dán cột Excel thẳng vào bảng dòng hàng');
  await go('#/quote/new?project=' + pj.id);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click()`); await sleep(200);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click()`); await sleep(200);
  T('dán 1 ô chữ bình thường → để trình duyệt dán', (await pasteOn(cell(0, 'unit'), 'Cái')) === false);
  await E(`${cell(0, 'name')}.focus()`); await sleep(200);
  T('ô Tên hàng mở khung chữ', await E(`!!document.getElementById('growBox')`));
  const names = ['Lăng phun D13', 'Van góc kèm van giảm áp D50', 'Họng tiếp nước 2 cửa D65', 'Trụ chữa cháy ngoài nhà 3 cửa', 'Bình chữa cháy ABC 8kg'];
  T('dán 5 tên vào khung chữ ô Tên dòng 1 → chặn dán thường', await pasteOn(`document.getElementById('growBox')`, names.join('\r\n') + '\r\n'));
  await sleep(300); L = await rows();
  T('5 tên điền xuống dòng 1–5, tự thêm 3 dòng', L.length === 5 && L.map(x => x.name).join('|') === names.join('|'), L.map(x => x.name));
  T('thông báo "Đã dán 5 ô vào cột Tên hàng (dòng 1–5), thêm 3 dòng mới" + Hoàn tác', /Đã dán 5 ô vào cột Tên hàng \(dòng 1–5\), thêm 3 dòng mới/.test(await toastTxt()) && /Hoàn tác/.test(await toastTxt()), await toastTxt());
  await NOPOP();
  await pasteOn(cell(1, 'price'), '420.000\n2.350.000\n8.900.000\n310.000\n');
  await sleep(300); L = await rows();
  T('dán cột Đơn giá từ dòng 2 → dòng 2–5, dấu chấm nghìn', L[0].price === '0' && L.slice(1).map(x => x.price).join('|') === '420.000|2.350.000|8.900.000|310.000', L.map(x => x.price));
  T('Thành tiền + tổng cập nhật', /11\.980\.000/.test(await E(`document.querySelector('table.le tfoot').textContent`)), await E(`document.querySelector('table.le tfoot tr').textContent`));
  await E(`document.querySelector('table.le').scrollIntoView({block:'center'});1`); await sleep(200);
  await pg.shot(SHOT + '/ui74_1_dan_cot.png');
  await NOPOP();
  await pasteOn(cell(0, 'unit'), 'Cái\t10\nCái\t10\nBộ\t1\n');
  await sleep(300); L = await rows();
  T('dán 2 cột (ĐVT + SL) cùng lúc', L[0].unit === 'Cái' && L[0].qty === '10' && L[2].unit === 'Bộ' && L[2].qty === '1' && L[3].unit === '', L.map(x => [x.unit, x.qty]));
  await NOPOP();
  await pasteOn(cell(3, 'qty'), '2\nabc\n');
  await sleep(300); L = await rows();
  T('ô không phải số → bỏ qua, báo lỗi rõ; ô khác vẫn dán', L[3].qty === '2' && L.length === 5 && /Bỏ qua 1 ô không phải số: SL dòng 5: "abc"/.test(await toastTxt()), [L.map(x => x.qty), await toastTxt()]);
  await NOPOP();
  await E(`LE_ACTIVE.undo()`); await sleep(200); L = await rows();
  T('Hoàn tác: cả lần dán quay lại 1 bước', L[3].qty === '1', L.map(x => x.qty));
  await E(`LE_ACTIVE.undo()`); await E(`LE_ACTIVE.undo()`); await E(`LE_ACTIVE.undo()`); await sleep(200); L = await rows();
  T('Hoàn tác hết → về 2 dòng trống', L.length === 2 && !L[0].name, L);
  await NOPOP();
  await pasteOn(cell(0, 'name'), names.slice(0, 3).join('\n'));
  await E(`[...document.querySelectorAll('#acts button.pri')].find(b=>b.textContent==='Lưu').click()`); await sleep(2000);
  const qs = (await A('list', { table: 'quotes' })).data || []; const qn = qs.find(x => x.id !== qs0[0].id);
  const QI = qn ? (await A('get', { table: 'quotes', id: qn.id })).data.items : [];
  T('Lưu: 3 dòng đã dán ghi đúng', QI.length === 3 && QI[2].name === names[2], QI.map(x => x.name));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

// Bản 54: nhập hàng vào báo giá — C điền tay nhanh, A file mẫu, B dán vùng ô; bộ khớp mã quoteMatchLines_ (Code.gs)
// Phần 1 ghi lại hành vi bản 53 cần giữ (PART1=1 chạy được trên bản 53).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  await pg.ev(`(()=>{const v=viewLock;viewLock=function(o){const c=v(o);if(c&&c.locked)c.unlock();return c};return 1})()`);      // bản 104: bài này kiểm chức năng sửa → chứng từ đã lưu mở sẵn chế độ sửa (như bấm Sửa)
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
  const lines = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>[...t.querySelectorAll('input')].map(i=>i.value))`);
  const q = `document.querySelector('.pick input[type=search]')`;
  const typeQ = async v => { await E(`(()=>{const q=${q};q.focus();q.value=${JSON.stringify(v)};q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(900); };

  console.log('— 1. Hành vi bản 53 giữ nguyên');
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500); await NOPOP();
  await typeQ('TY7126');
  T('gõ model → danh sách gợi ý có hàng', /Đầu phun sprinkler/.test(await E(`document.querySelector('.pick .dd').textContent`)));
  await E(`document.querySelector('.pick .dd > div:not(.mut)').click()`); await sleep(300);
  let L = await lines();
  T('bấm gợi ý → thêm 1 dòng, SL 1, đơn giá 600.000', L.length === 1 && L[0].includes('1') && L[0].includes('600.000'), L);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click()`); await sleep(200);
  T('+ Dòng trống → 2 dòng', (await lines()).length === 2);
  T('nút "Nhập file" vẫn có ở báo giá', await E(`[...document.querySelectorAll('#view button')].some(b=>/Nhập/.test(b.textContent))`));
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }

  console.log('— 2. Bộ khớp mã ở máy chủ');
  const MT = async rows => (await A('quoteMatchLines', { customer_id: cu.id, rows })).data;
  // khách đã ký HĐ có mã SP0004 trước đây
  const hd0 = await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, sign_date: '2026-10-12', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ code: 'SP0004', name: 'Bình chữa cháy bột ABC', model: 'MFZ4', unit: 'Bình', qty: 10, price: 260000, cost: 180000 }] });
  T('dữ liệu thử: HĐ cũ của khách', hd0.ok, hd0.error);
  let m = await MT([{ code: 'SP0003' }, { code: 'TY7126', name: 'Đầu phun' }, { code: 'MFZ4', name: 'Bình bột ABC' }, { code: 'AB-8' }, { name: 'Van góc D50' }, { name: 'Ống thép mạ kẽm D100' }, { code: 'sp0002' }]);
  T('ô Mã là mã HA TO → khớp đúng mã', m[0].status === 'ok' && m[0].by === 'ma' && m[0].item.code === 'SP0003');
  T('model trùng 1 mã → khớp', m[1].status === 'ok' && m[1].by === 'model' && m[1].item.code === 'SP0001');
  T('model trùng 2 mã → Cần chọn, không tự chọn', m[2].status === 'pick' && m[2].cands.length === 2 && !m[2].item, m[2]);
  T('mã khách đã mua đứng đầu, có ngày bán', m[2].cands[0].code === 'SP0004' && m[2].cands[0].last_sold === '2026-10-12', m[2].cands.map(x => [x.code, x.last_sold]));
  T('model chỉ có mã ngừng bán → Cần chọn + ghi chú ngừng bán', m[3].status === 'pick' && /ngừng bán/i.test(m[3].note) && m[3].cands[0].status === 'Ngừng', m[3]);
  T('không model, tên trùng 2 mã → Cần chọn', m[4].status === 'pick' && m[4].cands.length === 2);
  T('không khớp → Chưa có mã', m[5].status === 'none', m[5]);
  T('mã HA TO viết thường vẫn khớp', m[6].status === 'ok' && m[6].item.code === 'SP0002');
  let sv = await A('quoteAliasSave', { pairs: [{ code: 'SP0005', name: 'Bình bột ABC 8kg loại treo', code_in: 'MFZ4', brand: 'Mitsuboshi' }] });
  const sv2 = await A('quoteAliasSave', { pairs: [{ code: 'SP0005', name: 'Bình bột ABC 8kg loại treo', code_in: 'MFZ4', brand: 'Mitsuboshi' }] });
  T('nhớ lựa chọn: lần 1 ghi 2 khóa, lần 2 không ghi thêm', sv.ok && sv.data.saved === 2 && sv2.data.saved === 0, [sv, sv2]);
  m = await MT([{ code: 'MFZ4', brand: 'Mitsuboshi', name: 'khác tên' }, { name: 'Bình bột ABC 8kg loại treo' }]);
  T('đã nhớ → dùng lại (theo model+hãng và theo tên)', m[0].status === 'ok' && m[0].by === 'nho' && m[0].item.code === 'SP0005' && m[1].by === 'nho', m);
  T('nhớ mã không có trong Bảng giá → báo lỗi', !(await A('quoteAliasSave', { pairs: [{ code: 'SP9999', name: 'x' }] })).ok);
  const big = Array.from({ length: 500 }, (_, i) => ({ code: i % 2 ? 'TY7126' : 'MFZ4', name: 'Hàng ' + i }));
  const t0 = Date.now(); m = await MT(big);
  T('500 dòng khớp xong một lần (' + (Date.now() - t0) + 'ms)', m.length === 500 && Date.now() - t0 < 8000);
  T('1.001 dòng → báo lỗi tối đa 1.000', !(await A('quoteMatchLines', { rows: Array.from({ length: 1001 }, () => ({ name: 'x' })) })).ok);
  T('0 dòng → mảng rỗng', JSON.stringify(await MT([])) === '[]');

  console.log('— 3. Đọc vùng dán');
  const P = await E(`(()=>{const g=qiPaste('STT\\tModel\\tTên hàng\\tĐVT\\tSL\\n1\\tMFZ4\\tBình bột ABC\\tBình\\t1.100\\n\\t\\tGiá treo kèm theo\\t\\t\\nI. HỆ THỐNG BÁO CHÁY\\t\\t\\t\\t\\n2\\tTY7126\\t"Đầu phun\\nhướng lên"\\tCái\\t16,5\\n3\\t\\tVan góc D50\\tCái\\tabc\\n4\\t\\tTủ chữa cháy\\tCái\\t0\\nSTT\\tModel\\tTên hàng\\tĐVT\\tSL\\n5\\tSP0003\\tTủ trong nhà\\tCái\\t\\n');const hi=qiHeaderAt(g);const ro=qiAutoRoles(g,hi);return {hi,ro,rows:qiRows(g,ro,hi)}})()`);
  T('nhận dòng tiêu đề + vai trò cột', P.hi === 0 && JSON.stringify(P.ro) === JSON.stringify(['', 'code', 'name', 'unit', 'qty']), [P.hi, P.ro]);
  const R = P.rows;
  T('SL kiểu VN: "1.100" → 1100, "16,5" → 16,5, "0" giữ 0', R[0].qty === 1100 && R.find(r => r.code === 'TY7126').qty === 16.5 && R.find(r => /Tủ chữa cháy/.test(r.name || '')).qty === 0, R);
  T('dòng không SL ngay dưới dòng hàng → gộp làm thông số', R[0].spec === 'Giá treo kèm theo' && R[0].merged.length === 1);
  T('dòng đề mục chữ hoa → bỏ qua', R.some(r => r.kind === 'muc' && /HỆ THỐNG/.test(r.text)));
  T('ô có xuống dòng trong "…" vẫn một ô', R.find(r => r.code === 'TY7126').name === 'Đầu phun\nhướng lên');
  T('SL "abc" → lỗi rõ', R.some(r => /SL "abc" không phải số/.test(r.err || '')));
  T('dòng tiêu đề lặp giữa vùng → bỏ qua', R.some(r => r.kind === 'head'));
  T('dòng có mã nhưng trống SL → không gộp, thành dòng mục', R.some(r => r.kind === 'muc' && /SP0003/.test(r.text)));
  const P2 = await E(`(()=>{const g=qiPaste('MFZ4\\tBình bột ABC 4kg\\tBình\\t20\\nTY7126\\tĐầu phun sprinkler\\tCái\\t120\\n');const hi=qiHeaderAt(g);return [hi,qiAutoRoles(g,hi)]})()`);
  T('không có tiêu đề: đoán cột theo nội dung', P2[0] === -1 && JSON.stringify(P2[1]) === JSON.stringify(['code', 'name', 'unit', 'qty']), P2);

  console.log('— 4. Màn nhập hàng (dán từ Excel)');
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500); await NOPOP();
  await E(`document.querySelector('#btnQImp').click()`); await sleep(400);
  const paste = t => E(`(()=>{const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});document.querySelector('#qiPaste').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));return 1})()`);
  const TSV = 'STT\tMã hiệu\tTên vật tư\tHãng\tĐVT\tSố lượng\n1\tMFZ4\tBình bột ABC 4kg\t\tBình\t20\n2\tMFZ4\tBình bột ABC 4kg tầng 2\t\tBình\t10\n\t\tkèm giá treo\t\t\t\n3\tTY7126\tĐầu phun hướng lên\tTyco\tCái\t1.100\n4\t\tỐng thép mạ kẽm D100\t\tm\t36,5\n';
  await paste(TSV); await sleep(1500);
  const sm = () => E(`document.querySelector('.qisum').textContent`);
  T('tóm tắt: 1 khớp · 2 cần chọn · 1 chưa có mã', /^1 khớp · 2 cần chọn · 1 chưa có mã/.test(await sm()), await sm());
  T('nút Thêm bị khóa khi còn dòng cần chọn, có nút "để trống mã"', await E(`document.querySelector('.mf button.pri').disabled && document.querySelector('.mf .qiforce').style.display!=='none'`));
  await paste(TSV); await sleep(1500);
  T('dán 2 lần không nhân đôi', /^1 khớp · 2 cần chọn · 1 chưa có mã/.test(await sm()) && await E(`document.querySelectorAll('table.qit tbody tr.qi-pick').length`) === 2);
  await E(`[...document.querySelectorAll('table.qit tbody tr.qi-pick button')].find(b=>b.textContent==='Chọn mã').click()`); await sleep(300);
  const ct = await E(`(()=>{const t=document.querySelector('table.qicand');return t?[...t.querySelectorAll(':scope > tbody > tr')].map(r=>r.textContent).concat([t.querySelectorAll('td.qidf').length]):null})()`);
  T('mở chọn mã: 2 mã cạnh nhau, cột khác biệt tô đậm, mã khách đã mua đứng đầu', ct && ct.length === 3 && /SP0004/.test(ct[0]) && /đã bán 12\/10\/2026/.test(ct[0]) && ct[2] > 0, ct);
  await pg.shot(SHOT + '/nhap54_chon_ma.png');
  await E(`document.querySelector('table.qicand tbody tr button.qich').click()`); await sleep(300);
  T('chọn 1 lần → áp luôn cho dòng cùng model; hết dòng cần chọn', /^3 khớp · 0 cần chọn · 1 chưa có mã/.test(await sm()) && !(await E(`document.querySelector('.mf button.pri').disabled`)), await sm());
  T('dòng gộp thông số có chữ "gộp từ dòng"', /gộp từ dòng 3–4/.test(await E(`document.querySelector('table.qit').textContent`)));
  await pg.shot(SHOT + '/nhap54_xem_truoc.png');
  await E(`document.querySelector('.mf button.pri').click()`); await sleep(1200);
  let L2 = await lines();
  T('thêm 4 dòng vào báo giá', L2.length === 6, L2.map(x => x.slice(0, 4)));
  await E(`document.querySelector('table.le tbody tr:nth-child(2) button[title="Xóa dòng"]').click();(document.querySelector('.pop.ask .pri')||{click(){}}).click()`); await sleep(200);   // bỏ dòng trống của phần 1
  await NOPOP(); await E(`[...document.querySelectorAll('#acts button.pri')].find(b=>b.textContent==='Lưu').click()`); await sleep(2000);
  const qs = (await A('list', { table: 'quotes' })).data || []; const qn = qs[qs.length - 1];
  if (!qn) { console.log('    sau Lưu:', await E(`location.hash+' | '+[...document.querySelectorAll('.toast,#modals .ov')].map(x=>x.textContent.slice(0,200)).join(' || ')`)); }
  const QI = (await A('get', { table: 'quotes', id: qn.id })).data.items;
  T('lưu: dòng khớp có mã + giá Bảng giá, SL 1.100', QI.some(x => x.code === 'SP0001' && x.qty === 1100 && x.price === 600000), QI.map(x => [x.code, x.qty, x.price]));
  // bản 74 (anh yêu cầu): hàng chưa có mã mặc định "Thêm vào Bảng giá" → dòng có mã mới; tên, ĐVT, SL giữ như cũ
  T('dòng chưa có mã giữ tên, ĐVT, SL 36,5 (bản 74: có mã mới trong Bảng giá)', QI.some(x => /^SP\d+$/.test(x.code || '') && x.name === 'Ống thép mạ kẽm D100' && x.unit === 'm' && x.qty === 36.5), QI.map(x => [x.code, x.name]));
  T('2 dòng MFZ4 cùng mã đã chọn SP0004, thông số gộp nằm ở dòng 2', QI.filter(x => x.code === 'SP0004').length === 2 && QI.some(x => x.code === 'SP0004' && /kèm giá treo/.test(x.spec || '')), QI.map(x => [x.code, x.spec]));
  await E(`location.hash='#/quote/${qn.id}'`); await sleep(2500);
  m = await MT([{ code: 'MFZ4', name: 'Bình bột ABC 4kg' }]);
  T('đã nhớ lựa chọn cho lần sau', m[0].status === 'ok' && m[0].by === 'nho' && m[0].item.code === 'SP0004', m[0]);
  await NOPOP();

  console.log('— 5. File mẫu (A) + 0 dòng');
  await E(`document.querySelector('#btnQImp').click()`); await sleep(400);
  await E(`(()=>{const f=new File(['﻿STT,Mã / Model,Tên hàng,Hãng,ĐVT,SL,Ghi chú\\n1,SP0003,Tủ chữa cháy,,Cái,2,Tầng hầm\\n'],'mau.csv',{type:'text/csv'});const dt=new DataTransfer();dt.items.add(f);const i=document.querySelector('.qisrc input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`); await sleep(1500);
  T('file mẫu: khớp mã HA TO', /^1 khớp/.test(await sm()) && /Khớp mã/.test(await E(`document.querySelector('table.qit').textContent`)), await sm());
  await E(`(()=>{const f=new File(['STT,Mã / Model,Tên hàng,Hãng,ĐVT,SL,Ghi chú\\n'],'rong.csv',{type:'text/csv'});const dt=new DataTransfer();dt.items.add(f);const i=document.querySelector('.qisrc input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`); await sleep(800);
  T('file 0 dòng: báo không có dòng hàng, nút Thêm khóa', /Không có dòng hàng/.test(await E(`document.querySelector('table.qit').textContent`)) && await E(`document.querySelector('.mf button.pri').disabled`));
  await NOPOP();

  console.log('— 6. Điền tay nhanh');
  const key = k => E(`(()=>{const q=${q};q.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)},bubbles:true,cancelable:true}));return 1})()`);
  const n0 = (await lines()).length;
  await typeQ('TY7126'); await key('Enter'); await sleep(400);
  T('Enter → thêm hàng đầu danh sách, con trỏ nhảy sang ô SL', (await lines()).length === n0 + 1 && /SL dòng/.test(await E(`document.activeElement.getAttribute('aria-label')||''`)), await E(`document.activeElement.getAttribute('aria-label')`));
  await E(`(()=>{const a=document.activeElement;a.value='5';a.dispatchEvent(new Event('input',{bubbles:true}));a.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return 1})()`); await sleep(200);
  T('Enter ở ô SL → về ô tìm hàng', await E(`document.activeElement===${q}`));
  await E(`(()=>{const q=${q};q.value='TCC-01 3';return 1})()`); await key('Enter'); await sleep(900);
  L2 = await lines();
  T('gõ "TCC-01 3" + Enter → thêm luôn Tủ TCC-01 SL 3', L2.length === n0 + 2 && L2[L2.length - 1].includes('TCC-01') && L2[L2.length - 1].includes('3'), L2[L2.length - 1]);
  await E(`(()=>{const q=${q};q.value='MFZ4 7';return 1})()`); await key('Enter'); await sleep(900);
  T('gõ "MFZ4 7" (2 hàng cùng model) → hiện danh sách để chọn, chưa thêm', (await lines()).length === n0 + 2 && /2 hàng cùng model/.test(await E(`document.querySelector('.pick .dd').textContent`)));
  await key('ArrowDown'); await key('Enter'); await sleep(400);
  L2 = await lines();
  T('↓ + Enter chọn hàng thứ 2 (MFZ4 8kg, giá 380.000) với SL 7', L2.length === n0 + 3 && L2[L2.length - 1].includes('380.000') && L2[L2.length - 1].includes('7'), L2[L2.length - 1]);
  await pg.shot(SHOT + '/nhap54_dien_nhanh.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

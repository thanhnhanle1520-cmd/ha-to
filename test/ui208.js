// Bản 208: một bảng nhập kiểu Excel cho BG, HĐ, PO, phụ lục, phiếu giao; dán file Excel khác mẫu, nhớ cách chọn cột
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`(()=>{const ss=ss_();const sh=ss.insertSheet('DuLieu_Chung'),v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','Kích cỡ','Xuất xứ','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Hãng Mẫu','Kệ','Kệ để 3 bình chữa cháy','K3','','Việt Nam','Cái',90000,120000,'Đang bán'],[2,'Hãng Mẫu','Kệ','Kệ để 2 bình chữa cháy','K2','','Việt Nam','Cái',70000,95000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v)})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Mẫu A' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Dự án mẫu', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(600);
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(500); if (await E(`!!document.getElementById('leaveBox')`)) await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); await sleep(w || 2200); await NOPOP(); };
  const KC = { Enter: 13, Tab: 9, Escape: 27, Delete: 46, ArrowDown: 40, ArrowUp: 38, ArrowRight: 39, ArrowLeft: 37, d: 68, z: 90 };
  const key = async (k, mod) => { const o = { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, windowsVirtualKeyCode: KC[k], modifiers: mod || 0 }; if (k === 'Enter' && !mod) o.text = '\r'; await pg.send('Input.dispatchKeyEvent', Object.assign({ type: o.text ? 'keyDown' : 'rawKeyDown' }, o)); await pg.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, o, { text: undefined })); await sleep(120); };
  const type = async t => { for (const ch of t) { await pg.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch, windowsVirtualKeyCode: ch.toUpperCase().charCodeAt(0) }); await pg.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch }); } await sleep(150); };
  const at = async sel => { await E(`(()=>{const e=${sel};e.scrollIntoView({block:'center',inline:'nearest'});return 1})()`); await sleep(80); return E(`(()=>{const r=${sel}.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`); };
  const ms = (type, p, more) => pg.send('Input.dispatchMouseEvent', Object.assign({ type, x: p.x, y: p.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }, more || {}));
  const click = async (sel, more) => { const p = await at(sel); await ms('mousePressed', p, more); await ms('mouseReleased', p, more); await sleep(120); };
  const dragTo = async (a, b) => { const p = await at(a), q = await E(`(()=>{const r=${b}.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`); await ms('mousePressed', p); for (let i = 1; i <= 6; i++) { await ms('mouseMoved', { x: p.x + (q.x - p.x) * i / 6, y: p.y + (q.y - p.y) * i / 6 }); await sleep(20); } await ms('mouseReleased', q); await sleep(200); };
  const cell = (i, k) => `document.querySelector('table.le tbody [data-k="${k}"][data-i="${i}"]')`, V = (i, k) => E(`(${cell(i, k)}||{}).value`), gh = (i, k) => `document.querySelectorAll('.le-gh tr')[${i}].querySelector('[data-gk="${k}"]')`;
  const act = () => E(`(()=>{let a=document.activeElement;return (a.getAttribute('data-k')||'gh:'+a.getAttribute('data-gk'))+'/'+(a.getAttribute('data-i')||'')})()`), nL = () => E(`LE_ACTIVE.lines().length`), toastT = () => E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' | ')`);
  const paste = (sel, t) => E(`(()=>{const el=${sel},dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});el.dispatchEvent(ev);return ev.defaultPrevented})()`);
  const copy = sel => E(`(()=>{const dt=new DataTransfer(),ev=new ClipboardEvent('copy',{clipboardData:dt,bubbles:true,cancelable:true});${sel}.dispatchEvent(ev);return {p:dt.getData('text/plain'),h:dt.getData('text/html'),d:ev.defaultPrevented}})()`);

  console.log('— 1. Phép tính, chữ dán ra Excel');
  T('phép tính: kiểu số VN và Excel, ngoặc, %', await E(`JSON.stringify(['1450000*1,05','1.450.000*1.05','(2+3)*4-1','1.200.000/3','10%*500000','-5+8','2x3'].map(calcExpr_))`) === '[1522500,1522500,19,400000,50000,3,6]', await E(`JSON.stringify(['1450000*1,05','1.450.000*1.05','(2+3)*4-1','1.200.000/3','10%*500000','-5+8','2x3'].map(calcExpr_))`));
  T('phép tính sai hoặc có mã lệnh → null', await E(`['','1+','abc','1/0','alert(1)','(1+2','1 2 +'].every(x=>calcExpr_(x)===null)`));
  T('chép ra Excel: số để nguyên (không dấu chấm), chữ có xuống dòng được bọc', await E(`(()=>{const d=leClipData([['A\\nB',1450000,1.3]]);return d.plain==='"A\\nB"\\t1450000\\t1,3'&&/x:num="1.3"/.test(d.html)&&/A<br/.test(d.html)})()`));

  console.log('— 2. Bảng báo giá: gõ như Excel');
  await go('#/quote/new?project=' + pj.id);
  await E(`document.getElementById('btnLeTools').click()`); T('thanh nhập: ô tìm và Công cụ bảng có: Dán bảng Excel, Chép ra Excel, Bảng / Từng dòng, Trường hiển thị', await E(`['#btnQImp','#btnCopyX','#btnLeTbl','#btnLeRow','#btnLeCols'].every(s=>{const e=document.querySelector('.le-bar '+s);return e&&e.offsetParent})&&document.querySelector('.le-pk input').placeholder==='Gõ tên hàng, model để thêm dòng'`)); await E(`document.getElementById('btnLeTools').click()`);
  T('3 dòng trống đánh số tiếp ở cuối', await E(`[...document.querySelectorAll('.le-gn')].map(x=>x.textContent).join()`) === '1,2,3');
  await click(gh(0, 'name')); await type('Van A'); 
  T('gõ vào dòng trống → thành dòng thật, chữ đủ', await nL() === 1 && await V(0, 'name') === 'Van A', [await nL(), await V(0, 'name')]);
  await key('Enter'); T('Enter ở dòng cuối → ô trống bên dưới', await act() === 'gh:name/', await act());
  await type('Van B'); await key('Enter'); await type('Van C'); T('gõ, Enter, gõ tiếp → 3 dòng', await nL() === 3 && await V(2, 'name') === 'Van C', await nL());
  await click(cell(0, 'cost')); await type('=1450000*1,05'); await key('Enter');
  T('gõ =1450000*1,05 rồi Enter → 1.522.500, sang ô dưới', await V(0, 'cost') === '1.522.500' && await act() === 'cost/1', [await V(0, 'cost'), await act()]);
  await type('200000'); await key('Enter'); await type('300000');
  await click(cell(0, 'coef')); T('sửa giá mua rồi bấm sang ô khác: con trỏ vào đúng ô vừa bấm', await act() === 'coef/0', await act());
  await type('1,3'); await key('Enter'); T('Đơn giá = giá mua × hệ số, làm tròn như cũ', await V(0, 'price') === '1.979.300', await V(0, 'price'));
  T('sang ô mới là chọn cả ô (gõ là ghi đè)', await act() === 'coef/1');
  await click(cell(0, 'name')); await type('Van góc'); T('bấm 1 lần vào ô chữ rồi gõ → thay hẳn chữ cũ', await V(0, 'name') === 'Van góc', await V(0, 'name'));

  console.log('— 3. Kéo góc, chọn vùng, Ctrl+D, Delete, Ctrl+Z');
  await click(cell(0, 'coef')); T('ô đang chọn có góc vuông để kéo', await E(`!!document.querySelector('td .le-fh')&&document.querySelector('td .le-fh').parentNode.contains(${cell(0, 'coef')})`));
  await dragTo(`document.querySelector('.le-fh')`, cell(2, 'coef'));
  T('kéo góc Hệ số xuống 2 dòng → điền 1,3 và tính lại đơn giá', await V(1, 'coef') === '1.3' && await V(1, 'price') === '260.000' && await V(2, 'price') === '390.000', [await V(1, 'coef'), await V(1, 'price'), await V(2, 'price')]);
  T('chọn 3 ô thì ghi số ô và tổng', /^Đang chọn 3 ô, cộng 3,9$/.test(await E(`document.querySelector('.le-stat').textContent`)), await E(`document.querySelector('.le-stat').textContent`));
  await E(`LE_ACTIVE.undo()`); await sleep(200); T('hoàn tác 1 lần: hai dòng về như cũ', !(await V(1, 'coef')) && !(await V(2, 'coef')) && await V(0, 'coef') === '1.3', [await V(1, 'coef'), await V(2, 'coef')]);
  await E(`LE_ACTIVE.redo()`); await sleep(200);
  await dragTo(cell(0, 'cost'), cell(2, 'price'));
  let st = await E(`document.querySelector('.le-stat').textContent`); T('rê chuột chọn vùng 3 dòng × 3 cột', /^Đang chọn 9 ô, cộng 4\.651\.80[34],/.test(st), st);
  let cp = await copy(cell(0, 'cost')); T('Ctrl+C: chép cả vùng, số nguyên dạng', cp.d && cp.p.split('\n').length === 3 && cp.p.split('\n')[0] === '1522500\t1,3\t1979300', cp.p);
  await click(cell(0, 'unit')); await type('Cái'); await click(cell(2, 'unit'), { modifiers: 8 }); await key('d', 2);
  T('Shift+bấm chọn cột ĐVT rồi Ctrl+D → điền xuống', await V(1, 'unit') === 'Cái' && await V(2, 'unit') === 'Cái', [await V(1, 'unit'), await V(2, 'unit')]);
  await click(cell(1, 'model')); await click(cell(0, 'unit')); await key('ArrowDown', 8); await key('Delete'); T('Shift+↓ rồi Delete → xóa trắng vùng, có thông báo', await V(0, 'unit') === '' && await V(1, 'unit') === '' && await V(2, 'unit') === 'Cái' && /Đã xóa trắng 2 ô/.test(await toastT()), await toastT());
  await key('z', 2); T('Ctrl+Z lấy lại', await V(0, 'unit') === 'Cái' && await V(1, 'unit') === 'Cái');
  await click(cell(1, 'note')); await key('d', 2); await click(cell(0, 'qty')); await key('ArrowDown', 8); await key('ArrowDown', 8); await paste(`document.activeElement`, '25');
  T('chọn 3 ô SL rồi dán 1 số → điền cả 3', [await V(0, 'qty'), await V(1, 'qty'), await V(2, 'qty')].join() === '25,25,25');
  T('dán vào dòng trống cuối bảng → thêm dòng', await paste(gh(0, 'name'), 'Van D\nVan E') && await nL() === 5 && await V(4, 'name') === 'Van E', await nL());
  await sleep(200); await click(cell(4, 'qty')); await key('Enter'); T('Enter ở ô SL xuống dòng trống, không nhảy lên ô tìm', await act() === 'gh:qty/', await act());

  console.log('— 4. Gợi ý Bảng giá trong ô Tên hàng');
  await click(gh(0, 'name')); await type('kệ'); await sleep(700);
  T('hiện gợi ý kèm giá', await E(`[...document.querySelectorAll('.le-sug>div')].length`) === 2 && /120\.000/.test(await E(`document.querySelector('.le-sug').textContent`)), await E(`(document.querySelector('.le-sug')||{}).textContent`));
  await key('ArrowDown'); await key('Enter'); await sleep(300);
  T('↓ Enter → điền cả dòng, con trỏ sang SL', /^Kệ để/.test(await V(5, 'name')) && /^K[23]$/.test(await V(5, 'model')) && await V(5, 'unit') === 'Cái' && num(await V(5, 'price')) > 0 && await act() === 'qty/5', [await V(5, 'name'), await act()]);
  function num(s) { return Number(String(s || '').replace(/\./g, '').replace(',', '.')); }

  console.log('— 5. Từng dòng');
  const tot0 = await E(`LE_ACTIVE.total()`); await E(`document.getElementById('btnLeTools').click()`); await click(`document.getElementById('btnLeRow')`); await sleep(300);
  T('danh sách bên trái, bảng điền bên phải, bảng Excel ẩn', await E(`document.querySelector('.le-rv').offsetParent!==null&&document.querySelector('table.le').offsetParent===null&&document.querySelectorAll('.le-rvl tbody:first-of-type tr').length>=6`));
  await E(`document.querySelectorAll('.le-rvl tbody tr')[1].click()`); await sleep(200); T('bấm dòng 2 → "Dòng 2 / 6"', await E(`document.getElementById('lelnPos').textContent`) === 'Dòng 2 / 6');
  await click(`document.getElementById('leln_qty')`); await type('30'); await key('Enter'); T('Enter sang ô kế, SL vào danh sách', await E(`LE_ACTIVE.lines()[1].qty`) === 30 && await E(`document.querySelectorAll('.le-rvl tbody tr')[1].cells[2].textContent`) === '30' && await E(`document.activeElement.id`) !== 'leln_qty', await E(`document.activeElement.id`));
  await click(`document.getElementById('lelnMore')`); await E(`(()=>{const e=document.getElementById('leln_note');e.focus();e.value='giao trước';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await click(`document.getElementById('lelnMore')`);
  T('trường ít dùng gom lại, có dữ liệu thì ghi ra', /Đang ẩn nhưng có dữ liệu:.*Ghi chú “giao trước”/.test(await E(`(document.querySelector('.le-hasd')||{}).textContent||''`)), await E(`(document.querySelector('.le-hasd')||{}).textContent`));
  await click(`document.getElementById('lelnDone')`); await sleep(150); T('"Xong, sang dòng sau"', await E(`document.getElementById('lelnPos').textContent`) === 'Dòng 3 / 6');
  await E(`LE_ACTIVE.undo()`); await sleep(150); T('hoàn tác dùng được ở Từng dòng', !(await E(`LE_ACTIVE.lines()[1].note`)), await E(`LE_ACTIVE.lines()[1].note`));
  await E(`LE_ACTIVE.undo()`); await sleep(150); T('tổng tiền đúng như trước khi sửa', await E(`LE_ACTIVE.total()`) === tot0, [await E(`LE_ACTIVE.total()`), tot0]);
  T('dòng tổng thanh toán hiện ở kiểu Từng dòng', await E(`/Tổng thanh toán/.test(document.querySelector('.le-rvt').textContent)`));
  await E(`document.getElementById('btnLeTools').click()`); await sleep(300); await click(`document.getElementById('btnLeTbl')`); await sleep(200); T('về Bảng: đủ dòng, tổng nằm lại dưới bảng', await E(`document.querySelector('table.le').offsetParent!==null&&/Tổng thanh toán/.test(document.querySelector('table.le tfoot').textContent)`));

  console.log('— 6. File Excel khác mẫu');
  const F = 'CÔNG TY CP CƠ ĐIỆN MẪU\nBẢNG KHỐI LƯỢNG MỜI CHÀO GIÁ\n\nMã hiệu CV\tDiễn giải công tác\tĐơn vị tính\tKL mời thầu\tĐG vật tư\tNhãn hiệu\tLưu ý\nI\tTẦNG HẦM\t\t\t\t\t\nPC.01\tBình chữa cháy bột ABC 8 kg\tBình\t24\t310,000\tHa To\t\nPC.02\tBình chữa cháy khí CO2 5 kg\tBình\t12\t690,000\tHa To\t\nII\tTẦNG 1\t\t\t\t\t\nPC.03\tĐèn thoát hiểm 1 mặt\tCái\t36\t165,000\t\tgiao trước\nPC.04\tĐèn chiếu sáng sự cố\tCái\t40\t215,000\t\t\n\tTỔNG CỘNG\t\t112\t\t\t';
  await E(`document.querySelectorAll('.toast').forEach(x=>x.remove())`); await E(`document.getElementById('btnQImp').click()`); await sleep(300); await paste(`document.getElementById('qiPaste')`, F); await sleep(1500);
  const info = () => E(`document.querySelector('.qinfo').textContent`), roles = () => E(`[...document.querySelectorAll('.qirc select')].map(s=>s.value).join()`);
  T('tóm tắt đúng: 4 dòng hàng, tiêu đề dòng 4, 2 khu vực, bỏ 1 dòng cộng', /^4 dòng hàng\. Tiêu đề ở dòng 4\. 2 dòng đưa vào Khu vực\. Bỏ 1 dòng cộng\./.test(await info()), await info());
  T('nhận cột: Diễn giải = Tên hàng, KL = SL, Nhãn hiệu = Hãng', await roles() === 'code,name,unit,qty,,brand,note', await roles());
  T('cột "ĐG vật tư" tô vàng và có lời nhắc', await E(`[...document.querySelectorAll('.qirc')].map(x=>x.classList.contains('q')?1:0).join('')`) === '0000100' && /Còn 1 cột app không chắc/.test(await E(`document.querySelector('.qiwarn').textContent`)));
  await E(`(()=>{const s=document.querySelectorAll('.qirc select')[4];s.value='cost';s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(1200);
  T('chọn Giá mua: hết vàng, 310,000 hiện 310.000', await E(`!document.querySelector('.qirc.q')&&/310\\.000/.test(document.querySelector('table.qit').textContent)&&document.querySelector('.qiwarn').hidden`));
  await E(`document.querySelectorAll('table.qit input[type=checkbox]').forEach(c=>{if(c.checked)c.click()})`); await sleep(200);
  T('ô "Thay toàn bộ dòng cũ" ghi số dòng đang có', /Thay toàn bộ 6 dòng cũ/.test(await E(`document.querySelector('.qirep').textContent`)));
  await E(`document.getElementById('qiRep').click()`); await E(`document.querySelector('.mf button.pri').click()`); await sleep(1500);
  let L = await E(`LE_ACTIVE.lines().map(l=>[l.area,l.name,l.qty,l.cost,l.model,l.brand].join('/'))`);
  T('thay 6 dòng cũ bằng 4 dòng, khu vực, giá mua đúng', L.length === 4 && L[0] === 'TẦNG HẦM/Bình chữa cháy bột ABC 8 kg/24/310000/PC.01/Ha To' && /^TẦNG 1\/Đèn thoát hiểm/.test(L[2]), L);
  await E(`LE_ACTIVE.undo()`); await sleep(200); T('hoàn tác: 6 dòng cũ trở lại', await nL() === 6); await E(`LE_ACTIVE.redo()`); await sleep(200);
  T('cách chọn cột nằm trong dữ liệu chung (CONFIG), không chỉ trên máy', await E(`excelCols_().length===1&&excelCols_()[0].roles[4]==='cost'`));
  await NOPOP(); await E(`localStorage.removeItem(QI_KEY)`);
  const r2 = await paste(gh(0, 'name'), F.replace('PC.01', 'PC.09')); await sleep(300);
  T('lần sau dán thẳng vào bảng: app nhớ cột, không hỏi lại, khu vực vẫn vào', r2 && await nL() === 8 && await E(`LE_ACTIVE.lines()[4].cost===310000&&LE_ACTIVE.lines()[4].area==='TẦNG HẦM'&&LE_ACTIVE.lines()[7].area==='TẦNG 1'`) && !(await E(`!!document.getElementById('qiPaste')`)), await E(`LE_ACTIVE.lines().map(l=>[l.area,l.name,l.cost].join('/'))`));
  await paste(gh(0, 'name'), 'Tên thiết bị\tSL\tĐG gói thầu\nMáy bơm\t2\t5.000.000'); await sleep(900);
  T('dán thẳng bảng có cột lạ → mở ngăn để chọn, chưa thêm dòng', await E(`!!document.getElementById('qiPaste')&&document.querySelectorAll('.qirc.q').length===1`) && await nL() === 8);
  await NOPOP(); await E(`LE_ACTIVE.undo()`);

  console.log('— 7. Lưu, xem, và cùng một bảng ở HĐ / phụ lục / PO / phiếu giao');
  const it = [{ name: 'Tủ mẫu', unit: 'Cái', qty: 10, cost: 800000, coef: 1.25, price: 1000000, vat_line: 10, area: 'Tầng 1' }, { name: 'Bình mẫu', unit: 'Bình', qty: 5, cost: 200000, coef: 1.5, price: 300000, vat_line: 8 }];
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10, status: 'Nháp' }, items: it })).data.quote, hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, vat_pct: 10, doc_no: '01/HĐ-MẪU', sign_date: await E('today()') }, items: it })).data.doc;
  await E('MEMO={};reloadLookups()'); await go('#/quote/' + q.id);
  await E(`document.getElementById('btnLeTools').click()`); T('đang xem: chỉ còn Chép ra Excel, kiểu xem và Trường hiển thị; không có dòng trống', await E(`(()=>{const v=s=>{const e=document.querySelector(s);return !!(e&&e.offsetParent)};return v('#btnCopyX')&&v('#btnLeCols')&&!v('#btnQImp')&&!v('.le-pk')&&!document.querySelector('.le-gh tr')&&!v('.le-ft')})()`));
  await E(`window.__c=null;copyText=t=>{window.__c=t;return Promise.resolve(true)};document.addEventListener('copy',e=>setTimeout(()=>0),true);document.getElementById('btnCopyX').click()`); await sleep(300); T('Chép ra Excel lúc đang xem: báo số dòng', /Đã chép 2 dòng/.test(await toastT()), await toastT());
  await NOPOP(); await E(`document.getElementById('btnEdit').click()`); await sleep(400); T('bấm Sửa: thanh nhập và dòng trống hiện lại', await E(`!!document.querySelector('#btnLeTools').offsetParent&&document.querySelectorAll('.le-gh tr').length===3`));
  const same = async (h, n) => { await go(h, 2800); await E(`(()=>{const b=document.querySelector('#docTabs .dtab[data-k=lines]');if(b)b.click()})()`); await sleep(300); T(n + ': cùng thanh nhập, cùng dòng trống', await E(`['.le-pk input','#btnLeTools','.le-gh td'].every(s=>{const e=document.querySelector(s);return e&&e.offsetParent})&&!/Nhập file/.test(document.getElementById('view').textContent)`)); };
  await same('#/doc/new?type=HD&project=' + pj.id, 'Hợp đồng'); await paste(gh(0, 'name'), 'Tên hàng\tĐVT\tSL\tĐơn giá\nVan mẫu\tCái\t7\t1.250.000'); await sleep(300);
  T('HĐ: dán theo tên cột, thành tiền đúng', await E(`LE_ACTIVE.lines().length===1&&LE_ACTIVE.total()===8750000`), await E(`JSON.stringify(LE_ACTIVE.lines())`));
  await click(cell(0, 'cost')); await type('=500000+100000'); await key('Enter'); await sleep(200); T('HĐ: gõ phép tính ở Giá mua chốt', await E(`LE_ACTIVE.lines()[0].cost`) === 600000);
  await same('#/doc/new?type=PLHD&project=' + pj.id + '&parent=' + hd.id, 'Phụ lục'); await same('#/doc/new?type=PO&project=' + pj.id, 'PO');
  await same('#/delivery/new?project=' + pj.id, 'Phiếu giao');
  T('phiếu giao: bảng không có cột tiền', await E(`!/Đơn giá|Thành tiền/.test(document.querySelector('table.le thead').textContent)`)); const n1 = await nL();
  await E(`document.getElementById('btnQImp').click()`); await sleep(300); await paste(`document.getElementById('qiPaste')`, 'Tên hàng\tĐVT\tSL\tĐơn giá\nVan ngoài\tCái\t3\t100.000'); await sleep(500);
  T('phiếu giao: ngăn dán không có loại cột tiền, không khớp mã', await E(`[...document.querySelectorAll('.qirc select')[3].options].every(o=>!/giá|Hệ số|VAT/i.test(o.textContent))&&!document.querySelector('.qimc')&&document.querySelector('.mf .pri').textContent==='Thêm 1 dòng'`));
  await E(`document.querySelector('.mf button.pri').click()`); await sleep(500); T('phiếu giao: thêm được dòng ngoài văn bản', await nL() === n1 + 1 && await E(`LE_ACTIVE.lines()[${n1}].qty`) === 3, await nL());

  console.log('— 8. Cấu hình, điện thoại');
  await go('#/config'); T('Cấu hình có thẻ "Mẫu Excel đã nhớ"', /ĐG vật tư = Giá mua/.test(await E(`(document.getElementById('cfgXlc')||{}).textContent||''`)), await E(`(document.getElementById('cfgXlc')||{}).textContent`));
  await E(`[...document.querySelectorAll('#cfgXlc button')].find(b=>b.textContent==='Quên').click()`); await sleep(200); T('Quên mẫu phải xác nhận', await E(`excelCols_().length`) === 1); await E(`[...document.querySelectorAll('button')].filter(b=>b.textContent==='Quên'&&!b.closest('#cfgXlc'))[0].click()`); await sleep(600); T('đã quên', await E(`excelCols_().length`) === 0);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await go('#/quote/' + q.id); await E(`document.getElementById('btnEdit').click()`); await sleep(300);
  for (const v of ['btnLeTbl', 'btnLeRow']) { await E(`document.getElementById('${v}').click()`); await sleep(300); T('điện thoại không bị kéo ngang: ' + v, await E(`document.documentElement.scrollWidth<=390&&document.getElementById('main').scrollWidth<=390`), await E(`[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>391&&!e.closest('.tw,.le-rvl')).slice(0,5).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right))`)); }
  await E(`document.getElementById('btnLeTbl').click()`); const er = pg.logs.filter(l => /error|Uncaught/i.test(JSON.stringify(l)) && !/ERR_|jsdelivr|flatpickr|gsi|favicon|Failed to load/.test(JSON.stringify(l))); T('không có lỗi console', !er.length, er);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

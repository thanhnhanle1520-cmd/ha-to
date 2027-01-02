// Bản 206 — dán Excel có tiêu đề vào đúng cột, giá mua không thành giá bán; số tự cách hàng nghìn khi gõ; font/cỡ chữ thống nhất; lưu xong ô mờ, bấm Sửa mới nhập
// LOGIC=1: chỉ phần nhập liệu (chạy trên bản 205 phải ra lỗi).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, hh, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: hh, deviceScaleFactor: +process.env.DSF || 1, mobile: !!m }); await dims(1366, 900);
  const click = txt => E(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(txt)}).pop();if(!b)return false;b.click();return true})()`);
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(500); if (await E(`!!document.querySelector('#leaveBox')`)) await click('Bỏ thay đổi'); await sleep(w || 2400); };
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung'),v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','Kích cỡ','Xuất xứ','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Hãng Mẫu','Van','Van góc mẫu','VG-1','','Việt Nam','Cái',150000,220000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v)})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Khu chung cư mẫu CT-01', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E('MEMO={};reloadLookups()'); await sleep(500);
  const cell = (k, i) => `document.querySelector('table.le tbody [data-k="${k}"][data-i="${i}"]')`;
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('[data-k]')).map(t=>{const o={};t.querySelectorAll('[data-k]').forEach(i=>o[i.getAttribute('data-k')]=i.value);return o})`);
  const paste = (sel, t) => E(`(()=>{const el=${sel};const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});el.dispatchEvent(ev);return ev.defaultPrevented})()`);
  const toast = () => E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' || ')`), noToast = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove())`);
  const type = async s => { for (const ch of s) await pg.send('Input.dispatchKeyEvent', { type: 'char', text: ch, key: ch }); };
  const key = async (k, code) => { for (const t of ['rawKeyDown', 'keyUp']) await pg.send('Input.dispatchKeyEvent', { type: t, key: k, code: k, windowsVirtualKeyCode: code }); };
  const raw = s => E(`(()=>{const e=${s};return IV_.get.call(e)})()`), car = s => E(`${s}.selectionStart`);
  const newQ = async n => { await go('#/quotes', 1200); await go('#/quote/new?project=' + pj.id); for (let i = 0; i < n; i++) { await click('+ Dòng trống'); await sleep(200); } };

  console.log('— 1. Dán bảng Excel có tiêu đề thẳng vào bảng dòng hàng');
  await newQ(1);
  const X = 'STT\tTên hàng\tĐVT\tSL\tGiá mua\tHệ số\tVAT\tThành tiền\n1\tTủ chữa cháy vách tường\tCái\t10\t800,000\t1.25\t10%\t10,000,000\n2\tCông tắc áp lực\tCái\t4\t1,200,000\t1.5\t8%\t7,200,000\nII. PHẦN BÁO CHÁY\t\t\t\t\t\t\t\n3\tTổng đài báo cháy 8 kênh\tBộ\t1\t12,000,000\t1.2\t10%\t14,400,000\n\tTổng cộng\t\t\t\t\t\t31,600,000\n';
  await paste(cell('name', 0), X); await sleep(400); let L = await rows();
  T('3 dòng hàng, không có dòng tiêu đề / đề mục / Tổng cộng', L.length === 3 && L.map(x => x.name).join('|') === 'Tủ chữa cháy vách tường|Công tắc áp lực|Tổng đài báo cháy 8 kênh', L.map(x => x.name));
  T('ĐVT, SL vào đúng cột, Quy cách và Model trống', L.every(x => !x.spec && !x.model) && L.map(x => x.unit + x.qty).join('|') === 'Cái10|Cái4|Bộ1', L);
  T('Giá mua vào Giá mua, giá bán = giá mua × hệ số', L[0].cost === '800.000' && L[0].price === '1.000.000' && L[1].cost === '1.200.000' && L[1].price === '1.800.000' && L[2].price === '14.400.000', L.map(x => [x.cost, x.coef, x.price]));
  T('VAT từng dòng 10, 8, 10', L.map(x => x.vat_line).join() === '10,8,10', L.map(x => x.vat_line));
  T('báo rõ đã bỏ gì', /Đã dán 3 dòng theo tên cột, thêm 2 dòng mới, 1 dòng nhóm vào Khu vực, bỏ qua 1 dòng đề mục \/ tổng\. Không dùng cột: Thành tiền|Đã dán 3 dòng theo tên cột, thêm 2 dòng mới, 1 dòng nhóm vào Khu vực, bỏ qua 1 dòng đề mục \/ tổng/.test(await toast()), await toast());
  await E(`LE_ACTIVE.undo()`); await sleep(200); L = await rows(); T('Hoàn tác cả lần dán bằng 1 bước', L.length === 1 && !L[0].name, L.length); await noToast();
  await paste(cell('price', 0), 'Tên hàng\tĐơn giá\tGiá NCC\tKhu vực\nVan góc D50\t310,000\t250,000\tTầng hầm\nLăng phun D13\t-\t90,000\tTầng 1'); await sleep(400); L = await rows();
  T('bấm ô nào cũng vào đúng cột; có giá bán thì hệ số tính lại', L[0].name === 'Van góc D50' && L[0].price === '310.000' && L[0].cost === '250.000' && L[0].coef === '1.24', L[0]);
  T('ô "-" của Excel = trống; cột Khu vực tự hiện', L[1].price === '0' && L[1].cost === '90.000' && L[1].area === 'Tầng 1', L[1]); await noToast();
  await paste(cell('unit', 0), 'ĐVT\nCái\nBộ'); await sleep(300); L = await rows(); T('dán 1 cột kèm tên cột → bỏ ô tên cột', L.length === 2 && L[0].unit === 'Cái' && L[1].unit === 'Bộ', L.map(x => x.unit));
  await paste(cell('name', 0), 'Hãng Tyco đầu phun\tQuy cách K5.6\nMã hiệu lạ\tx'); await sleep(300); L = await rows(); T('không có tiêu đề → dán theo vị trí như cũ', L[0].name === 'Hãng Tyco đầu phun', L[0]);

  console.log('— 2. Hộp nhập hàng từ Excel');
  const G = t => E(`(()=>{const g=qiPaste(${JSON.stringify(t)}),hi=qiHeaderAt(g),ro=qiAutoRoles(g,hi);return {hi,ro,rows:qiRows(g,ro,hi)}})()`);
  let P = await G('Tên\tGiá mua\tĐơn giá\tHệ số\tCK\tThuế suất\tXuất xứ\nVan\t100.000\t130.000\t1,3\t5%\t8%\tĐức');
  T('nhận Giá mua, Đơn giá, Hệ số, CK, VAT, Xuất xứ', P.ro.join() === 'name,cost,price,coef,disc_pct,vat_line,origin', P.ro);
  T('đọc đúng số', P.rows[0].cost === 100000 && P.rows[0].price === 130000 && P.rows[0].coef === 1.3 && P.rows[0].disc_pct === 5 && P.rows[0].vat_line === 8, P.rows[0]);
  T('đơn giá mua / giá nhập / giá vốn / giá NCC đều là giá mua', await E(`['Đơn giá mua','Giá nhập','Giá vốn','Giá NCC','Đơn giá nhập (VNĐ)'].every(t=>qiGuess(t)==='cost')&&['Đơn giá','Giá bán','Giá chào','Đơn giá (VNĐ)'].every(t=>qiGuess(t)==='price')`));
  P = await G('Van\t10\t800.000\t1.000.000\t10.000.000\nLăng\t2\t200.000\t300.000\t600.000'); T('không tiêu đề: SL, Giá mua, Đơn giá, bỏ Thành tiền', P.ro.join() === 'name,qty,cost,price,', P.ro);
  P = await G('Van\t10\t800.000\t8.000.000\nLăng\t2\t200.000\t400.000'); T('không tiêu đề, 1 giá + Thành tiền → chỉ Đơn giá', P.ro.join() === 'name,qty,price,', P.ro);
  P = await E(`qiRows([['Tên','SL','VAT','Hệ số'],['Ống',16.125,0.1,1.125]],['name','qty','vat_line','coef'],0)`); T('số thật trong file: 16,125 mét; 0,1 = 10%; hệ số 1,125', P[0].qty === 16.125 && P[0].vat_line === 10 && P[0].coef === 1.125, P);
  P = await G('Tên\tSL\tGiá mua\nVan\t1\tliên hệ'); T('giá mua "liên hệ" → để trống, có báo', P.rows[0].cost === '' && /Giá mua "liên hệ" không phải số/.test((P.rows[0].warn || []).join()), P.rows);
  T('cách chọn cột nhớ từ bản cũ không giữ cái sai', await E(`(()=>{localStorage.setItem(QI_KEY,JSON.stringify({'h:ten|gia mua':['name','price'],'h:ten|sl':['name','']}));const r=[qiMem('h:ten|gia mua'),qiMem('h:ten|sl')];qiMem('h:ten|gia mua',['name','price']);r.push(qiMem('h:ten|gia mua'));localStorage.removeItem(QI_KEY);return r[0]===null&&r[1].length===2&&r[2][1]==='price'})()`));
  await newQ(0); await E(`document.querySelector('#btnQImp').click()`); await sleep(400);
  await paste(`document.querySelector('#qiPaste')`, 'Tên hàng\tĐVT\tSL\tGiá mua\tHệ số\tVAT\nTủ chữa cháy mẫu A\tCái\t10\t800.000\t1,25\t8%'); await sleep(1500);
  T('hộp nhập: ô chọn cột có Giá mua, Hệ số, VAT; xem trước có cột Giá mua', await E(`[...document.querySelectorAll('.qirc select')].map(s=>s.value).join()`) === 'name,unit,qty,cost,coef,vat_line' && await E(`/Giá mua/.test(document.querySelector('table.qit thead').textContent)&&/800\\.000/.test(document.querySelector('table.qit tbody').textContent)`));
  await pg.shot(SHOT + '/s206_hop_nhap.png'); await E(`document.querySelector('.mf button.pri').click()`); await sleep(2000); L = await rows();
  T('thêm vào báo giá: mua 800.000, hệ số 1,25, bán 1.000.000, VAT 8', L.length === 1 && L[0].cost === '800.000' && L[0].coef === '1.25' && L[0].price === '1.000.000' && L[0].vat_line === '8', L); await noToast();

  console.log('— 3. Số tự cách hàng nghìn khi gõ');
  const pr = cell('price', 0); await E(`${pr}.focus()`); await sleep(100);
  await type('1250000'); T('gõ 1250000 → thấy ngay 1.250.000', await raw(pr) === '1.250.000' && await car(pr) === 9, await raw(pr));
  await E(`${pr}.setSelectionRange(1,1)`); await type('9'); T('chèn giữa số: con trỏ đứng đúng', await raw(pr) === '19.250.000' && await car(pr) === 2, [await raw(pr), await car(pr)]);
  await key('Backspace', 8); T('xóa lùi', await raw(pr) === '1.250.000' && await car(pr) === 1, [await raw(pr), await car(pr)]);
  await E(`${pr}.setSelectionRange(2,2)`); await key('Backspace', 8); T('xóa qua dấu chấm không bị kẹt', await raw(pr) === '250.000', await raw(pr));
  await E(`${pr}.select()`); await type('2500,5'); T('phẩy thập phân', await raw(pr) === '2.500,5', await raw(pr));
  await E(`${pr}.select()`); await type('1.450.000'); T('tự gõ dấu chấm vẫn đúng', await raw(pr) === '1.450.000', await raw(pr));
  await E(`${pr}.select()`); await type('900000'); await E(`${pr}.blur()`); await sleep(200); T('dữ liệu nhận 900000, thành tiền đúng', /9\.000\.000/.test(await E(`document.querySelector('table.le tbody [data-amt]').textContent`)), await rows());
  const cf = cell('coef', 0); await E(`${cf}.focus()`); await sleep(100); await type('1.35'); T('hệ số gõ 1.35 không bị gom nhóm', await raw(cf) === '1.35', await raw(cf)); await E(`${cf}.blur()`); await sleep(200);
  T('hệ số 1,35 → giá bán 1.080.000', (await rows())[0].price === '1.080.000', (await rows())[0]);
  const qt = cell('qty', 0); await E(`${qt}.focus()`); await sleep(100); await type('12500'); T('ô SL cũng tự cách', await raw(qt) === '12.500' && await E(`${qt}.value`) === '12500', await raw(qt));
  await E(`${qt}.select()`); await pg.send('Input.insertText', { text: '1,234,567' }); await E(`${qt}.blur()`); T('số kiểu Excel 1,234,567', await E(`${qt}.value`) === '1234567', await raw(qt));

  if (process.env.LOGIC !== '1') {
    console.log('— 4. Quy chuẩn hiển thị');
    await E(`document.fonts.ready.then(()=>1)`);
    T('chữ Geist đi kèm app, đủ dấu tiếng Việt', await E(`[...document.fonts].filter(f=>/Geist/.test(f.family)&&f.status==='loaded').length`) === 2 && /^"?Geist/.test(await E(`getComputedStyle(document.body).fontFamily`)));
    const it = [{ name: 'Tủ chữa cháy mẫu', unit: 'Cái', qty: 1250, cost: 1000000, coef: 1.2, price: 1200000, vat_line: 10 }], q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10, status: 'Nháp', contact: 'Anh Mẫu', warranty: '12 tháng' }, items: it })).data.quote, d = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, vat_pct: 10, doc_no: '01/HĐ-MẪU', sign_date: await E('today()') }, items: it })).data.doc;
    const small = () => E(`(()=>{const o={};document.querySelectorAll('#main *').forEach(e=>{if(!e.offsetParent||e.closest('svg,.cnt'))return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const f=parseFloat(getComputedStyle(e).fontSize);if(f<12||![12,13,14,16,19,22].includes(f))o[f+' '+e.tagName+'.'+e.className]=e.textContent.trim().slice(0,30)});return o})()`);
    for (const h of ['#/quotes', '#/quote/' + q.id, '#/doc/' + d.id, '#/project/' + pj.id, '#/customers', '#/dashboard', '#/purchases', '#/settings']) { await go('#/customers', 700); await go(h, 1800); const r = await small(); T('cỡ chữ chỉ gồm 12, 13 / 14 / 16 / 19 / 22: ' + h.replace(/\/[^/]*$/, m => m.length > 14 ? '/…' : m), Object.keys(r).length === 0, r);
      T('  không tràn ngang trang', await E(`document.querySelector('#main').scrollWidth-document.querySelector('#main').clientWidth`) <= 1); }

    console.log('— 5. Lưu xong ô mờ, bấm Sửa mới nhập');
    for (const [nm, h] of [['báo giá', '#/quote/' + q.id], ['hợp đồng', '#/doc/' + d.id]]) {
      await go('#/customers', 700); await go(h, 2600);
      const st = () => E(`(()=>{const f=document.querySelector('.fcard .fg'),t=[...f.querySelectorAll('.vl-tx')].find(x=>x.offsetParent),i=[...f.querySelectorAll('input:not([type=hidden]):not(.ss-sel)')].filter(x=>x.offsetParent&&!x.disabled&&!x.readOnly).length;const s=t&&getComputedStyle(t);return {o:i,bg:s?s.backgroundColor:'',bd:s?s.borderTopWidth:'',edit:!!document.getElementById('btnEdit')&&document.getElementById('btnEdit').offsetParent!==null}})()`);
      let v = await st(); T(nm + ' mở lại: ô mờ có khung, không gõ được', v.o === 0 && v.bd === '1px' && v.bg === 'rgb(245, 245, 245)' && v.edit, v);
      await E(`document.getElementById('btnEdit').click()`); await sleep(500); v = await st(); T(nm + ' bấm Sửa: ô sáng lại, gõ được', v.o > 0 && !v.edit, v);
      const lb = await E(`[...document.querySelectorAll('.fcard .fg>label')].filter(l=>l.offsetParent&&l.querySelector('.fl')&&[...l.querySelectorAll('input:not(.ss-sel):not([type=checkbox]),select:not(.ss-sel)')].some(x=>x.offsetHeight>8)).map(l=>[l.innerText.slice(0,30),l.querySelector('.fl').getBoundingClientRect().bottom-[...l.querySelectorAll('input:not(.ss-sel):not([type=checkbox]),select:not(.ss-sel)')].filter(x=>x.offsetHeight>8)[0].getBoundingClientRect().top]).filter(x=>x[1]>1)`); T(nm + ': nhãn nằm trên ô', lb.length === 0, lb);
      if (nm === 'báo giá') { const e = `document.querySelector('.fcard textarea,.fcard input[placeholder*="lấy đại diện"]')`; await E(`(()=>{const e=${e};e.value='Đã sửa';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await click('Lưu'); await sleep(2600); v = await st(); T('Lưu xong tự khóa mờ lại, ở nguyên trang', v.o === 0 && v.edit && /quote/.test(await E('location.hash')), [v, await E('location.hash')]); }
    }
    await noToast(); await newQ(1); await paste(cell('name', 0), 'Tên hàng\tSL\tĐơn giá\nVan mẫu\t2\t100.000'); await sleep(300); await click('Lưu'); await sleep(3000);
    const hs = await E('location.hash'); T('báo giá mới: Lưu xong mở đúng báo giá vừa lưu, đã khóa mờ', /^#\/quote\/(?!new)/.test(hs) && await E('!!(S.viewLock&&S.viewLock.locked)'), hs);
    await E(`[...document.querySelectorAll('.toast .ta')].filter(b=>b.textContent==='Quay lại').pop().click()`); await sleep(2000); T('bấm Quay lại → về danh sách, không quay lại trang "mới"', await E('location.hash') === '#/quotes', await E('location.hash'));
    await dims(390, 844, true); await go('#/quote/' + q.id, 2600); T('điện thoại: không tràn ngang, ô mờ cao ≥ 40', await E(`document.documentElement.scrollWidth`) <= 390 && await E(`[...document.querySelectorAll('.vl-f>.vl-tx')].filter(x=>x.offsetParent).every(x=>x.offsetHeight>=40)`));
  }
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

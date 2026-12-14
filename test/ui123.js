// Bản 123: chuyển dòng hàng lên / xuống ở mọi bảng dòng hàng — tay nắm ≡ kéo thả, Alt+↑/↓, nút Lên/Xuống ở Chi tiết dòng, Ctrl+Z hoàn tác.
// Thứ tự lưu = vị trí dòng (line_no đánh lại khi lưu) → không đổi cấu trúc dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const vn = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const names = () => E(`[...document.querySelectorAll('table.le tbody [data-k="name"]')].map(i=>i.value)`);
  const key = async (k, mods) => { const code = { ArrowUp: 38, ArrowDown: 40, z: 90, Escape: 27 }[k]; for (const type of ['rawKeyDown', 'keyUp']) await pg.send('Input.dispatchKeyEvent', { type, key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, windowsVirtualKeyCode: code, modifiers: mods || 0 }); await sleep(250); };
  const center = sel => E(`(()=>{const e=${sel};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  const mouse = (type, x, y, buttons) => pg.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: buttons == null ? 1 : buttons, clickCount: 1 });

  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tomoken','Bình','Bình bột ABC 4kg','ABC4','Bình',165000,210000,'Đang bán'],[2,'Ha To','Tủ','Tủ chữa cháy trong nhà','TCC-01','Cái',1500000,2500000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})();1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Cơ điện Nam Long' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Nam Long', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const L = [['Bình bột ABC 4kg', 'Bình', 20, 210000], ['Bình CO2 5kg', 'Bình', 10, 732000], ['Tủ chữa cháy trong nhà', 'Cái', 3, 2500000], ['Bảng tiêu lệnh PCCC', 'Cái', 50, 60000]].map(x => ({ name: x[0], unit: x[1], qty: x[2], price: x[3], cost: Math.round(x[3] / 1.2) }));
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: L })).data.quote;
  const total0 = (await A('get', { table: 'quotes', id: q.id })).data.items.reduce((s, x) => s + x.qty * x.price, 0);

  console.log('— 1. Báo giá: tay nắm, kéo thả, hoàn tác');
  await go('#/quote/' + q.id, 3000);
  let g = await E(`({n:document.querySelectorAll('table.le tbody .le-grip').length,vis:[...document.querySelectorAll('table.le tbody .le-grip')].filter(b=>getComputedStyle(b).visibility!=='hidden').length})`);
  T('BG đang khóa (chế độ xem): không chuyển dòng được', g.vis === 0, g);
  await edit();
  g = await E(`(()=>{const b=[...document.querySelectorAll('table.le tbody .le-grip')];return {n:b.length,op:getComputedStyle(b[0]).opacity,lab:b[0].getAttribute('aria-label'),title:b[0].title,svg:!!b[0].querySelector('svg')}})()`);
  T('bấm Sửa → mỗi dòng có tay nắm ≡ (4 dòng), có tên đọc màn hình', g.n === 4 && g.svg && /Chuyển dòng 1/.test(g.lab) && /Alt\+↑/.test(g.title), g);
  // máy chạy test không có chuột thật (hover: none) → kiểm luật CSS: máy tính có chuột thì ẩn tay nắm khi chưa rê vào dòng
  const hov = await E(`[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).filter(r=>r.media&&/hover/.test(r.conditionText)&&/fine/.test(r.conditionText)).map(r=>r.cssText).filter(t=>/le-grip/.test(t)).join(' ')`);
  T('máy tính có chuột: tay nắm ẩn khi chưa rê vào dòng, rê vào thì hiện', /tr:not\(:hover\)\s*>\s*td\s*>\s*button\.le-grip[^{]*\{\s*opacity:\s*0/.test(hov), hov);
  // kéo dòng 4 lên trên cùng
  const a = await center(`document.querySelectorAll('table.le tbody .le-grip')[3]`);
  const t0 = await E(`(()=>{const r=document.querySelectorAll('table.le tbody tr')[0].getBoundingClientRect();return {x:r.left+40,y:r.top+4}})()`);
  await mouse('mouseMoved', a.x, a.y, 0); await mouse('mousePressed', a.x, a.y);
  for (let k = 1; k <= 6; k++) { await mouse('mouseMoved', a.x, a.y + (t0.y - a.y) * k / 6); await sleep(40); if (k === 3) { await sleep(150); await pg.shot(SHOT + '/s123_1_keo_dong.png'); } }
  const mid = await E(`({drag:document.querySelectorAll('tr.le-drag').length,drop:[...document.querySelectorAll('table.le tbody tr')].findIndex(t=>t.classList.contains('le-drop-b')),body:document.body.classList.contains('le-dragging')})`);
  T('đang kéo: dòng kéo tô xanh, vạch xanh báo chỗ thả trên dòng 1', mid.drag === 1 && mid.drop === 0 && mid.body, mid);
  await mouse('mouseReleased', a.x, t0.y, 0); await sleep(400);
  let N = await names();
  T('thả → "Bảng tiêu lệnh" lên dòng 1, các dòng khác dịch xuống', N.join('|') === 'Bảng tiêu lệnh PCCC|Bình bột ABC 4kg|Bình CO2 5kg|Tủ chữa cháy trong nhà', N);
  T('số thứ tự đánh lại 1–4', (await E(`[...document.querySelectorAll('table.le tbody .le-no')].map(b=>b.textContent).join(',')`)) === '1,2,3,4');
  T('sau khi thả không còn vạch / lớp kéo', (await E(`document.querySelectorAll('.le-drag,.le-drop-b,.le-drop-a').length+(document.body.classList.contains('le-dragging')?1:0)`)) === 0);
  const toastT = await E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' | ')`);
  T('thông báo "Đã chuyển … từ dòng 4 sang dòng 1" kèm nút Hoàn tác', /Đã chuyển “Bảng tiêu lệnh PCCC” từ dòng 4 sang dòng 1/.test(toastT) && /Hoàn tác/.test(toastT), toastT);
  await NOPOP(); await E(`document.activeElement&&document.activeElement.blur();1`);
  await key('z', 2); N = await names();
  T('Ctrl+Z → về lại thứ tự cũ', N.join('|') === L.map(x => x.name).join('|'), N);
  // kéo rồi bấm Esc → hủy
  const a2 = await center(`document.querySelectorAll('table.le tbody .le-grip')[0]`);
  await mouse('mouseMoved', a2.x, a2.y, 0); await mouse('mousePressed', a2.x, a2.y); await mouse('mouseMoved', a2.x, a2.y + 120); await sleep(100);
  await key('Escape'); await mouse('mouseReleased', a2.x, a2.y + 120, 0); await sleep(300);
  T('đang kéo bấm Esc → hủy, không đổi thứ tự', (await names()).join('|') === L.map(x => x.name).join('|'), await names());

  console.log('— 2. Bàn phím Alt+↑ / Alt+↓');
  await E(`document.querySelector('table.le tbody [data-k="name"][data-i="0"]').focus();1`);
  await key('ArrowDown', 1); N = await names();
  T('Alt+↓ ở ô Tên dòng 1 → dòng xuống vị trí 2', N[1] === 'Bình bột ABC 4kg' && N[0] === 'Bình CO2 5kg', N);
  const f = await E(`(()=>{const a=document.activeElement;return a&&a.getAttribute('data-k')+':'+a.getAttribute('data-i')})()`);
  T('con trỏ đi theo dòng (ô Tên dòng 2)', f === 'name:1', f);
  await key('ArrowDown', 1); await key('ArrowDown', 1); await key('ArrowDown', 1); N = await names();
  T('Alt+↓ ở dòng cuối không làm gì (không lỗi)', N[3] === 'Bình bột ABC 4kg' && N.length === 4, N);
  await key('ArrowUp', 1); N = await names();
  T('Alt+↑ → lên lại 1 dòng', N[2] === 'Bình bột ABC 4kg', N);
  await E(`document.querySelectorAll('table.le tbody .le-grip')[2].focus();1`); await key('ArrowUp'); N = await names();
  T('đứng ở tay nắm bấm ↑ → chuyển dòng, tay nắm vẫn được chọn', N[1] === 'Bình bột ABC 4kg' && (await E(`document.activeElement.getAttribute('data-gi')`)) === '1', N);

  console.log('— 3. Hộp Chi tiết dòng: nút Lên / Xuống');
  await E(`document.querySelectorAll('table.le tbody .le-no')[3].click();1`); await sleep(500);
  let md = await E(`({pos:document.getElementById('lelnPos').textContent,up:!!document.getElementById('lelnUp'),dn:document.getElementById('lelnDown').disabled})`);
  T('hộp Chi tiết dòng có nút ↑ Lên / ↓ Xuống (dòng cuối: Xuống mờ)', md.up && md.dn && md.pos === 'Dòng 4 / 4', md);
  const n4 = (await names())[3];
  await E(`document.getElementById('lelnUp').click();1`); await sleep(300);
  md = await E(`({pos:document.getElementById('lelnPos').textContent,nm:document.getElementById('leln_name').value})`);
  T('bấm ↑ Lên → hộp theo dòng vừa chuyển (Dòng 3 / 4, cùng tên)', md.pos === 'Dòng 3 / 4' && md.nm === n4, md);
  await pg.shot(SHOT + '/s123_2_chi_tiet_dong.png');
  await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Đóng').click();1`); await sleep(400);
  N = await names();
  T('bảng chính cập nhật đúng thứ tự', N[2] === n4, N);
  const want = N.slice(), tot = await E(`document.querySelector('table.le tfoot').textContent`);
  T('đổi thứ tự không đổi tổng tiền', tot.includes(vn(total0)), { tot, total0 });

  console.log('— 4. Lưu → thứ tự giữ đúng');
  await save();
  const it = (await A('get', { table: 'quotes', id: q.id })).data.items.sort((x, y) => x.line_no - y.line_no);
  T('lưu BG: thứ tự dòng theo bảng, line_no 1–4', it.map(x => x.name).join('|') === want.join('|') && it.map(x => x.line_no).join(',') === '1,2,3,4', it.map(x => [x.line_no, x.name]));
  T('lưu BG: giữ nguyên id dòng, giá, SL', it.every(x => L.some(l => l.name === x.name && l.qty === x.qty && l.price === x.price)), it);

  console.log('— 5. HĐ: chuyển dòng, phiếu giao vẫn đúng dòng');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: '123/2026/HĐMB', vat_pct: 10, terms: [{ name: 'Tạm ứng', pct: 100, days: 7, base: 'sign' }] }, items: L })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items.sort((x, y) => x.line_no - y.line_no);
  await go('#/doc/' + hd.id, 3500); await edit();
  await E(`document.querySelector('#docTabs .dtab[data-k="lines"]').click();1`); await sleep(500);
  await E(`document.querySelector('table.le tbody [data-k="name"][data-i="2"]').focus();1`);
  await key('ArrowUp', 1); await key('ArrowUp', 1);
  const hdN = await names(); await save();
  const hdAfter = await E(`({hash:location.hash,md:[...document.querySelectorAll('#modals .ov')].map(o=>o.textContent.slice(0,300)),t:[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent)})`);
  const it2 = (await A('get', { table: 'docs', id: hd.id })).data.items.sort((x, y) => x.line_no - y.line_no);
  T('HĐ: Alt+↑ 2 lần → "Tủ chữa cháy" lên dòng 1, id dòng giữ nguyên', it2[0].name === 'Tủ chữa cháy trong nhà' && it2[0].id === its[2].id && it2.length === 4, { saved: it2.map(x => [x.line_no, x.name]), hdN, hdAfter });
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(1), status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 5 }, { doc_id: hd.id, doc_item_id: its[2].id, name: its[2].name, unit: 'Cái', qty: 1 }] })).data;
  const dlId = dl.id || (dl.delivery && dl.delivery.id) || (dl.rec && dl.rec.id);
  await go('#/delivery/' + dlId, 3000); await edit();
  T('phiếu giao: có tay nắm chuyển dòng', (await E(`document.querySelectorAll('table.le tbody .le-grip').length`)) === 2);
  await E(`document.querySelector('table.le tbody [data-k="qty"][data-i="1"]').focus();1`); await key('ArrowUp', 1); await save();
  const dItems = (await A('get', { table: 'deliveries', id: dlId })).data.items.sort((x, y) => x.line_no - y.line_no);
  T('phiếu giao: đổi thứ tự lưu đúng, mỗi dòng vẫn gắn đúng dòng HĐ', dItems[0].doc_item_id === its[2].id && dItems[1].doc_item_id === its[0].id && dItems[0].qty === 1, dItems.map(x => [x.line_no, x.name, x.doc_item_id === its[2].id]));

  console.log('— 6. Đơn mua và phiếu kho');
  const ncc = (await A('supplierSave', { rec: { name: 'NCC Bình Minh 123' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: addD(-3), vat_pct: 10, status: 'DA_DAT' }, items: its.slice(0, 3).map(x => ({ project_id: pj.id, doc_id: hd.id, doc_item_id: x.id, name: x.name, unit: x.unit, qty: 1, price: 100000 })) })).data.purchase;
  await go('#/purchase/' + pu.id, 3000);
  T('đơn mua đang khóa: tay nắm ẩn', (await E(`[...document.querySelectorAll('#view tbody .le-grip')].filter(b=>getComputedStyle(b).visibility!=='hidden').length`)) === 0);
  await edit();
  T('đơn mua bấm Sửa: 3 tay nắm', (await E(`[...document.querySelectorAll('#view tbody .le-grip')].filter(b=>!b.disabled).length`)) === 3);
  await E(`document.querySelectorAll('#view tbody .le-grip')[2].focus();1`); await key('ArrowUp'); await key('ArrowUp'); await save();
  const pItems = (await A('purchaseGet', { id: pu.id })).data.items.sort((x, y) => x.line_no - y.line_no);
  T('đơn mua: dòng 3 lên dòng 1 sau khi lưu', pItems.map(x => x.name).join('|') === [its[2].name, its[0].name, its[1].name].join('|'), pItems.map(x => [x.line_no, x.name]));
  const pk = (await A('stockVoucherSave', { rec: { kind: 'NHAP_KHAC', date: addD(-2), note: 'Nhập mẫu 123' }, items: [{ item_code: 'SP0001', qty: 4, cost: 160000 }, { item_code: 'SP0002', qty: 1, cost: 1500000 }] }));
  const pkId = pk.data && pk.data.voucher && pk.data.voucher.id;
  await go('#/stockv/' + pkId, 3000); await edit();
  await E(`[...document.querySelectorAll('#view tbody tr')][1].querySelector('input').focus();1`); await key('ArrowUp', 1); await save();
  const kItems = (await A('stockVoucherGet', { id: pkId })).data.items.sort((x, y) => x.line_no - y.line_no);
  T('phiếu kho: Alt+↑ → SP0002 lên dòng 1 sau khi lưu', kItems.map(x => x.item_code).join(',') === 'SP0002,SP0001', kItems.map(x => [x.line_no, x.item_code]));

  console.log('— 7. Bảng chứng từ kèm theo (rowsEditor)');
  const rr = await E(`(()=>{const r=[{name:'Biên bản giao hàng',qty:1},{name:'C/O',qty:1},{name:'C/Q',qty:2}];const ed=attEditor(r);ed.id='t123';document.body.appendChild(ed);const g=ed.querySelectorAll('.le-grip');g[2].focus();g[2].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));const out={n:g.length,order:r.map(x=>x.name).join('|'),th:ed.querySelectorAll('thead th').length,td:ed.querySelector('tbody tr').cells.length};ed.remove();return out})()`);
  T('chứng từ kèm theo: có tay nắm, ↑ chuyển dòng, tiêu đề khớp số cột', rr.n === 3 && rr.order === 'Biên bản giao hàng|C/Q|C/O' && rr.th === rr.td, rr);

  console.log('— 8. Điện thoại: tay nắm luôn hiện');
  await go('#/quote/' + q.id, 3000);
  await pg.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await pg.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(800);
  await edit();
  const mb = await E(`(()=>{const b=document.querySelector('table.le tbody .le-grip');const r=b.getBoundingClientRect();return {op:getComputedStyle(b).opacity,w:Math.round(r.width),h:Math.round(r.height),ta:getComputedStyle(b).touchAction}})()`);
  T('điện thoại: tay nắm luôn hiện, đủ to để chạm, không cuộn trang khi kéo', mb.op === '1' && mb.w >= 22 && mb.h >= 28 && mb.ta === 'none', mb);
  await E(`document.querySelector('table.le').scrollIntoView({block:'start'});window.scrollBy(0,-60);1`); await sleep(200);
  await pg.shot(SHOT + '/s123_3_dien_thoai.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

// Bản 205 — giao diện: xuất xưởng / bảo hành danh sách chỉ xem + bảng điền 1 dòng; BG, HĐ, phiếu giao bấm đúp mở chi tiết có xem trước, nhãn trùng tên
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const click = txt => E(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(txt)}).pop();if(!b)return false;b.click();return true})()`);
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(500); if (await E(`!!document.querySelector('#leaveBox')`)) await click('Bỏ thay đổi'); await sleep(w || 2600); };
  const dims = (w, hh, s, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: hh, deviceScaleFactor: s || +process.env.DSF || 1, mobile: !!m }); await dims(1366, 900);
  const mouse = async (sel, n) => { const p = await E(`(()=>{const e=${sel};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+Math.min(60,r.width/2),r.top+r.height/2]})()`); for (let k = 1; k <= n; k++) for (const type of ['mousePressed', 'mouseReleased']) await pg.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: k }); await sleep(500); };
  const key = async k => { for (const type of ['keyDown', 'keyUp']) await pg.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Escape: 27, PageDown: 34, PageUp: 33 }[k] }); await sleep(300); };
  const val = id => E(`(document.querySelector('#lcm_${id}')||{}).value`), put = (id, v) => E(`(()=>{const e=document.querySelector('#lcm_${id}');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  const pos = () => E(`(document.querySelector('#lcmPos')||{}).textContent`), nMd = () => E(`document.querySelectorAll('#modals .ov').length`), warn = () => E(`(e=>e&&!e.hidden?e.textContent:'')([...document.querySelectorAll('.lcm-w')].pop())`);
  const prev = async () => { await sleep(500); return E(`(()=>{const d=[...document.querySelectorAll('.lpv-fr')].pop().contentDocument;return {t:d.body.innerText.replace(/\\s+/g,' '),m:[...d.querySelectorAll('mark')].map(x=>x.textContent).join('|')}})()`); };
  const NM = 'Cánh cho tủ chữa cháy vách tường kích thước: H800x1200x210mm', L = (name, qty, spec, x) => Object.assign({ name, unit: 'Cái', qty, price: 1000000, spec }, x);
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Khu chung cư cao tầng CT-01', customer_id: cu.id, address: 'Đường Số 1, TP. Hà Nội' } })).data;
  const S1 = 'H1240 x W840 x D210 (mm), dày 1.2 mm, Thép, Sơn tĩnh điện màu đỏ GPH0303811', S2 = 'H1240 x W840 (mm), dày 1.2 mm, Thép, Sơn tĩnh điện màu trắng EH17153';
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, vat_pct: 10, doc_no: 'PO-01', sign_date: await E('today()') }, items: [L(NM, 25, S1), L(NM, 140, S2), L('Bình bột MFZL4', 10, '')] })).data.doc, pi = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: await E('today()'), status: 'NHAP' }, items: pi.map(x => ({ doc_id: po.id, doc_item_id: x.id, name: x.name, spec: x.spec, unit: 'Cái', qty: x.qty })) })).data.delivery;
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, S1, { model: 'TCC-1', cost: 800000 }), L('Tủ chữa cháy trong nhà', 4, S2, { model: 'TCC-1', cost: 800000 }), L('Kệ để 3 bình', 35, '', { model: 'K3' })] })).data.quote;
  await E('MEMO={};reloadLookups()'); await sleep(500);

  console.log('— 1. Xuất xưởng: danh sách chỉ xem');
  await E(`entityModal('certs',${JSON.stringify(pj.id)},{delivery_id:${JSON.stringify(dl.id)}},function(){})`); await sleep(2200);
  const rows = () => E(`[...document.querySelectorAll('#certList tr[data-i]')].map(r=>r.innerText.replace(/\\s+/g,' '))`), R = await rows();
  T('danh sách không có ô gõ, tên hiện đủ chữ', await E(`document.querySelectorAll('#certList input').length`) === 0 && R.length === 3 && R[0].includes(NM), R);
  T('2 dòng trùng tên có nhãn chỉ ra chỗ khác', /trùng tên với dòng 2, khác kích thước, màu sơn/.test(R[0]) && /trùng tên với dòng 1, khác/.test(R[1]) && !/trùng tên/.test(R[2]), R);
  T('nhãn kích thước ở tên khác ô thông số', /kích thước ở tên và ở thông số khác nhau/.test(R[1]) && !/khác nhau/.test(R[2]));
  await E(`document.querySelector('#certList').scrollIntoView({block:'center'});document.querySelectorAll('#toasts .toast').forEach(x=>x.remove())`); await pg.shot(SHOT + '/s205_1_danh_sach.png');
  await mouse(`document.querySelectorAll('#certList tr[data-i]')[1].cells[1]`, 2);
  T('bấm đúp dòng 2 → bảng điền dòng 2 / 3, đủ H, W; D trống', await pos() === 'Dòng 2 / 3' && await val('name') === NM && await val('h') === '1240' && await val('w') === '840' && await val('d') === '', [await pos(), await val('h')]);
  const w1 = await warn(); T('cảnh báo vàng: tên khác ô kích thước; dòng 1 có sâu 210', /Tên ghi H800x1200x210, ô kích thước đang là H1240 x W840/.test(w1) && /Dòng 1 có sâu 210/.test(w1), w1);
  let P = await prev(); T('xem trước đúng mẫu in: tên phiếu, khách, công trình, địa chỉ, thông số', /XUẤT XƯỞNG/.test(P.t) && /CƠ ĐIỆN MẪU/.test(P.t) && /CT-01/.test(P.t) && /Đường Số 1/.test(P.t) && /EH17153/.test(P.t) && !/GPH0303811/.test(P.t) && /màu trắng EH17153/.test(P.t), P);
  await put('d', '210'); P = await prev(); T('gõ sâu 210 → xem trước đổi ngay, tô vàng đúng ô', P.m === 'H1240 x W840 x D210 (mm)', P); T('khung xem trước vừa đủ, không thanh cuộn', await E(`(()=>{const f=[...document.querySelectorAll('.lpv-fr')].pop(),d=f.contentDocument,z=+d.documentElement.style.zoom,b=d.querySelector('table').getBoundingClientRect(),k=b.bottom>f.clientHeight*1.01/1?0:1;return d.documentElement.style.overflow==='hidden'&&(k||b.bottom*z<=f.clientHeight)})()`)); T('cảnh báo "đang trống" tự mất', !/Dòng 1 có sâu/.test(await warn()), await warn());
  await E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove())`); await pg.shot(SHOT + '/s205_2_bang_dien.png');
  await click('Hủy sửa dòng này'); await sleep(200); T('Hủy sửa → sâu trống lại, vẫn ở dòng 2', await val('d') === '' && await pos() === 'Dòng 2 / 3');
  await key('PageUp'); T('PageUp → dòng 1', await pos() === 'Dòng 1 / 3' && await val('d') === '210'); await key('PageDown');
  await E(`document.querySelector('#lcmCopy').click()`); await sleep(200); T('Chép từ dòng 1: hỏi trước khi ghi đè', await E(`!!document.querySelector('.pop.ask')`)); await E(`document.querySelector('.pop.ask .pri').click()`); await sleep(200);
  T('chép thông số, giữ tên và số lượng', await val('d') === '210' && await val('qty') === '140'); await click('Hủy sửa dòng này');
  await put('w', '850'); await click('Xong, sang dòng sau'); await sleep(200); T('Xong, sang dòng sau → dòng 3', await pos() === 'Dòng 3 / 3'); T('dòng cuối: nút đổi thành thêm dòng mới', /thêm dòng mới/.test(await E(`document.querySelector('#lcmDone2').textContent`)));
  await key('Escape'); T('Esc chỉ đóng bảng điền, phiếu vẫn mở', await nMd() === 1 && !(await pos())); T('danh sách cập nhật W850', /W850/.test((await rows())[1]), await rows());
  await E(`document.querySelectorAll('#certList tr[data-i]')[0].focus()`); await key('Enter'); T('Enter ở dòng → mở bảng điền', await pos() === 'Dòng 1 / 3', await pos());
  await E(`(()=>{document.querySelector('#lcmAll').open=true;const i=document.querySelectorAll('.cert-tw tbody tr')[3].querySelectorAll('input')[3];i.value='Theo mẫu duyệt';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await key('Escape');
  await click('Lưu xuất xưởng'); await sleep(2000); const ce = (await A('list', { table: 'certs', project_id: pj.id })).data[0];
  T('lưu đủ: ghi chú, W850, 3 thiết bị, địa chỉ', ce && ce.items.length === 3 && ce.items[0].params[3].note === 'Theo mẫu duyệt' && ce.items[1].params[0].value === 'H1240 x W850 (mm)' && ce.address === 'Đường Số 1, TP. Hà Nội', ce);
  await E('closeAllModals()');

  console.log('— 2. Bảo hành');
  await E(`entityModal('warranties',${JSON.stringify(pj.id)},{delivery_id:${JSON.stringify(dl.id)}},function(){})`); await sleep(2000);
  await mouse(`document.querySelectorAll('#bhList tr[data-i]')[0].cells[1]`, 2); await put('note', 'Lô 12'); P = await prev(); T('bảng điền + xem trước phiếu bảo hành', /PHIẾU BẢO HÀNH/.test(P.t) && P.m === 'Lô 12', P); await pg.shot(SHOT + '/s205_3_bao_hanh.png'); await key('Escape');
  await click('Lưu bảo hành'); await sleep(1800); T('lưu đúng', (await A('list', { table: 'warranties', project_id: pj.id })).data[0].items[0].note === 'Lô 12'); await E('closeAllModals()');

  console.log('— 3. Báo giá, PO, phiếu giao');
  await go('#/quote/' + q.id, 2800); await E(`(document.getElementById('btnEdit')||{click(){}}).click()`); await sleep(500);
  const cell = (k, i) => `document.querySelector('table.le [data-k="${k}"][data-i="${i}"]')`;
  T('nhãn trùng tên dưới tên hàng', (await E(`[...document.querySelectorAll('table.le .dup-n')].map(x=>x.textContent)`)).join('|') === 'trùng tên với dòng 2, khác quy cách|trùng tên với dòng 1, khác quy cách', await E(`[...document.querySelectorAll('table.le .dup-n')].map(x=>x.textContent)`));
  await pg.shot(SHOT + '/s205_4_bao_gia.png');
  await mouse(cell('name', 1), 2); T('bấm đúp ô Tên hàng → chi tiết dòng 2', await E(`(document.querySelector('#lelnPos')||{}).textContent`) === 'Dòng 2 / 3');
  await E(`(()=>{const e=document.querySelector('#leln_price');e.focus();e.value='1.250.000';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`); P = await prev();
  T('xem trước dòng báo giá, tô vàng đơn giá, không lộ giá mua', P.m === '1.250.000' && /5\.000\.000/.test(P.t) && !/800\.000/.test(P.t), P); await pg.shot(SHOT + '/s205_5_chi_tiet_bg.png'); await key('Escape');
  await mouse(cell('model', 2), 2); T('ô Model (có khung nổi) bấm đúp cũng mở, dòng 3', await E(`(document.querySelector('#lelnPos')||{}).textContent`) === 'Dòng 3 / 3' && !(await E(`!!document.querySelector('#growBox')`))); await key('Escape');
  await E('document.activeElement.blur()'); await mouse(cell('name', 0), 1); await mouse(cell('name', 0), 2); T('đang đứng trong ô: bấm đúp để bôi đen chữ, không mở bảng', await nMd() === 0);
  await go('#/delivery/' + dl.id, 2600); await mouse(`document.querySelectorAll('table.le tbody tr')[0].cells[2]`, 2);
  P = await prev(); T('phiếu giao đang xem: bấm đúp mở chi tiết chỉ xem, có xem trước BBGH', await E(`document.querySelector('#leln_name').disabled`) && /GPH0303811/.test(P.t), P); await key('Escape');
  await go('#/doc/' + po.id, 2800); await E(`[...document.querySelectorAll('[role=tab]')].find(b=>/^Dòng hàng/.test(b.textContent.trim())).click()`); await sleep(400); await mouse(`[...document.querySelectorAll('table.le tbody tr')].filter(r=>r.offsetParent&&r.querySelector('[data-k="name"]'))[1].querySelector('[data-k="name"]').closest('td')`, 2); P = await prev(); T('PO: xem trước như trên biên bản giao hàng', /EH17153/.test(P.t) && /Thương hiệu/.test(P.t), P); await key('Escape');

  console.log('— 4. Điện thoại');
  await dims(390, 844, 2, true); await go('#/project/' + pj.id, 1500); await E(`entityModal('certs',${JSON.stringify(pj.id)},readTable_('CERTS')[0],function(){})`); await sleep(1800);
  await E(`document.querySelector('#certList .lcs-a button').click()`); await sleep(900); T('nút Sửa mở bảng điền, không tràn ngang', await pos() === 'Dòng 1 / 3' && await E(`(()=>{const m=[...document.querySelectorAll('#modals .md')].pop().querySelector('.mb');return m.scrollWidth<=m.clientWidth+1})()`)); await pg.shot(SHOT + '/s205_6_dien_thoai.png');
  T('không có lỗi trên trang', pg.logs.length === 0, pg.logs.slice(0, 3));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message || e, e.stack); process.exit(1); });

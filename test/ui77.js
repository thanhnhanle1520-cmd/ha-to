// Bản 77: bảng nhỏ "Chi tiết dòng" cho dòng hàng BG / HĐ / PO (bấm số thứ tự dòng): ◀ i / n ▶, PageUp/PageDown,
// sửa mọi ô (cả Giá mua / Hệ số bị ẩn trên điện thoại), hệ số ↔ đơn giá tính như bảng, mỗi dòng sửa = 1 bước hoàn tác.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2800); };
  const KC = { z: ['KeyZ', 90] };
  const ctrlZ = async () => { for (const type of ['keyDown', 'keyUp']) await pg.send('Input.dispatchKeyEvent', { type, key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 }); await sleep(300); };
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>{const g=l=>{const i=t.querySelector('input[aria-label^="'+l+'"],textarea[aria-label^="'+l+'"]');return i?i.value:null};return {name:g('Tên hàng'),qty:g('SL'),cost:g('Giá mua'),price:g('Đơn giá'),coef:g('Hệ số'),note:g('Ghi chú')}})`);
  const total = () => E(`(()=>{const r=[...document.querySelectorAll('table.le tfoot tr')].find(t=>/Tổng thanh toán|Tổng giá trị \\(có VAT\\)/.test(t.textContent));return r?r.cells[1].textContent:null})()`);
  const md = `[...document.querySelectorAll('#modals .md.tkln-md')].pop()`;
  const pos = () => E(`(()=>{const m=${md};return m?m.querySelector('#lelnPos').textContent:''})()`);
  const nMd = () => E(`document.querySelectorAll('#modals .ov').length`);
  const setF = (k, v, change) => E(`(()=>{const e=${md}.querySelector('#leln_${k}');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));${change ? "e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();" : ''}return 1})()`);
  const fv = k => E(`${md}.querySelector('#leln_${k}').value`);
  const close = async () => { await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(300); };

  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tyco','Sprinkler','Đầu phun sprinkler hướng lên 74°C K5.6','TY7126','Cái',450000,600000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Khang' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Khang', customer_id: cu.id } })).data;
  const L = (name, qty, cost, coef) => ({ name, unit: 'Cái', qty, cost, coef, price: Math.round(cost * coef / 100) * 100, disc_pct: 0 });
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, 2800000, 1.2), L('Tủ chữa cháy ngoài nhà', 4, 3900000, 1.2), L('Kệ để 3 bình', 35, 380000, 1.2)] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Báo giá: mở bảng nhỏ, chuyển dòng');
  await go('#/quote/' + q.id, 3000); await SUA();
  const r0 = await rows(), t0 = await total();
  T('báo giá 3 dòng; số thứ tự dòng là nút "Chi tiết dòng 1" (chữ vẫn là 1)', r0.length === 3 && await E(`(()=>{const b=document.querySelector('table.le tbody tr td button.le-no');return b.getAttribute('aria-label')==='Chi tiết dòng 1'&&b.textContent==='1'})()`), r0);
  await E(`document.querySelector('table.le tbody tr td button.le-no').click()`); await sleep(500);
  T('mở bảng "Chi tiết dòng hàng", hiện "Dòng 1 / 3"', (await pos()) === 'Dòng 1 / 3', await pos());
  T('có đủ ô: Tên hàng, Quy cách, Model, Hãng, ĐVT, SL, Giá mua, Hệ số, Đơn giá, VAT %, Ghi chú', await E(`['name','spec','model','brand','unit','qty','cost','coef','price','vat_line','note'].every(k=>${md}.querySelector('#leln_'+k))`));
  T('ô trong bảng nhỏ đúng số liệu dòng 1 (tên, SL 10, giá mua 2.800.000, hệ số 1,2)', (await fv('name')) === 'Tủ chữa cháy trong nhà' && (await fv('qty')) === '10' && (await fv('cost')) === '2.800.000' && (await fv('coef')) === '1.2', [await fv('name'), await fv('qty'), await fv('cost'), await fv('coef')]);
  T('Thành tiền chỉ đọc = cột Thành tiền của bảng', await E(`${md}.querySelector('.tkln-cost b').textContent`) === await E(`document.querySelector('table.le tbody [data-amt]').textContent`));
  T('con trỏ vào ô đầu tiên (Tên hàng)', await E(`document.activeElement&&document.activeElement.id==='leln_name'`));
  await NOTOAST(); await pg.shot(SHOT + '/s77_1_bao_gia_chi_tiet.png');
  await E(`${md}.querySelector('#lelnNext').click()`); await sleep(200);
  T('▶ → "Dòng 2 / 3", vẫn 1 hộp thoại', (await pos()) === 'Dòng 2 / 3' && (await nMd()) === 1, [await pos(), await nMd()]);
  await E(`${md}.querySelector('#leln_name').dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}))`); await sleep(200);
  T('PageDown → "Dòng 3 / 3", ▶ khóa', (await pos()) === 'Dòng 3 / 3' && await E(`${md}.querySelector('#lelnNext').disabled`), await pos());
  await E(`${md}.querySelector('#leln_name').dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',bubbles:true}))`); await sleep(200);
  await E(`${md}.querySelector('#leln_name').dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',bubbles:true}))`); await sleep(200);
  T('PageUp hai lần → "Dòng 1 / 3", ◀ khóa', (await pos()) === 'Dòng 1 / 3' && await E(`${md}.querySelector('#lelnPrev').disabled`), await pos());

  console.log('— 2. Sửa trong bảng nhỏ: tính như bảng, cập nhật bảng chính');
  await setF('coef', '1.5', true); await sleep(300);
  T('đổi Hệ số 1,5 → Đơn giá trong bảng nhỏ = 4.200.000 (2.800.000 × 1,5)', (await fv('price')) === '4.200.000', await fv('price'));
  let r1 = await rows();
  T('bảng chính dòng 1 cũng đổi: hệ số 1.5, đơn giá 4.200.000', r1[0].coef === '1.5' && r1[0].price === '4.200.000', r1[0]);
  T('Thành tiền dòng 1 = 42.000.000, tổng báo giá đổi', await E(`${md}.querySelector('.tkln-cost b').textContent`) === '42.000.000' && (await total()) !== t0, await E(`${md}.querySelector('.tkln-cost b').textContent`));
  await setF('price', '3.500.000', true); await sleep(300);
  T('đổi Đơn giá 3.500.000 → Hệ số tự tính 1,25', (await fv('coef')) === '1.25', await fv('coef'));
  await setF('coef', '0.9', true); await sleep(300);
  T('hệ số < 1 → ô Hệ số tô đỏ (bán dưới giá mua)', await E(`${md}.querySelector('#leln_coef').classList.contains('neg-in')`));
  await setF('coef', '1.2', true); await sleep(200);
  await setF('note', 'Giao trước 15/12'); await sleep(200);
  T('gõ Ghi chú → bảng chính có ghi chú', (await rows())[0].note === 'Giao trước 15/12', (await rows())[0]);
  // sang dòng 2 sửa SL rồi đóng → 2 bước hoàn tác (mỗi dòng 1 bước)
  await E(`${md}.querySelector('#lelnNext').click()`); await sleep(200);
  await setF('qty', '6', true); await sleep(200);
  T('SL dòng 2 = 6 ở bảng chính', (await rows())[1].qty === '6', (await rows())[1]);
  await close();
  T('Esc đóng bảng nhỏ', (await nMd()) === 0);
  const ui = await E(`LE_ACTIVE.undoInfo().undo`);
  T('2 bước hoàn tác: "Sửa chi tiết dòng 1", "Sửa chi tiết dòng 2"', ui.length === 2 && ui[0] === 'Sửa chi tiết dòng 1' && ui[1] === 'Sửa chi tiết dòng 2', ui);
  await E(`(document.activeElement&&document.activeElement.blur(),document.body.focus(),1)`);
  await ctrlZ();
  T('Ctrl+Z lần 1 → SL dòng 2 về 4', (await rows())[1].qty === '4', (await rows())[1]);
  await ctrlZ();
  r1 = await rows();
  T('Ctrl+Z lần 2 → dòng 1 về như cũ (hệ số 1.2, đơn giá 3.400.000, không ghi chú), tổng như cũ', JSON.stringify(r1) === JSON.stringify(r0) && (await total()) === t0, { r1, r0 });

  console.log('— 3. Điện thoại: Giá mua / Hệ số ẩn ở bảng nhưng sửa được trong bảng nhỏ');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(500);
  T('điện thoại: cột Giá mua bị ẩn ở bảng chính', await E(`(()=>{const i=document.querySelector('table.le tbody input[aria-label^="Giá mua"]');return !i||i.offsetParent===null})()`));
  await E(`document.querySelector('table.le tbody tr td button.le-no').click()`); await sleep(500);
  const mob = await E(`(()=>{const m=${md};const r=m.getBoundingClientRect();const mb=m.querySelector('.mb');const c=m.querySelector('#leln_cost');return {w:r.width,inner:mb.scrollWidth>mb.clientWidth+1,over:document.documentElement.scrollWidth>window.innerWidth+1,cost:!!c&&c.offsetParent!==null,h:c?c.getBoundingClientRect().height:0}})()`);
  T('bảng nhỏ vừa màn hình, không tràn; ô Giá mua hiện, cao ≥ 44px', mob.w <= 390 && !mob.inner && !mob.over && mob.cost && mob.h >= 44, mob);
  await NOTOAST(); await pg.shot(SHOT + '/s77_3_dien_thoai.png');
  await close();
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });

  console.log('— 4. HĐ: Đơn giá chốt, Giá mua chốt; ô chỉ đọc Đơn giá chào, Giá mua bảng giá, Nguồn');
  const it = (name, model, qty, price) => ({ name, model, unit: 'Cái', qty, price, cost: '', disc_pct: 0 });
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: 'HĐ-MK-01', sign_date: '2026-11-20', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [it('Đầu phun sprinkler', 'TY7126', 500, 600000), it('Lăng phun DN100', 'FFM-1', 1, 12000000)] })).data.doc;
  await E(`HatoStore.syncNow()`); await go('#/doc/' + hd.id, 3200); await SUA();
  await E(`document.querySelector('table.le tbody tr td button.le-no').click()`); await sleep(500);
  T('HĐ: bảng nhỏ "Dòng 1 / 2", có ô Đơn giá chốt, Giá mua (chốt), Xuất xứ', (await pos()) === 'Dòng 1 / 2' && await E(`['price','cost','origin','vat_line'].every(k=>${md}.querySelector('#leln_'+k))`), await pos());
  T('HĐ: ô chỉ đọc có Thành tiền, Nguồn', await E(`/Thành tiền/.test(${md}.querySelector('.tkln-grid').textContent) && /Nguồn/.test(${md}.querySelector('.tkln-grid').textContent)`));
  T('HĐ: ô Giá mua để trống hiện "chưa chốt"', await E(`${md}.querySelector('#leln_cost').placeholder==='chưa chốt'`));
  await setF('cost', '450000', true); await sleep(300);
  T('gõ Giá mua chốt 450000 → bảng chính hiện 450.000', (await rows())[0].cost === '450.000', (await rows())[0]);
  await NOTOAST(); await pg.shot(SHOT + '/s77_2_hd_chi_tiet.png');
  await close();

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

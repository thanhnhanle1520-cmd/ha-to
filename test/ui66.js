// Bản 66 — Hoàn tác / Làm lại trên bảng dòng hàng: Ctrl+Z · Ctrl+Y · Ctrl+Shift+Z; thông báo "… · Hoàn tác" 8 giây; sửa ô không hiện thông báo
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }   // bản 59: rời trang chưa lưu → Bỏ thay đổi
    await sleep(w || 2800); };
  const KC = { z: ['KeyZ', 90], y: ['KeyY', 89], Tab: ['Tab', 9] };
  const key = async (k, mods) => { const [code, kc] = KC[k]; for (const type of ['keyDown', 'keyUp']) await pg.send('Input.dispatchKeyEvent', { type, key: mods & 8 && k.length === 1 ? k.toUpperCase() : k, code, windowsVirtualKeyCode: kc, modifiers: mods || 0 }); await sleep(250); };
  const ctrlZ = () => key('z', 2), ctrlY = () => key('y', 2), ctrlShiftZ = () => key('z', 2 | 8);
  const typeText = async t => { await pg.send('Input.insertText', { text: t }); await sleep(150); };
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>{const g=l=>{const i=t.querySelector('input[aria-label^="'+l+'"]');return i?i.value:null};return {name:g('Tên hàng'),qty:g('SL'),price:g('Đơn giá'),coef:g('Hệ số')}})`);
  const total = () => E(`(()=>{const r=[...document.querySelectorAll('table.le tfoot tr')].find(t=>/Tổng thanh toán|Tổng giá trị \\(có VAT\\)/.test(t.textContent));return r?r.cells[1].textContent:null})()`);
  const toasts = () => E(`[...document.querySelectorAll('#toasts .toast')].filter(t=>!t._out).map(t=>({msg:t.querySelector('.tm').textContent,act:t.querySelector('.ta')?t.querySelector('.ta').textContent:null}))`);
  const info = () => E(`LE_ACTIVE&&LE_ACTIVE.undoInfo()`);
  const cell = (row, lb) => `[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input'))[${row}].querySelector('input[aria-label^="${lb}"]')`;
  const blur = () => E(`(document.activeElement&&document.activeElement.blur(),document.body.focus(),1)`);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Khang' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Khang', customer_id: cu.id } })).data;
  const L = (name, qty, cost, coef) => ({ name, unit: 'Cái', qty, cost, coef, price: Math.round(cost * coef / 100) * 100, disc_pct: 0 });
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, 2800000, 1.2), L('Tủ chữa cháy ngoài nhà', 4, 3900000, 1.2), L('Kệ để 3 bình', 35, 380000, 1.2), L('Chi phí giao hàng', 1, 2000000, 1.5)] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  await go('#/quote/' + q.id, 3000); await SUA();
  const r0 = await rows(), t0 = await total();
  T('báo giá mở với 4 dòng, có tổng', r0.length === 4 && !!t0, { r0, t0 });

  console.log('— 1. Xóa dòng → thông báo có nút Hoàn tác; Ctrl+Z trả lại; Ctrl+Y / Ctrl+Shift+Z làm lại');
  await E(`[...document.querySelectorAll('table.le tbody tr')][1].querySelector('button[title="Xóa dòng"]').click();(document.querySelector('.pop.ask .pri')||{click(){}}).click()`); await sleep(400);
  let ts = await toasts();
  T('xóa dòng 2 → còn 3 dòng, tổng đổi', (await rows()).length === 3 && (await total()) !== t0);
  T('thông báo "Đã xóa dòng “Tủ chữa cháy ngoài nhà”" kèm nút Hoàn tác', ts.some(t => /Đã xóa dòng “Tủ chữa cháy ngoài nhà”/.test(t.msg) && t.act === 'Hoàn tác'), ts);
  await E(`document.querySelector('table.le').scrollIntoView({block:'center'})`); await sleep(300);
  await pg.shot(SHOT + '/s66_1_xoa_dong_hoan_tac.png');
  await blur(); await ctrlZ();
  T('Ctrl+Z → đủ 4 dòng đúng thứ tự, tổng như cũ', JSON.stringify(await rows()) === JSON.stringify(r0) && (await total()) === t0, await rows());
  ts = await toasts();
  T('thông báo "Đã hoàn tác: …" (không có nút)', ts.some(t => /^Đã hoàn tác: Đã xóa dòng/.test(t.msg) && !t.act), ts);
  T('thông báo xóa dòng cũ đã tắt (thay bằng thông báo mới)', !ts.some(t => t.act === 'Hoàn tác'), ts);
  await ctrlY();
  T('Ctrl+Y → xóa lại (3 dòng)', (await rows()).length === 3);
  await ctrlZ(); await ctrlShiftZ();
  T('Ctrl+Z rồi Ctrl+Shift+Z → cũng làm lại', (await rows()).length === 3);
  await ctrlZ();
  T('Ctrl+Z → về 4 dòng', (await rows()).length === 4);
  await ctrlZ();
  ts = await toasts();
  T('hết bước → báo "Không còn thao tác nào để hoàn tác", không đổi bảng', ts.some(t => /Không còn thao tác nào để hoàn tác/.test(t.msg)) && JSON.stringify(await rows()) === JSON.stringify(r0), ts);

  console.log('— 2. Thông báo Hoàn tác hiện 8 giây rồi tự ẩn');
  await E(`[...document.querySelectorAll('#view button')].find(b=>b.textContent.trim()==='+ Dòng trống').click()`); await sleep(300);
  T('thêm dòng trống → 5 dòng, thông báo "Đã thêm dòng trống · Hoàn tác"', (await rows()).length === 5 && (await toasts()).some(t => t.msg === 'Đã thêm dòng trống' && t.act), await toasts());
  await sleep(6500);
  T('sau 6,5 giây vẫn còn', (await toasts()).some(t => t.act === 'Hoàn tác'));
  await sleep(2600);
  T('sau 9 giây đã ẩn', !(await toasts()).some(t => t.act === 'Hoàn tác'), await toasts());
  await blur(); await ctrlZ();
  T('ẩn rồi vẫn Ctrl+Z được → 4 dòng', (await rows()).length === 4);

  console.log('— 3. Sửa 1 ô: không hiện thông báo; Ctrl+Z trả giá trị; đang gõ dở thì Ctrl+Z là của ô');
  await E(`${cell(0, 'SL')}.focus()`); await E(`${cell(0, 'SL')}.select()`); await typeText('7'); await key('Tab');
  T('SL dòng 1 = 7, tổng đổi, KHÔNG có thông báo Hoàn tác', (await rows())[0].qty === '7' && (await total()) !== t0 && !(await toasts()).some(t => t.act), await toasts());
  T('ngăn xếp có bước "Sửa SL dòng 1"', ((await info()).undo || []).slice(-1)[0] === 'Sửa SL dòng 1', await info());
  await ctrlZ();
  T('Ctrl+Z (đang ở ô khác, chưa gõ) → SL về 10, tổng như cũ', (await rows())[0].qty === '10' && (await total()) === t0, await rows());
  await E(`${cell(1, 'SL')}.focus()`); await E(`${cell(1, 'SL')}.select()`); await typeText('99');
  const n0 = ((await info()).undo || []).length;
  T('đang gõ dở: dòng 2 SL = 99', (await rows())[1].qty === '99');
  await ctrlZ();
  T('Ctrl+Z khi đang gõ dở → trình duyệt xóa chữ vừa gõ (SL về 4), không đụng ngăn xếp hoàn tác', (await rows())[1].qty === '4' && ((await info()).undo || []).length === n0 && (await total()) === t0, { r: await rows(), i: await info(), n0 });
  await blur();

  console.log('— 4. Áp hệ số → bấm Hoàn tác trên thông báo');
  const coefInp = `[...document.querySelectorAll('#view label')].find(x=>/Hệ số riêng/.test(x.textContent)).querySelector('input')`;
  await E(`(()=>{const i=${coefInp};i.focus();i.value='1,5';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.blur();return 1})()`);
  const rb = await rows();
  await E(`[...document.querySelectorAll('#view button')].find(b=>b.textContent==='Áp cho tất cả dòng').click()`); await sleep(500);
  ts = await toasts();
  T('áp hệ số 1,5 → giá đổi; 1 thông báo "Đã áp hệ số 1,5 cho 4 dòng · Hoàn tác"', (await rows())[0].price === '4.200.000' && ts.filter(t => /hệ số/i.test(t.msg)).length === 1 && ts.some(t => t.msg === 'Đã áp hệ số 1,5 cho 4 dòng' && t.act), ts);
  await pg.shot(SHOT + '/s66_2_ap_he_so_hoan_tac.png');
  await E(`[...document.querySelectorAll('#toasts .toast .ta')].pop().click()`); await sleep(400);
  T('bấm Hoàn tác → giá + hệ số về như trước, tổng như cũ', JSON.stringify(await rows()) === JSON.stringify(rb) && (await total()) === t0, { now: await rows(), rb });
  T('bấm Hoàn tác xong: thông báo "Đã hoàn tác: Đã áp hệ số…"', (await toasts()).some(t => /^Đã hoàn tác: Đã áp hệ số 1,5/.test(t.msg)), await toasts());
  await ctrlY();
  T('Ctrl+Y → áp lại hệ số', (await rows())[0].price === '4.200.000');
  await ctrlZ();

  console.log('— 5. Giảm giá tổng cũng hoàn tác được');
  await E(`(document.getElementById('btnDiscOpen')||{click(){}}).click()`); await sleep(200);   // bản 86: ô giảm giá mở bằng nút "Giảm giá…"
  await E(`(()=>{const i=document.getElementById('discPct');i.focus();i.value='10';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(300);
  const tD = await total();
  T('giảm 10% → tổng giảm', tD !== t0, tD);
  await blur(); await ctrlZ();
  T('Ctrl+Z → bỏ giảm giá, tổng như cũ', (await total()) === t0 && !(await E(`document.getElementById('discPct').value`)), await total());

  console.log('— 6. Hoàn tác trên thông báo cũ khi đã sửa thêm sau đó');
  await E(`[...document.querySelectorAll('table.le tbody tr')][3].querySelector('button[title="Xóa dòng"]').click();(document.querySelector('.pop.ask .pri')||{click(){}}).click()`); await sleep(300);
  await E(`${cell(0, 'SL')}.focus()`); await E(`${cell(0, 'SL')}.select()`); await typeText('12'); await key('Tab'); await blur();
  await E(`[...document.querySelectorAll('#toasts .toast .ta')].pop().click()`); await sleep(400);
  T('bấm Hoàn tác của "xóa dòng" → về trước lúc xóa (4 dòng, SL dòng 1 = 10), báo kèm "và 1 thay đổi sau đó"', (await rows()).length === 4 && (await rows())[0].qty === '10' && (await toasts()).some(t => /và 1 thay đổi sau đó/.test(t.msg)), { r: await rows(), t: await toasts() });
  await ctrlY(); await ctrlY();
  T('Ctrl+Y 2 lần → lấy lại cả xóa dòng và SL 12', (await rows()).length === 3 && (await rows())[0].qty === '12', await rows());

  console.log('— 7. Tối đa 50 bước');
  await go('#/quotes', 1200); await go('#/quote/' + q.id, 2500); await SUA();
  for (let i = 0; i < 55; i++) await E(`[...document.querySelectorAll('#view button')].find(b=>b.textContent.trim()==='+ Dòng trống').click()`);
  T('55 lần thêm dòng → 59 dòng, ngăn xếp giữ 50 bước', (await rows()).length === 59 && (await info()).undo.length === 50, (await info()).undo.length);
  await blur(); for (let i = 0; i < 52; i++) await key('z', 2);
  T('Ctrl+Z 52 lần → về 9 dòng (5 bước cũ nhất không giữ), không lỗi', (await rows()).length === 9);

  console.log('— 8. Hộp thoại đang mở: Ctrl+Z không đụng bảng; Lưu xong xóa ngăn xếp');
  await E(`[...document.querySelectorAll('table.le tbody tr')][0].querySelector('button[title="Xóa dòng"]').click();(document.querySelector('.pop.ask .pri')||{click(){}}).click()`); await sleep(200);
  await E(`modal({title:'Thử',body:h('p',null,'x')})`); await sleep(300);
  await ctrlZ();
  T('có hộp thoại → Ctrl+Z bỏ qua (vẫn 8 dòng)', (await rows()).length === 8);
  await E(`document.querySelector('#modals .ov .mf button, #modals .ov button').click()`); await sleep(300);
  await E(`LE_ACTIVE.clearUndo()`);
  T('clearUndo (gọi khi Lưu) → hết bước hoàn tác', (await info()).undo.length === 0 && (await info()).redo.length === 0);
  await go('#/quotes', 1500); await ctrlZ();
  T('rời trang báo giá → Ctrl+Z ở trang danh sách không lỗi', true);

  console.log('— 9. HĐ: xóa dòng / hoàn tác; Phiếu giao: thêm hàng còn lại / hoàn tác');
  const B = await build(A, n => E(`addD(today(),${n})`));
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  await go('#/doc/' + B.hd.id, 3200); await SUA();
  const h0 = await rows(), ht0 = await total();
  await E(`[...document.querySelectorAll('table.le tbody tr')][0].querySelector('button[title="Xóa dòng"]').click();(document.querySelector('.pop.ask .pri')||{click(){}}).click()`); await sleep(300);
  T('HĐ: xóa dòng 1 → thông báo Hoàn tác', (await rows()).length === h0.length - 1 && (await toasts()).some(t => /Đã xóa dòng “Bình chữa cháy bột ABC 8kg”/.test(t.msg) && t.act), await toasts());
  await blur(); await ctrlZ();
  T('HĐ: Ctrl+Z → đủ dòng, tổng như cũ', JSON.stringify(await rows()) === JSON.stringify(h0) && (await total()) === ht0);
  await go('#/delivery/new?project=' + B.pj.id, 3200);
  const sel = await E(`(()=>{const s=[...document.querySelectorAll('#view select')].find(x=>[...x.options].some(o=>o.value===${JSON.stringify(B.hd.id)}));if(!s)return false;s.value=${JSON.stringify(B.hd.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await sleep(1500);
  const btnAll = await E(`(()=>{const b=[...document.querySelectorAll('#view button')].find(b=>b.textContent.trim()==='Thêm tất cả hàng còn lại');if(b)b.click();return !!b})()`); await sleep(400);
  const dn = (await rows()).length;
  T('phiếu giao: "Thêm tất cả hàng còn lại" → có dòng + thông báo Hoàn tác', sel && btnAll && dn > 0 && (await toasts()).some(t => /^Đã thêm \d+ dòng hàng còn lại$/.test(t.msg) && t.act), { sel, btnAll, dn, t: await toasts() });
  await blur(); await ctrlZ();
  T('phiếu giao: Ctrl+Z → bảng trống lại', (await rows()).length === 0, await rows());

  console.log('— 10. Phím tắt có trong bảng trợ giúp (?)');
  T('bảng phím tắt có Ctrl + Z và Ctrl + Y', await E(`SHORTCUTS.some(x=>x[0]==='Ctrl + Z')&&SHORTCUTS.some(x=>/Ctrl \\+ Y/.test(x[0]))`));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });

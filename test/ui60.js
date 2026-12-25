// Bản 60 (bản 86: dòng 2 có Model để hiện cột Model; sửa ở bản 83: Tên / Quy cách / Ghi chú là ô nhiều dòng tự cao, không mở khung nổi; Model vẫn mở khung) — bảng dòng hàng: ô chữ (Tên hàng, Quy cách…) bấm vào mở khung rộng hiện đủ chữ; Tab sang ô nhập kế tiếp, hết dòng xuống dòng sau
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2600); };
  const key = async (k, shift) => { const code = { Tab: 'Tab', Enter: 'Enter', Escape: 'Escape' }[k]; const kc = { Tab: 9, Enter: 13, Escape: 27 }[k];
    await pg.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: kc, modifiers: shift ? 8 : 0 }); await pg.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: kc, modifiers: shift ? 8 : 0 }); await sleep(150); };
  const typeText = async t => { await pg.send('Input.insertText', { text: t }); await sleep(150); };
  const act = () => E(`(()=>{const a=document.activeElement;const g=document.getElementById('growBox');return {tag:a.tagName,id:a.id,label:a.getAttribute('aria-label')||'',grow:!!g,gv:g?g.value:null,gh:g?g.offsetHeight:0,gw:g?g.offsetWidth:0}})()`);
  const cell = (row, lb) => `document.querySelectorAll('table.le tbody tr')[${row}].querySelector('input[aria-label^="${lb}"],textarea[aria-label^="${lb}"]')`;
  const LONG = 'Bảng nội quy PCCC, Kích thước 600x400mm, in UV trên Alu dày 3mm, có lỗ bắt vít 4 góc';
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Kỹ thuật Nam Việt' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Xưởng Nam Việt', customer_id: cu.id } })).data;
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: [{ name: LONG, spec: 'Kích thước 600x400mm', unit: 'Cái', qty: 41, cost: 220000, price: 265000 }, { name: 'Bảng tiêu lệnh PCCC', spec: 'Kích thước 400x850mm', model: 'TL-01', unit: 'Cái', qty: 41, cost: 60000, price: 65000 }] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  await go('#/quote/' + q.id, 3000);
  await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(400);      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa

  console.log('— 1. Ô Tên hàng (bản 83): ô nhiều dòng hiện đủ chữ, tự cao — không mở khung nổi');
  await E(`${cell(0, 'Tên hàng')}.scrollIntoView({block:'center'})`); await sleep(200);
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250);
  let a = await act();
  const nh = await E(`Math.round(${cell(0, 'Tên hàng')}.getBoundingClientRect().height)`);
  T('ô Tên hàng là ô nhiều dòng, đúng chữ đầy đủ, không mở khung nổi', a.tag === 'TEXTAREA' && !a.grow && (await E(`${cell(0, 'Tên hàng')}.value`)) === LONG, a);
  T('chữ dài tự xuống dòng (ô cao hơn 1 dòng)', nh > 34, nh);
  await pg.shot(SHOT + '/ui60_o_rong.png');
  await E(`(()=>{const g=document.activeElement;g.setSelectionRange(g.value.length,g.value.length);return 1})()`);
  await typeText(' – màu đỏ');
  T('gõ trong ô → dữ liệu dòng cập nhật', await E(`${cell(0, 'Tên hàng')}.value`) === LONG + ' – màu đỏ');
  await E(`(()=>{const g=document.activeElement;g.value=g.value+'\\ndòng 2';g.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  T('xuống dòng giữ nguyên trong tên (bản 83)', await E(`${cell(0, 'Tên hàng')}.value`) === LONG + ' – màu đỏ\ndòng 2');

  console.log('— 2. Tab / Shift+Tab đi qua các ô nhập, bỏ qua nút');
  await key('Tab'); a = await act();
  T('Tab ở Tên hàng → sang Quy cách', a.tag === 'TEXTAREA' && /^Quy cách/.test(a.label), a);
  await key('Tab'); a = await act(); T('Tab → Model (ô ngắn có khung nổi)', /^Model/.test(a.label) && a.grow, a);
  await key('Tab'); a = await act(); T('Tab → Thương hiệu (bản 103: cột riêng)', /^Thương hiệu dòng/.test(a.label), a);
  await key('Tab'); a = await act(); T('Tab → Xuất xứ', /^Xuất xứ dòng/.test(a.label), a);
  await key('Tab'); a = await act(); T('Tab → ĐVT (không mở khung)', /^ĐVT/.test(a.label) && !a.grow, a);
  await key('Tab'); a = await act(); T('Tab → SL', /^SL/.test(a.label), a);
  await key('Tab', true); a = await act(); T('Shift+Tab → lùi về ĐVT', /^ĐVT/.test(a.label), a);
  await E(`${cell(0, 'Ghi chú')}.focus()`); await sleep(200);
  await key('Tab'); a = await act();
  T('Tab ở ô cuối dòng 1 (Ghi chú) → xuống Tên hàng dòng 2 (bỏ qua nút ✕)', /Tên hàng dòng 2/.test(a.label), a);
  await key('Tab', true); a = await act();
  T('Shift+Tab ở đầu dòng 2 → về Ghi chú dòng 1', /Ghi chú dòng 1/.test(a.label), a);

  console.log('— 3. Enter / Esc / bấm ra ngoài');
  await E(`${cell(0, 'Quy cách')}.focus()`); await sleep(200);
  await key('Enter'); a = await act();
  T('Enter ở Quy cách → Quy cách dòng dưới (bản 83)', a.tag === 'TEXTAREA' && /Quy cách.*dòng 2/.test(a.label), a);
  await E(`${cell(1, 'Model')}.focus()`); await sleep(200);
  await key('Escape'); a = await act();
  T('Esc ở Model → đóng khung (không đóng trang / hộp thoại)', !a.grow && /Model dòng 2/.test(a.label) && /#\/quote\//.test(await E('location.hash')), a);
  await E(`${cell(1, 'Model')}.focus()`); await sleep(200);
  await E(`document.querySelector('#view h3').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));document.activeElement.blur()`); await sleep(200);
  T('bấm ra ngoài → khung thu lại', !(await act()).grow);

  console.log('— 4. Lưu đúng dữ liệu; HĐ cũng có');
  await E(`[...document.querySelectorAll('#bar button.pri')].find(b=>/Lưu$/.test(b.textContent.trim())).click()`); await sleep(2500);
  const g = (await A('get', { table: 'quotes', id: q.id })).data;
  T('đã lưu tên hàng mới (giữ xuống dòng)', g.items[0].name === LONG + ' – màu đỏ\ndòng 2', g.items[0].name);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 8, sign_date: '2026-11-20', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: LONG, unit: 'Cái', qty: 2, price: 1000 }] })).data.doc;
  await E(`HatoStore.syncNow()`); await go('#/doc/' + hd.id + '/lines', 3000);     // bản 87: bảng dòng hàng ở tab Dòng hàng
  await E(`document.getElementById('btnEdit').click();1`); await sleep(500);      // bản 183: khi xem là chữ, bấm Sửa mới có ô nhập
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250); a = await act();
  T('HĐ: ô Tên hàng nhiều dòng, đủ chữ', a.tag === 'TEXTAREA' && (await E(`document.activeElement.value`)) === LONG, a);
  await key('Tab'); a = await act(); T('HĐ (đang sửa): Tab → Quy cách', /^Quy cách/.test(a.label), a);
  await E(`document.activeElement.blur()`); await sleep(100);

  console.log('— 5. Điện thoại: không mở khung nổi (ô tự cuộn như cũ)');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await pg.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await go('#/quote/' + q.id, 3000);
  await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(400);      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250);
  T('điện thoại: không mở khung nổi', !(await act()).grow);
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

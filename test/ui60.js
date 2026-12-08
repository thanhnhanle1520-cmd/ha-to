// Bản 60 — bảng dòng hàng: ô chữ (Tên hàng, Quy cách…) bấm vào mở khung rộng hiện đủ chữ; Tab sang ô nhập kế tiếp, hết dòng xuống dòng sau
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
  const cell = (row, lb) => `document.querySelectorAll('table.le tbody tr')[${row}].querySelector('input[aria-label^="${lb}"]')`;
  const LONG = 'Bảng nội quy PCCC, Kích thước 600x400mm, in UV trên Alu dày 3mm, có lỗ bắt vít 4 góc';
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Kỹ thuật Nam Việt' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Xưởng Nam Việt', customer_id: cu.id } })).data;
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: [{ name: LONG, spec: 'Kích thước 600x400mm', unit: 'Cái', qty: 41, cost: 220000, price: 265000 }, { name: 'Bảng tiêu lệnh PCCC', spec: 'Kích thước 400x850mm', unit: 'Cái', qty: 41, cost: 60000, price: 65000 }] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  await go('#/quote/' + q.id, 3000);

  console.log('— 1. Bấm vào ô chữ → khung rộng hiện đủ chữ');
  await E(`${cell(0, 'Tên hàng')}.scrollIntoView({block:'center'})`); await sleep(200);
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250);
  let a = await act();
  const w0 = await E(`${cell(0, 'Tên hàng')}.offsetWidth`);
  T('mở khung nổi, đúng chữ đầy đủ', a.grow && a.tag === 'TEXTAREA' && a.gv === LONG, a);
  T('khung rộng hơn ô (≥ 340px) và xuống dòng (cao hơn 1 dòng)', a.gw >= 340 && a.gw > w0 && a.gh > 40, { a, w0 });
  await pg.shot(SHOT + '/ui60_o_rong.png');
  await E(`(()=>{const g=document.getElementById('growBox');g.setSelectionRange(g.value.length,g.value.length);return 1})()`);
  await typeText(' – màu đỏ');
  T('gõ trong khung → ô gốc + dữ liệu dòng cập nhật ngay', await E(`${cell(0, 'Tên hàng')}.value`) === LONG + ' – màu đỏ');
  await E(`(()=>{const g=document.getElementById('growBox');g.value=g.value+'\\ndòng 2';g.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  T('dán nhiều dòng → nối bằng dấu cách (dữ liệu 1 dòng)', await E(`${cell(0, 'Tên hàng')}.value`) === LONG + ' – màu đỏ dòng 2');

  console.log('— 2. Tab / Shift+Tab đi qua các ô nhập, bỏ qua nút');
  await key('Tab'); a = await act();
  T('Tab ở Tên hàng → sang Quy cách (khung nổi mở cho Quy cách)', a.grow && /^Quy cách/.test(a.label) && a.gv === 'Kích thước 600x400mm', a);
  await key('Tab'); a = await act(); T('Tab → Model', /^Model/.test(a.label), a);
  await key('Tab'); await key('Tab'); a = await act(); T('Tab → Hãng → ĐVT (ô ngắn: không mở khung)', /^ĐVT/.test(a.label) && !a.grow, a);
  await key('Tab'); a = await act(); T('Tab → SL', /^SL/.test(a.label), a);
  await key('Tab', true); a = await act(); T('Shift+Tab → lùi về ĐVT', /^ĐVT/.test(a.label), a);
  await E(`${cell(0, 'Ghi chú')}.focus()`); await sleep(200);
  await key('Tab'); a = await act();
  T('Tab ở ô cuối dòng 1 (Ghi chú) → xuống Tên hàng dòng 2 (bỏ qua nút ✕)', /Tên hàng dòng 2/.test(a.label), a);
  await key('Tab', true); a = await act();
  T('Shift+Tab ở đầu dòng 2 → về Ghi chú dòng 1', /Ghi chú dòng 1/.test(a.label), a);

  console.log('— 3. Enter / Esc / bấm ra ngoài → thu lại');
  await E(`${cell(1, 'Quy cách')}.focus()`); await sleep(200);
  await key('Enter'); a = await act();
  T('Enter → đóng khung, con trỏ ở lại ô Quy cách', !a.grow && a.tag === 'INPUT' && /Quy cách/.test(a.label), a);
  await E(`${cell(1, 'Tên hàng')}.focus()`); await sleep(200);
  await key('Escape'); a = await act();
  T('Esc → đóng khung (không đóng trang / hộp thoại)', !a.grow && /Tên hàng dòng 2/.test(a.label) && /#\/quote\//.test(await E('location.hash')), a);
  await E(`${cell(1, 'Model')}.focus()`); await sleep(200);
  await E(`document.querySelector('#view h3').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));document.activeElement.blur()`); await sleep(200);
  T('bấm ra ngoài → khung thu lại', !(await act()).grow);

  console.log('— 4. Lưu đúng dữ liệu; HĐ cũng có');
  await E(`[...document.querySelectorAll('#bar button.pri')].find(b=>/Lưu$/.test(b.textContent.trim())).click()`); await sleep(2500);
  const g = (await A('get', { table: 'quotes', id: q.id })).data;
  T('đã lưu tên hàng mới', g.items[0].name === LONG + ' – màu đỏ dòng 2', g.items[0].name);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 8, sign_date: '2026-11-20', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: LONG, unit: 'Cái', qty: 2, price: 1000 }] })).data.doc;
  await E(`HatoStore.syncNow()`); await go('#/doc/' + hd.id, 3000);
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250); a = await act();
  T('HĐ: ô Tên hàng mở khung đầy đủ', a.grow && a.gv === LONG, a);
  await key('Tab'); a = await act(); T('HĐ: Tab → Quy cách', /^Quy cách/.test(a.label), a);
  await E(`document.activeElement.blur()`); await sleep(100);

  console.log('— 5. Điện thoại: không mở khung nổi (ô tự cuộn như cũ)');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await pg.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await go('#/quote/' + q.id, 3000);
  await E(`${cell(0, 'Tên hàng')}.focus()`); await sleep(250);
  T('điện thoại: không mở khung nổi', !(await act()).grow);
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

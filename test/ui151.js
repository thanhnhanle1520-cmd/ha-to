// Bản 151: chứng từ đã lưu (chế độ xem) → mọi ô mờ; ô nhập đợt giao mới và dòng nhập chi phí gập lại, bấm "+ Thêm đợt giao" / "+ Thêm chi phí" mới mở;
// nút lớp con điều khoản như chữ thường. Bấm Sửa → mở hết như cũ.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); } await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const vis = sel => E(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return !!e&&e.getClientRects().length>0})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 151' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 151', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'PO-151', terms: [{ kind: 'TU', name: 'Tạm ứng', pct: 30, days: 0, base: 'sign', remind: 5 }, { kind: 'TRUOC', name: 'Còn lại trước giao', pct: 70 }] },
    items: [{ name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 3, price: 698200, vat_line: 8 }] })).data.doc;

  console.log('— 1. Giao hàng: đang xem → ô nhập đợt giao mới gập');
  await go('#/doc/' + po.id + '/giao', 3500);
  T('đang xem: body.vl-lk, nút Sửa hiện', await E(`document.body.classList.contains('vl-lk')&&!document.getElementById('btnEdit').hidden`));
  T('ô "Nhập đợt giao mới" gập (không thấy)', await E(`!!document.getElementById('quickDeliv')`) && !(await vis('#quickDeliv')));
  await NOTOAST(); await pg.shot(SHOT + '/s151_1_giao_xem.png');
  await E(`document.getElementById('btnDlAdd').click();1`); await sleep(600);
  T('bấm "+ Thêm đợt giao" → mở ô nhập nhanh tại chỗ (không sang trang khác), con trỏ ở ô SL', await vis('#quickDeliv') && await E(`location.hash`) === '#/doc/' + po.id + '/giao' && await E(`document.activeElement.classList.contains('qd-q')`));
  T('ô nhập đợt giao mở ra vẫn nhập được (không bị khóa)', await E(`!document.querySelector('#quickDeliv .qd-q').readOnly && !document.getElementById('btnQdSave').disabled`));

  console.log('— 2. Chi phí: dòng nhập gập, "+ Thêm chi phí" mở');
  await go('#/doc/' + po.id + '/costs', 3500);
  T('dòng nhập chi phí gập, có nút "+ Thêm chi phí"', !(await vis('#docCosts tr.costadd')) && await vis('#btnCostOpen'));
  await E(`document.getElementById('btnCostOpen').click();1`); await sleep(400);
  T('bấm → hiện dòng nhập, con trỏ ở ô Số tiền', await vis('#docCosts tr.costadd') && await E(`document.activeElement.getAttribute('aria-label')==='Số tiền'`));
  await E(`(()=>{const a=document.querySelector('#docCosts input[aria-label="Số tiền"]');a.value='250000';a.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btnCostAdd').click()})();1`); await sleep(2500);
  T('thêm chi phí 250.000 xong → dòng nhập vẫn mở để nhập tiếp', /250\.000/.test(await E(`document.getElementById('docCosts').textContent`)) && await vis('#docCosts tr.costadd'));
  await NOTOAST(); await pg.shot(SHOT + '/s151_2_chi_phi.png');

  console.log('— 3. Điều khoản: chế độ xem gọn như chữ');
  await go('#/doc/' + po.id + '/money', 3500);
  const bc = await E(`getComputedStyle(document.querySelector('#hubTerms .pt-tg')).borderTopColor`);
  T('nút lớp con (BLTU…) không viền khi đang xem', /rgba\(0, 0, 0, 0\)|transparent/.test(bc), bc);
  T('thông tin chung: ô mờ, chỉ đọc', await E(`(()=>{const i=document.querySelector('#docHead input[aria-label],#docHead input:not([type=hidden])');return !!i&&(i.readOnly||i.disabled)&&!!i.closest('.vl-on')})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s151_3_dieu_khoan_xem.png');

  console.log('— 4. Bấm Sửa → mở hết');
  await E(`document.getElementById('btnEdit').click();1`); await sleep(600);
  T('Sửa: bỏ vl-lk, nút lớp con có viền lại', await E(`!document.body.classList.contains('vl-lk')`) && !/rgba\(0, 0, 0, 0\)/.test(await E(`getComputedStyle(document.querySelector('#hubTerms .pt-tg')).borderTopColor`)));
  await E(`document.querySelector('.dtab[data-k="giao"]').click();1`); await sleep(800);
  T('Sửa: ô nhập đợt giao hiện sẵn', await vis('#quickDeliv'));
  await E(`document.querySelector('.dtab[data-k="costs"]').click();1`); await sleep(800);
  T('Sửa: dòng nhập chi phí hiện sẵn, nút "+ Thêm chi phí" ẩn', await vis('#docCosts tr.costadd') && !(await vis('#btnCostOpen')));
  await go('#/tasks', 2500);
  T('rời trang → bỏ vl-lk', await E(`!document.body.classList.contains('vl-lk')`));
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

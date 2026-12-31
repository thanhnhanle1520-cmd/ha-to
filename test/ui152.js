// Bản 152: (1) điều khoản PO ghi "% giá trị PO" (không phải HĐ); (2) phụ lục giảm (giá trị âm) không có đợt thu / nút Thu;
// (3) tab Chi phí đủ rộng, không tràn ngang; (4) Dòng hàng đang xem ẩn cột Quy cách / Model / Thương hiệu / Xuất xứ trống, bấm Sửa hiện lại.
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
  const heads = () => E(`[...document.querySelectorAll('#docLines table.le thead th')].map(x=>x.textContent.trim())`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 152' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 152', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'PO-152', terms: [{ kind: 'TU', name: 'Tạm ứng', pct: 30, days: 0, base: 'sign' }, { name: 'Còn lại', pct: 70, days: 30, base: 'deliv' }] },
    items: [{ name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 3, price: 698200, vat_line: 8 }, { name: 'Bình CO2 5kg', unit: 'Bình', qty: 1, price: 754000, vat_line: 8, brand: 'Sông Hồng' }] })).data.doc;

  console.log('— 1. Nhãn điều khoản theo loại văn bản');
  await go('#/doc/' + po.id + '/money', 3500);
  const tx = await E(`document.getElementById('hubTerms').textContent`);
  T('PO: "% giá trị PO", không còn "% giá trị HĐ"', /% giá trị PO/.test(tx) && !/% giá trị HĐ/.test(tx), tx.slice(0, 300));

  console.log('— 4. Dòng hàng đang xem: ẩn cột trống');
  await go('#/doc/' + po.id + '/lines', 3500);
  let hd0 = await heads();
  T('đang xem: ẩn Quy cách, Model, Xuất xứ (trống); giữ Thương hiệu (có "Sông Hồng")', !hd0.some(x => /Quy cách|^Model|Xuất xứ/.test(x)) && hd0.includes('Thương hiệu'), hd0);
  T('thấy cột Thành tiền không cần cuộn ngang', await E(`(()=>{const th=[...document.querySelectorAll('#docLines table.le thead th')].find(x=>/Thành tiền/.test(x.textContent));const r=th&&th.getBoundingClientRect();return !!r&&r.right<=innerWidth})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s152_1_dong_hang_xem.png');
  await E(`document.getElementById('btnEdit').click();1`); await sleep(700);
  hd0 = await heads();
  T('bấm Sửa: hiện lại cột Quy cách, Model, Xuất xứ để nhập', hd0.some(x => /Quy cách/.test(x)) && hd0.includes('Model') && hd0.includes('Xuất xứ'), hd0);

  console.log('— 3. Tab Chi phí đủ rộng');
  await go('#/doc/' + po.id + '/costs', 3500);
  await E(`(document.getElementById('btnCostOpen')||{click(){}}).click();1`); await sleep(300);
  T('bảng chi phí không tràn ngang (thấy cột Quyết toán)', await E(`(()=>{const w=document.querySelector('#docCosts .tw');return w.scrollWidth<=w.clientWidth+1})()`), await E(`(()=>{const w=document.querySelector('#docCosts .tw');return [w.scrollWidth,w.clientWidth]})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s152_2_chi_phi_rong.png');

  console.log('— 2. Phụ lục giảm giá trị');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ-152', terms: [{ name: 'Đợt 1', pct: 100, days: 30, base: 'deliv' }] }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 3000000, vat_line: 8 }] })).data.doc;
  const hit = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, status: 'DA_KY', sign_date: '2026-12-15', doc_no: 'PL-152' }, items: [{ ref_item_id: hit.id, name: 'Tủ', unit: 'Cái', qty: 8, price: 3000000, vat_line: 8 }] }));
  T('lưu phụ lục giảm', pl && pl.ok, pl);
  const plId = pl.data.doc.id;
  await go('#/doc/' + plId + '/money', 3500);
  const nb = await E(`(document.getElementById('payNeg')||{}).textContent||''`);
  T('phụ lục giảm: báo "giảm giá trị (−6.480.000 đ)", không đợt thu, không nút Thu', /giảm giá trị \(-6\.480\.000 đ\)/.test(nb) && await E(`!document.getElementById('hubTerms') && ![...document.querySelectorAll('#view button')].some(b=>/^\\+?\\s*Thu$/.test(b.textContent.trim()))`), nb);
  T('có liên kết sang điều khoản HĐ gốc', await E(`document.querySelector('#payNeg a').getAttribute('href')`) === '#/project/' + pj.id + '/money/' + hd.id);
  await NOTOAST(); await pg.shot(SHOT + '/s152_3_phu_luc_giam.png');
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

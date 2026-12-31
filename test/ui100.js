// Bản 100: giao "Đã giao" mà đơn mua chưa ghi hàng về → hỏi 1 lần ghi hàng về (giao thẳng); đơn mua: Còn chờ về ở trên, đợt đã về khóa có Sửa / Xóa.
// Không đổi cấu trúc dữ liệu (RECEIPTS có sẵn).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 3000); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const btn = (txt) => `[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()===${JSON.stringify(txt)})`;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Giao thẳng 100' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Bệnh viện thử 100', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: 'HĐ 100' }, items: [{ name: 'Bình bột 8kg', unit: 'Bình', qty: 320, price: 300000, vat_line: 10 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const ncc = (await A('supplierSave', { rec: { name: 'NCC Giao thẳng 100' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: addD(-8), vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: 'Bình', qty: 320, price: 200000 }] })).data.purchase;

  console.log('— 1. Nhập nhanh đợt giao "Đã giao" → hỏi ghi hàng về');
  await go('#/doc/' + hd.id + '/giao', 3500);
  await E(`(()=>{const s=document.querySelector('#quickDeliv .qd-f select');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await E(`document.getElementById('btnQdAll').click();document.getElementById('btnQdSave').click()`); await sleep(2500);
  if (await E(`!!${btn('Vẫn lưu')}`)) { await E(`${btn('Vẫn lưu')}.click()`); await sleep(2500); }
  const ask = await E(`(()=>{const b=document.getElementById('recvAsk');return b?b.textContent:''})()`);
  T('hiện hộp "Ghi nhận hàng về (giao thẳng)?" với ' + pu.code + ', ghi về thêm 320', /đã giao nhưng đơn mua chưa ghi hàng về đủ/.test(ask) && ask.includes(pu.code) && /320 Bình/.test(ask), ask);
  await NOTOAST(); await pg.shot(SHOT + '/s100_1_hoi_giao_thang.png');
  await E(`document.getElementById('btnRecvYes').click()`); await sleep(3000);
  const pg1 = (await A('purchaseGet', { id: pu.id })).data;
  T('đã ghi 1 đợt hàng về 320, ghi chú "Giao thẳng theo GH…"', pg1.receipts.length === 1 && Number(pg1.receipts[0].items[0].qty) === 320 && /Giao thẳng theo GH/.test(pg1.receipts[0].note), pg1.receipts);
  T('hộp đóng, có thông báo', !(await E(`!!document.getElementById('recvAsk')`)) && /Đã ghi 1 đợt hàng về/.test(await E(`document.getElementById('toasts').textContent`)));

  console.log('— 2. Đơn mua: Còn chờ về / Đã về khóa, Sửa / Xóa');
  await go('#/purchase/' + pu.id, 3500);
  T('về đủ → "✓ Đã về đủ", không còn bảng Còn chờ về, không có nút "+ Đợt hàng về"', /✓ Đã về đủ/.test(await E(`document.getElementById('puRecv').textContent`)) && !(await E(`!!document.getElementById('puWait')`)) && !(await E(`!!document.getElementById('btnRecvNew')`)));
  T('dòng đơn mua về đủ tô xám, cột Đã về "✓ 320"', await E(`(()=>{const r=document.querySelector('tr.pu-done');return !!r&&/✓ 320/.test(r.textContent)})()`));
  T('đợt đã về hiện khóa (icon), có nút Sửa, Xóa', await E(`(()=>{const b=document.querySelector('#puRecv .rc-blk');return !!b&&!!b.querySelector("svg")&&[...b.querySelectorAll('button')].map(x=>x.textContent).join('|')==='Sửa|Xóa'})()`));
  await NOTOAST(); await E(`document.getElementById('puRecv').scrollIntoView()`); await pg.shot(SHOT + '/s100_2_don_mua.png');
  await E(`[...document.querySelectorAll('#puRecv .rc-blk button')].find(b=>b.textContent==='Xóa').click()`); await sleep(500);
  await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>/^Xóa NH/.test(b.textContent)).click()`); await sleep(3000);
  T('Xóa (hàng lỗi) → đợt bị xóa, 320 quay lại "Còn chờ về", số đặt giữ 320', /Còn chờ về/.test(await E(`document.getElementById('puRecv').textContent`)) && await E(`(()=>{const r=document.querySelector('#puWait tbody tr');return !!r&&r.cells[3].textContent==='320'&&r.cells[5].textContent==='320'})()`));

  console.log('— 3. Phiếu giao đã giao: nguồn hàng báo + nút ghi hàng về');
  const dl = (await A('list', { table: 'deliveries', project_id: pj.id })).data[0];
  await go('#/delivery/' + dl.id, 4000);
  T('nguồn hàng: "Đã giao, đơn mua chưa ghi hàng về (0/320)" + nút "Ghi hàng về (giao thẳng)"', /Đã giao, đơn mua chưa ghi hàng về \(0\/320\)/.test(await E(`document.getElementById('dlSupply').textContent`)) && await E(`!!document.getElementById('btnRecvDirect')`));
  await E(`document.getElementById('btnRecvDirect').click()`); await sleep(1500);
  T('bấm nút → cùng hộp hỏi', await E(`!!document.getElementById('recvAsk')`));
  await E(`${btn('Không, để sau')}.click()`); await sleep(500);
  T('Không, để sau → không ghi gì', (await A('purchaseGet', { id: pu.id })).data.receipts.length === 0);
  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

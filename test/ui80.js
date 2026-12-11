// Bản 80: VAT từng dòng trong hộp "Tạo đơn mua từ PO" (cùng NCC có hạng mục 8% và 10%)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 1000, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Kiểm thử Bản 80' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án VAT dòng 80', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E('reloadLookups()'); await sleep(300);
  // VAT văn bản 8%: dòng 1 trống (theo văn bản = 8), dòng 2 = 10, dòng 3 = 0, dòng 4 = 5
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [
    { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 118, price: 415000, cost: 315000 },
    { name: 'Kệ đựng bình 400x500', unit: 'Cái', qty: 13, price: 370000, cost: 250000, vat_line: 10 },
    { name: 'Công lắp đặt', unit: 'Gói', qty: 1, price: 1000000, cost: 0, vat_line: 0 },
    { name: 'Hàng VAT 5', unit: 'Cái', qty: 3, price: 100000, cost: 33333, vat_line: 5 }] })).data;
  const cv = await A('convertQuote', { quote_id: (q.quote || q).id, type: 'PO', doc_no: 'PO-KH-80' }); if (!cv.data) console.log('convert', JSON.stringify(cv).slice(0, 300)); const po = cv.data.doc;
  const sA = (await A('supplierSave', { rec: { name: 'NCC Phương Bảo 80' } })).data;

  const bl = (await A('buyableLines', { project_id: pj.id })).data;
  T('buyableLines trả VAT từng dòng theo PO (trống → VAT văn bản 8)', JSON.stringify(bl.map(x => x.vat)) === '[8,10,0,5]', bl.map(x => x.vat));

  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2000);
  await E(`(document.getElementById('btnDocMore').click(),document.getElementById('miQuickBuy').click())`); await sleep(1500);
  const v0 = await E(`[...document.querySelectorAll('#quickBuy tbody select.puvat')].map(s=>s.value)`);
  T('mỗi dòng có ô chọn VAT, mặc định theo dòng PO', JSON.stringify(v0) === '["8","10","0","5"]', v0);
  T('ô chung đổi tên "VAT mặc định" + nút áp', await E(`/VAT mặc định/.test(document.querySelector('#quickBuy').textContent) && !!document.querySelector('#btnQbVatAll')`));
  T('nhà cung cấp vẫn là ô chọn đầu tiên', await E(`/chọn nhà cung cấp/.test(document.querySelector('#quickBuy select').textContent)`));
  // Bỏ tick dòng 3 (công lắp đặt, giá 0) → tổng
  await E(`(()=>{const b=document.querySelector('#quickBuy');b.querySelector('select').value=${JSON.stringify(sA.id)};const tr=[...b.querySelectorAll('tbody tr')];const ck=tr[2].querySelector('input[type=checkbox]');ck.checked=false;ck.dispatchEvent(new Event('change'))})()`); await sleep(200);
  const tx = await E(`document.querySelector('#qbTot').textContent`);
  // 118*315000=37.170.000 (8%) ; 13*250000=3.250.000 (10%) ; 3*33333=99.999 (5%)
  T('tổng chia theo mức VAT 5% / 8% / 10%', /VAT 5% \(trên 99\.999\)/.test(tx) && /VAT 8% \(trên 37\.170\.000\)2\.973\.600/.test(tx) && /VAT 10% \(trên 3\.250\.000\)325\.000/.test(tx), tx);
  const want = await E(`(()=>{const t=linesTotals_([{qty:118,price:315000,vat_line:8},{qty:13,price:250000,vat_line:10},{qty:3,price:33333,vat_line:5}],8,null);return M(t.total)})()`);
  T('Tổng có VAT = linesTotals_ (Code.gs)', await E(`document.querySelector('#qbTotal').textContent`) === want, want);
  T('cột Thành tiền từng dòng', await E(`[...document.querySelectorAll('#quickBuy tbody tr')][1].lastElementChild.textContent`) === '3.250.000');
  // đổi VAT dòng 1 → 10: tổng cập nhật
  await E(`(()=>{const s=document.querySelectorAll('#quickBuy tbody select.puvat')[0];s.value='10';s.dispatchEvent(new Event('change'))})()`); await sleep(150);
  T('đổi VAT dòng → nhóm 8% biến mất, 10% cộng dồn', await E(`(()=>{const t=document.querySelector('#qbTot').textContent;return !/VAT 8%/.test(t) && /VAT 10% \\(trên 40\\.420\\.000\\)/.test(t)})()`));
  await E(`(()=>{const s=document.querySelectorAll('#quickBuy tbody select.puvat')[0];s.value='8';s.dispatchEvent(new Event('change'))})()`); await sleep(150);
  await pg.shot('/tmp/s80_quick.png');
  await E(`[...document.querySelectorAll('.ov button')].find(b=>b.textContent==='Tạo đơn mua').click()`); await sleep(2500);
  const lst = (await A('purchaseList', { project_id: pj.id })).data;
  const pu = (await A('purchaseGet', { id: lst[0].id })).data;
  T('đơn mua lưu VAT từng dòng 8 / 10 / 5', JSON.stringify(pu.items.map(x => +x.vat_line)) === '[8,10,5]', pu.items.map(x => x.vat_line));
  T('VAT mặc định đơn mua = VAT văn bản 8', +pu.purchase.vat_pct === 8, pu.purchase && pu.purchase.vat_pct);

  // Áp VAT mặc định cho dòng đã tick
  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2000);
  await E(`(document.getElementById('btnDocMore').click(),document.getElementById('miQuickBuy').click())`); await sleep(1500);
  T('lần 2: chỉ còn dòng Công lắp đặt (VAT 0)', await E(`document.querySelectorAll('#quickBuy tbody tr').length===1 && document.querySelector('#quickBuy tbody select.puvat').value==='0'`));
  await E(`(()=>{const b=document.querySelector('#quickBuy');const v=[...b.querySelectorAll('select')].find(s=>s.getAttribute('aria-label')==='VAT mặc định');v.value='10';b.querySelector('#btnQbVatAll').click()})()`); await sleep(200);
  T('nút "Áp cho dòng đã tick" đặt 10%', await E(`document.querySelector('#quickBuy tbody select.puvat').value==='10'`));

  const errs = await E('window.__errs || []');
  T('không lỗi console', !errs.length, errs);
  console.log(`\n${ok} đạt, ${bad} lỗi`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

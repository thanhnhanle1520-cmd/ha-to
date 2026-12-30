// Bản 82: giao diện gọn kiểu ECUS — nhãn bên trái, ô thấp, bảng dòng hàng kẻ ô; ô tự tính xám, ô giá mua vàng; HĐ/PO bỏ cột "Giá mua (bảng giá)", "Nguồn"
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN KỸ THUẬT VÀ XÂY DỰNG SEAREFICO' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch Sonasea Premier Nha Trang', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E('reloadLookups()'); await sleep(300);
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [
    { name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 118, price: 415000, cost: 315000 },
    { name: 'Kệ đựng bình 400x500', unit: 'Cái', qty: 13, price: 370000, cost: 250000, vat_line: 10 }] })).data;
  const qq = q.quote || q;
  const po = (await A('convertQuote', { quote_id: qq.id, type: 'PO', doc_no: '196/PO/SNS/SRF-ENC/HT/2026' })).data.doc;
  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2200);
  const LE = `[...document.querySelectorAll('#view table.le')].find(t=>/Đơn giá chốt/.test(t.querySelector('thead').textContent))`;
  const th = await E(`[...${LE}.querySelectorAll('thead th')].map(t=>t.textContent.trim())`);
  T('HĐ/PO: bỏ cột "Giá mua (bảng giá)" và "Nguồn"', !th.includes('Giá mua (bảng giá)') && !th.includes('Nguồn') && th.includes('Giá mua (chốt, sửa được)'), th);
  T('giá bảng giá ghi nhỏ dưới ô Giá mua chốt', await E(`[...${LE}.querySelectorAll('.cl-hint')].map(x=>x.textContent).join('|')`) === 'Bảng giá: 315.000|Bảng giá: 250.000');
  T('vẫn có tổng bên dưới (chưa VAT, thuế 8%/10%, có VAT)', await E(`(()=>{const t=${LE}.querySelector('tfoot').textContent;return /Tổng giá trị \\(chưa VAT\\)/.test(t)&&/Thuế GTGT 8%/.test(t)&&/Thuế GTGT 10%/.test(t)&&/Tổng giá trị \\(có VAT\\)/.test(t)})()`));
  const cl = await E(`(()=>{const t=${LE};const ths=[...t.querySelectorAll('thead th')];const ci=n=>ths.findIndex(x=>x.textContent.trim()===n);const tr=t.querySelector('tbody tr');const td=n=>tr.children[ci(n)];
    const bg=e=>getComputedStyle(e).backgroundColor;return {buyTh:ths[ci('Giá mua (chốt, sửa được)')].classList.contains('le-buy'),buy:bg(td('Giá mua (chốt, sửa được)')),ro:bg(td('Thành tiền')),roPrice:bg(td('Đơn giá chào')),inp:bg(td('Đơn giá chốt')),bord:getComputedStyle(td('SL')).borderLeftWidth,leg:!!document.querySelector('#view .le-leg')}})()`);
  T('ô giá mua và ô tự tính (Thành tiền, Đơn giá chào) nền xám, ô nhập trắng', cl.buyTh && cl.buy === 'rgb(238, 241, 244)' && cl.ro === 'rgb(238, 241, 244)' && cl.roPrice === cl.ro && cl.inp !== cl.ro && cl.inp !== cl.buy, cl);
  T('bảng kẻ ô dọc, không còn dòng chú thích màu (bản 86)', cl.bord === '1px' && !cl.leg, cl);
  // Form: nhãn bên trái, ô thấp
  await E(`(document.getElementById('btnEdit')||{click(){}}).click();1`); await sleep(400);      // bản 183: bấm Sửa mới có ô nhập
  const fm = await E(`(()=>{const lb=[...document.querySelectorAll('#view .fcard .fg label')].find(l=>/^Số PO/.test(l.textContent));const fl=lb.querySelector('.fl'),inp=lb.querySelector('input');const a=fl.getBoundingClientRect(),b=inp.getBoundingClientRect();
    const hd=document.querySelector('#view .fcard>.fhead');return {left:a.right<=b.left+1,mid:Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<8,h:Math.round(b.height),hbg:getComputedStyle(hd).backgroundColor}})()`);
  T('form: nhãn nằm trên ô ở mọi màn hình (bản 206)', !fm.left && !fm.mid, fm);
  T('form: ô nhập cao 32px (bản 190)', fm.h >= 32 && fm.h <= 34, fm);
  T('chữ form 14px (bản 206)', await E(`getComputedStyle(document.querySelector('#view .fcard .fg input')).fontSize`) === '14px');
  T('tiêu đề khối nền trắng, kẻ dưới (bản 206)', fm.hbg === 'rgb(255, 255, 255)', fm);
  await pg.shot('/tmp/s82_po.png');
  // Chi tiết dòng vẫn còn Nguồn / Giá bảng giá
  await E(`${LE}.querySelector('tbody .le-no').click()`); await sleep(600);
  T('hộp Chi tiết dòng vẫn hiện Nguồn và Giá mua (bảng giá)', await E(`(()=>{const t=document.querySelector('.leln').textContent;return /Nguồn/.test(t)&&/Giá mua \\(bảng giá\\)/.test(t)})()`));
  await E(`document.querySelector('.ov .x, .ov button[aria-label="Đóng"]') && document.querySelector('.ov .x, .ov button[aria-label="Đóng"]').click()`); await sleep(300);
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(300);
  // Báo giá: cột giá mua vàng, Thành tiền xám
  await E(`MEMO={};location.hash='#/quote/${qq.id}'`); await sleep(2200);
  const bq = await E(`(()=>{const t=[...document.querySelectorAll('#view table.le')][0];const ths=[...t.querySelectorAll('thead th')];return {buy:ths.filter(x=>x.classList.contains('le-buy')).map(x=>x.textContent),ro:ths.filter(x=>x.classList.contains('le-ro')).map(x=>x.textContent)}})()`);
  T('báo giá: "Giá mua (nội bộ)" vàng, "Thành tiền" xám', JSON.stringify(bq.buy) === '["Giá mua (nội bộ)"]' && bq.ro.includes('Thành tiền'), bq);
  await pg.shot('/tmp/s82_bg.png');
  // Danh sách: dòng thấp (~26px)
  await E(`MEMO={};location.hash='#/customers'`); await sleep(1800);
  const rh = await E(`(()=>{const tr=[...document.querySelectorAll('#view table.t tbody tr')].find(t=>/SEAREFICO/.test(t.textContent));return tr?Math.round(tr.getBoundingClientRect().height):0})()`);
  T('danh sách khách hàng: dòng cao ≤ 28px', rh > 0 && rh <= 28, rh);
  await pg.shot('/tmp/s82_ds.png');
  // Đơn mua: bảng kẻ ô
  await E(`MEMO={};location.hash='#/purchase/new'`); await sleep(1800);
  T('đơn mua: bảng dòng hàng kẻ ô', await E(`!!document.querySelector('#view table.t.tgrid')`));
  // Điện thoại: nhãn vẫn nằm trên ô
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2200);
  await E(`(document.getElementById('btnEdit')||{click(){}}).click();1`); await sleep(400);      // bản 183: bấm Sửa mới có ô nhập
  const ph = await E(`(()=>{const lb=[...document.querySelectorAll('#view .fcard .fg label')].find(l=>/^Số PO/.test(l.textContent));const a=lb.querySelector('.fl').getBoundingClientRect(),b=lb.querySelector('input').getBoundingClientRect();return {above:a.bottom<=b.top+1,h:Math.round(b.height),sw:document.documentElement.scrollWidth}})()`);
  T('điện thoại: nhãn trên ô, ô cao ≥ 40px, không tràn ngang', ph.above && ph.h >= 40 && ph.sw <= 390, ph);
  await pg.shot('/tmp/s82_phone.png');
  const errs = await E('window.__errs || []');
  T('không lỗi console', !errs.length, errs);
  console.log(`\n${ok} đạt, ${bad} lỗi`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

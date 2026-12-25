// Bản 87: trang PO / HĐ chia tab (kiểu tờ khai ECUS): Thông tin chung · Dòng hàng · Điều khoản (HĐ) · Giao hàng & hồ sơ · Chi phí · Tệp.
// Chỉ ẩn / hiện khối có sẵn: dữ liệu đang sửa ở tab khác vẫn giữ, một nút Lưu lưu tất cả. Không đổi cấu trúc dữ liệu.
// Màu tab: ✓ xong, vàng + chấm đỏ cần nhập (chỉ nhắc, không chặn lưu), xám chưa tới lượt (vẫn bấm xem được).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2500); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const tabs = () => E(`[...document.querySelectorAll('#docTabs .dtab')].map(b=>({k:b.dataset.k,t:b.querySelector('.dt-t').textContent,on:b.classList.contains('on'),sel:b.getAttribute('aria-selected'),st:['ok','need','off'].find(c=>b.classList.contains(c))||'',n:b.querySelector('.dt-n').textContent,tip:b.title||''}))`);
  const vis = id => E(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return !!e&&e.offsetParent!==null})()`);
  const K = (t, k) => t.find(x => x.k === k) || {};
  const click = k => E(`document.querySelector('#docTabs .dtab[data-k="${k}"]').click()`);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thử Tab 87' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng thử tab 87', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(500);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-02', doc_no: 'ABC/PO-118', vat_pct: 10, attached: [{ name: 'CO', qty: 1 }, { name: 'CQ', qty: 1 }] },
    items: [{ name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 10, price: 400000, vat_line: 10 }, { name: 'Tủ chữa cháy 600x900', spec: 'Sơn tĩnh điện đỏ', unit: 'Cái', qty: 2, price: 1500000, vat_line: 8 }] })).data.doc;

  console.log('— 1. PO đã lưu: thanh tab, mặc định Thông tin chung');
  await go('#/doc/' + po.id); await SUA();
  let t = await tabs();
  T('PO có 8 tab đúng thứ tự (bản 96: Thu tiền → Điều khoản thanh toán ở vị trí 3, Tệp → Hồ sơ tệp)', t.map(x => x.k).join() === 'info,lines,money,buy,giao,costs,report,files' && t.map(x => x.t).join('|') === 'Thông tin chung|Dòng hàng|Hồ sơ thanh toán|Mua hàng|Hồ sơ giao hàng|Chi phí|Báo cáo|Hồ sơ tệp', t);
  T('thanh tab nằm ngay dưới thanh quy trình nhỏ', await E(`document.getElementById('salesMini').nextElementSibling===document.getElementById('docTabs')`), await E(`[...document.getElementById('view').children].map(x=>x.tagName+'#'+x.id+'.'+x.className).join(' ')`));
  T('mở trang thì tab Thông tin chung đang chọn (aria-selected)', t[0].on && t[0].sel === 'true' && t.filter(x => x.on).length === 1, t);
  T('chỉ thấy khối Thông tin, các khối khác ẩn', await vis('docHead') && !(await vis('docLines')) && !(await vis('docReport')) && !(await vis('docFiles')));
  T('Thông tin đủ → ✓; Dòng hàng ✓ kèm số dòng "2"', t[0].st === 'ok' && t[1].st === 'ok' && t[1].n === '2', t);
  T('Giao hàng & hồ sơ hiện số hồ sơ kèm theo "2 hồ sơ"', K(t,'giao').n === '2 hồ sơ' && K(t,'giao').st === '', K(t,'giao'));
  T('bản 101: thanh trên còn Lưu + nút ⋯ có Tạo phiếu giao', await E(`!!document.querySelector('#acts button.pri')&&(()=>{const m=document.getElementById('btnDocMore');if(!m)return false;m.click();const r=!!document.getElementById('miDeliver');m.click();return r})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s87_1_thong_tin_chung.png');

  console.log('— 2. Đổi tab: không vẽ lại trang, nhớ tab trên địa chỉ');
  await E(`window.__mark=document.getElementById('docHead')`);
  await click('lines'); await sleep(300);
  T('bấm Dòng hàng → hiện bảng dòng hàng, ẩn Thông tin', await vis('docLines') && !(await vis('docHead')));
  T('địa chỉ thành #/doc/<id>/lines', await E(`location.hash`) === '#/doc/' + po.id + '/lines', await E(`location.hash`));
  T('không vẽ lại trang (khối Thông tin vẫn là phần tử cũ)', await E(`window.__mark===document.getElementById('docHead')`));
  const hTa = await E(`Math.round(document.querySelector('#docLines textarea.lta[data-k="name"]').getBoundingClientRect().height)`);
  T('ô Tên nhiều dòng đo lại chiều cao khi tab hiện ra (không bẹp)', hTa >= 24, hTa);
  T('đổi tab không bật hỏi "Bỏ thay đổi"', !(await E(`!!document.getElementById('leaveBox')`)));
  await NOTOAST(); await pg.shot(SHOT + '/s87_2_dong_hang.png');
  await go('#/doc/' + po.id + '/lines'); await SUA();
  t = await tabs();
  T('mở lại địa chỉ có /lines → vào thẳng tab Dòng hàng', t[1].on && await vis('docLines'), t);
  await go('#/doc/' + po.id + '/xyz'); await SUA();
  T('tên tab sai → về Thông tin chung', (await tabs())[0].on);

  console.log('— 3. Bàn phím');
  await E(`document.querySelector('#docTabs .dtab.on').focus()`);
  await E(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))`); await sleep(200);
  T('→ sang tab kế (Dòng hàng), nút tab được focus', (await tabs())[1].on && await E(`document.activeElement.dataset.k`) === 'lines');
  await E(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}))`); await sleep(100);
  await E(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}))`); await sleep(100);
  T('← ở tab đầu vòng về tab cuối (Tệp)', (await tabs()).pop().on && await vis('docFiles'));

  console.log('— 4. Sửa ở 2 tab rồi Lưu một lần');
  await click('info'); await sleep(200);
  await E(`(()=>{const i=document.querySelector('#docHead [data-k="note"],#docHead textarea');i.value='Ghi chú sửa ở tab 1';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await click('lines'); await sleep(200);
  await E(`(()=>{const i=document.querySelector('#docLines input[data-k="qty"][data-i="0"]');i.value='12';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await click('giao'); await sleep(200);
  await E(`document.querySelector('#acts button.pri').click()`); await sleep(2500);
  const g = (await A('get', { table: 'docs', id: po.id })).data;
  T('lưu đủ cả ghi chú (tab Thông tin) và số lượng (tab Dòng hàng)', g.doc.note === 'Ghi chú sửa ở tab 1' && g.items.find(x => /Bình/.test(x.name)).qty == 12, { note: g.doc.note, q: g.items.map(x => x.qty) });
  T('hồ sơ kèm theo, VAT từng dòng, quy cách giữ nguyên (không mất dữ liệu)', g.doc.attached.length === 2 && g.items.map(x => String(x.vat_line)).join() === '10,8' && g.items[1].spec === 'Sơn tĩnh điện đỏ', g);

  console.log('— 5. Nhắc thiếu: vàng + chấm đỏ, không chặn');
  await go('#/doc/' + po.id); await SUA();
  await E(`(()=>{const i=document.querySelector('#docHead input[data-k="doc_no"]')||[...document.querySelectorAll('#docHead label')].find(l=>/Số PO/.test(l.textContent)).querySelector('input');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(250);
  t = await tabs();
  T('xóa Số PO → tab Thông tin chung "cần nhập", gợi ý "số PO"', t[0].st === 'need' && /số PO/.test(t[0].tip), t[0]);
  T('bản 190: nhãn vàng "Thiếu số PO" trên tab, không còn chấm đỏ', t[0].n === 'Thiếu số PO' && await E(`getComputedStyle(document.querySelector('#docTabs .dtab.need'),'::before').content`) === 'none', t[0]);
  await click('lines'); await sleep(150);
  await NOTOAST(); await pg.shot(SHOT + '/s87_5_nhac_thieu.png');
  await E(`document.querySelector('#acts button.pri').click()`); await sleep(2200);
  T('vẫn lưu được khi thiếu Số PO (chỉ nhắc)', ((await A('get', { table: 'docs', id: po.id })).data.doc.doc_no || '') === '');

  console.log('— 6. PO mới chưa lưu');
  await go('#/doc/new?type=PO&project=' + pj.id);
  t = await tabs();
  T('PO mới: Dòng hàng "cần nhập" (chưa có dòng)', t[1].st === 'need' && /Chưa có dòng hàng/.test(t[1].tip), t[1]);
  T('PO mới: Giao hàng & hồ sơ, Chi phí xám (chưa tới lượt) nhưng vẫn bấm xem được', K(t,'giao').st === 'off' && K(t,'costs').st === 'off', t);
  await click('costs'); await sleep(150);
  T('tab Chi phí xám hiện lời nhắc "Lưu văn bản trước"', await E(`document.querySelector('#pane-costs').offsetParent!==null&&/Lưu văn bản trước/.test(document.querySelector('#pane-costs').textContent)`));
  T('PO mới: đổi tab không đổi địa chỉ', /#\/doc\/new\?type=PO/.test(await E(`location.hash`)), await E(`location.hash`));

  console.log('— 7. Lỗi lưu do thiếu ô ở Thông tin chung → tự mở tab đó');
  await go('#/doc/new?type=PO');
  await click('lines'); await sleep(150);
  await E(`document.querySelector('#acts button.pri').click()`); await sleep(1500);
  T('chưa chọn dự án, bấm Lưu ở tab Dòng hàng → mở lại Thông tin chung', (await tabs())[0].on && await vis('docHead'));
  await NOTOAST();

  console.log('— 8. HĐ: tab Điều khoản');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 01/2026', vat_pct: 10, terms: [{ name: 'Tạm ứng', pct: 30, days: 7 }, { name: 'Sau giao hàng', pct: 70, days: 30 }] }, items: [{ name: 'Tủ PCCC', unit: 'Cái', qty: 1, price: 2000000, vat_line: 10 }] })).data.doc;
  await go('#/doc/' + hd.id + '/terms'); await SUA();
  t = await tabs();
  T('HĐ có 8 tab (bản 96: Điều khoản gộp vào Thông tin chung + Điều khoản thanh toán); link cũ /terms mở Điều khoản thanh toán', t.map(x => x.k).join() === 'info,lines,money,buy,giao,costs,report,files' && K(t, 'money').on, t);
  T('nội dung HĐ ở Thông tin chung, đợt thanh toán ở Điều khoản thanh toán', await E(`document.getElementById('pane-info').contains(document.getElementById('hdText'))&&document.getElementById('pane-money').contains(document.getElementById('hubTerms'))`));
  T('đợt thanh toán đủ 100% → không nhắc', K(t,'money').st !== 'need', K(t,'money'));
  await E(`document.getElementById('btnTermAdd').click()`); await sleep(250); await E(`document.querySelector('.spf.qp .qp-i[data-v=""]').click()`); await sleep(250);      // bản 147: + Thêm đợt là danh sách
  await E(`(()=>{const i=document.querySelector('#payCondTerms .pt-blk[data-term="1"] input[aria-label^="Tỷ lệ %"]');i.value='20';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(250);
  const pcts = await E(`[...document.querySelectorAll('#payCondTerms .pt-blk[data-term] input[aria-label^="Tỷ lệ %"]')].map(x=>Number(x.value))`);
  t = await tabs();
  T('thêm đợt, sửa đợt 1 = 20% → đợt cuối tự = phần còn lại, tổng 100%', pcts.length === 3 && pcts[0] === 20 && pcts[2] === 10 && pcts.reduce((a, x) => a + x, 0) === 100 && K(t,'money').st !== 'need', { pcts, t: K(t,'money') });
  await NOTOAST(); await pg.shot(SHOT + '/s87_3_hd_dieu_khoan.png');

  console.log('— 9. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id, 3000); await SUA();
  const ph = await E(`(()=>{const b=document.getElementById('docTabs');const r=[...b.querySelectorAll('.dtab')].map(x=>x.getBoundingClientRect());return {sw:b.scrollWidth,cw:b.clientWidth,ox:getComputedStyle(b).overflowX,oneRow:r.every(x=>Math.abs(x.top-r[0].top)<2),minH:Math.min(...r.map(x=>x.height)),pageW:document.documentElement.scrollWidth}})()`);
  T('điện thoại: tab 1 hàng, vuốt ngang trong thanh, trang không tràn', ph.oneRow && ph.ox === 'auto' && ph.sw > ph.cw && ph.pageW <= 392, ph);
  T('điện thoại: nút tab cao ≥ 36px (dễ chạm)', ph.minH >= 36, ph);
  await NOTOAST(); await pg.shot(SHOT + '/s87_4_dien_thoai.png');

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

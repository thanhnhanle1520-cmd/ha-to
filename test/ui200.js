// Bản 200: màn hình Báo cáo báo giá (trình sếp): mở, giảm %, tổng khách chốt, in A4, lưu hình, áp vào báo giá
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2400); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  const typ = (sel, v) => E(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  const btn = (label, root) => E(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify((root || '#modals') + ' button')})].reverse().find(b=>b.textContent.trim()===${JSON.stringify(label)});if(b)b.click();return !!b})()`);
  const closeAll = () => E(`document.querySelectorAll('#modals .ov').forEach(o=>o._close&&o._close());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Cơ điện Mẫu', pay_terms: { HD: { terms: [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 0, base: 'sign' }, { name: 'Sau giao hàng', pct: 70, days: 30, base: 'deliv' }, { name: 'Sau khi đủ hồ sơ', pct: 10, days: 45, base: 'docs' }] } } } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư Mẫu, tháp A2 và B2', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const L = [['Tủ chữa cháy vách tường 600x500x180, thép 1.2mm', 120, 820000, 1189000, 'Cái'], ['Vòi chữa cháy DN50, 20m, kèm khớp nối', 120, 410000, 553500, 'Cuộn'], ['Van góc chữa cháy DN50', 120, 265000, 371000, 'Cái'], ['Lăng phun DN50', 120, 62000, 93000, 'Cái'], ['Bình bột ABC 4kg', 240, 168000, 193200, 'Bình'], ['Bình khí CO2 MT3', 120, 415000, 406700, 'Bình'], ['Đầu phun Sprinkler K5.6, 68 độ', 1800, 39000, 58500, 'Cái'], ['Nội quy tiêu lệnh', 120, 38000, 68400, 'Bộ']].map(x => ({ name: x[0], qty: x[1], cost: x[2], price: x[3], unit: x[4] }));
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: L })).data.quote;
  await E(`MEMO={};reloadLookups()`); await sleep(500);
  const openQb = async () => { await E(`document.querySelector('#btnQMore').click()`); await sleep(300); await E(`document.querySelector('#miPtbg').click()`); await sleep(1200); }, txt = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).innerText||''`);
  const newPrices = () => E(`[...document.querySelectorAll('#qb_hang tbody tr')].slice(0,8).map(t=>(t.children[4].querySelector('input')||{}).value||t.children[4].textContent)`);

  console.log('— 1. Mở báo cáo');
  await go('#/quote/' + q.id, 2800); await openQb();
  T('hộp Báo cáo báo giá mở, ghi NỘI BỘ', /Báo cáo báo giá BG/.test(await txt('#modals .mh')) && /NỘI BỘ/.test(await txt('#ptbg .ptnote')), await txt('#modals .mh'));
  T('chưa chỉnh: Giá đang chào 473.460.000', /Giá đang chào: bán 473\.460\.000đ/.test(await txt('#qb_top')), await txt('#qb_top'));
  T('điều kiện thanh toán lấy sẵn của khách, 3 đợt', await E(`document.querySelectorAll('#qb_dot tbody tr').length`) === 3 && /khách hàng/.test(await txt('#qbSrc')), await txt('#qb_dot'));
  T('có hình tròn 100 đồng bán ra, chưa có so sánh mức giảm', await E(`!!document.querySelector('#qb_dn svg')`) && !(await txt('#qb_cmp')));
  console.log('— 2. Ô mức giảm');
  await typ('#qbPct', '5'); await sleep(150);
  T('giảm 5%: bán 449.880.000, số đổi ngay', /Giảm 5,0%: bán 449\.880\.000đ/.test(await txt('#qb_top')), await txt('#qb_top'));
  T('đơn giá mới trong bảng, dòng lỗ tô đỏ, dòng mỏng tô vàng', (await newPrices())[5] === '406.700' && await E(`document.querySelectorAll('#qb_hang tbody tr')[5].querySelector('.qr-p').className`) === 'qr-p d' && await E(`document.querySelectorAll('#qb_hang tbody tr')[4].querySelector('.qr-p').className`) === 'qr-p v', await newPrices());
  T('nói mức giảm tối đa', /Giảm được tối đa \d/.test(await txt('#qbMax')), await txt('#qbMax'));
  await NOTOAST(); await pg.shot(SHOT + '/s200_1_bao_cao.png');
  await typ('#qbWant', '480.000.000'); await sleep(150);
  T('gõ tổng khách chốt: ô % tự xóa, gồm VAT đúng 480.000.000', await E(`document.querySelector('#qbPct').value`) === '' && /Gồm VAT 480\.000\.000đ/.test(await txt('#qb_top')), await txt('#qb_top'));
  await typ('#qbPct', '120'); await sleep(150);
  T('gõ sai: báo lỗi, giữ kết quả cũ', /từ 0 đến 99/.test(await txt('#qbErr')) && /480\.000\.000đ/.test(await txt('#qb_top')), await txt('#qbErr'));
  await typ('#qbPct', '5'); await sleep(150); T('sửa lại: hết lỗi', !(await txt('#qbErr')));
  await E(`(()=>{const s=document.querySelector('#qbHow');s.value='even';s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(150);
  T('giảm đều: dòng 1 còn 1.129.600', (await newPrices())[0] === '1.129.600', await newPrices());
  await E(`(()=>{const s=document.querySelector('#qbHow');s.value='room';s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);

  console.log('— 3. In, lưu hình, tin Zalo');
  await btn('In / Lưu PDF'); await sleep(900);
  const pdf = await E(`(()=>{const f=[...document.querySelectorAll('#modals iframe')].pop();return f?f.srcdoc:''})()`);
  T('bản in: khổ A4 dọc, Giảm 5,0%, tên khách, ô duyệt', /size:A4;/.test(pdf) && /Giảm 5,0%/.test(pdf) && /Cơ điện Mẫu/.test(pdf) && /Lãnh đạo duyệt/.test(pdf));
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);
  await E(`window.__png=null;window.saveBlob=function(n,b){window.__png=[n,b.type,b.size]};1`); await btn('Lưu hình'); await sleep(2500);
  const pn = await E(`window.__png`); T('Lưu hình: tệp PTBG_….png, có dữ liệu', pn && /^PTBG_.*\.png$/.test(pn[0]) && pn[1] === 'image/png' && pn[2] > 40000, pn);
  await btn('Chép tin Zalo'); await sleep(400);
  T('tin Zalo có tên khách, giá bán, lãi cuối cùng, ngày thu', await E(`(()=>{const t=document.querySelector('#msgText').value;return /Cơ điện Mẫu/.test(t)&&/449\\.880\\.000/.test(t)&&/Lãi cuối cùng/.test(t)&&/Thu đủ tiền/.test(t)})()`), await E(`document.querySelector('#msgText').value`));
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);

  console.log('— 4. Áp vào báo giá');
  await btn('Áp vào báo giá'); await sleep(300);
  T('hỏi xác nhận, nêu giá bán và lãi', /Tạo phiên bản mới.*449\.880\.000đ.*Bản hiện tại giữ nguyên/s.test(await E(`[...document.querySelectorAll('#modals .ov')].pop().textContent`)));
  await btn('Tạo phiên bản mới'); await sleep(2800);
  const h2 = await E(`location.hash`), g2 = (await A('get', { table: 'quotes', id: h2.split('/').pop() })).data, g1 = (await A('get', { table: 'quotes', id: q.id })).data;
  T('sang v2 với giá mới, v1 giữ nguyên', g2.quote.version === 2 && g2.items.reduce((s, x) => s + x.qty * x.price, 0) === 449880000 && +g1.items[0].price === 1189000, [h2, g2.items.map(x => x.price)]);

  console.log('— 5. Báo giá đang sửa chưa lưu');
  await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(400);
  await E(`(()=>{const i=document.querySelector('table.le tbody tr input[aria-label^="SL"]');i.focus();i.value='100';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur();return 1})()`); await sleep(900);
  await openQb(); T('báo chưa lưu, tính theo màn hình (SL 100)', await E(`!!document.querySelector('#ptDirty')&&document.querySelector('#qb_hang tbody tr').children[1].textContent`) === '100');
  await typ('#qbPct', '3'); await btn('Áp vào báo giá'); await sleep(300);
  T('bấm Áp: nhắc lưu trước, không hỏi tạo bản', /Lưu báo giá trước/.test(await txt('#toasts')) && await E(`document.querySelectorAll('#modals .ov').length`) === 1);
  await closeAll(); await E(`S.draftCtl&&S.draftCtl.clear()`);

  console.log('— 6. Điện thoại 390px');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/quote/' + q.id, 2800); await openQb(); await typ('#qbPct', '5'); await sleep(200);
  T('không tràn ngang trang, hộp không tràn', await E(`document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#ptbg').scrollWidth<=document.querySelector('#ptbg').clientWidth+1`), await E(`[document.documentElement.scrollWidth,document.querySelector('#ptbg').scrollWidth,document.querySelector('#ptbg').clientWidth]`));
  await NOTOAST(); await pg.shot(SHOT + '/s200_dt.png'); await closeAll();
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x)); T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

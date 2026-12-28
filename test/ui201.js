// Bản 201: các ô điều chỉnh của Báo cáo báo giá trên màn hình, tính lại ngay, tự lưu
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

  const ev = (sel, v, type) => E(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('${type || 'input'}',{bubbles:true}));return 1})()`), say = () => txt('#qb_top');
  const saved = async () => (await A('quoteReportDef', { id: q.id })).data.plan;
  await go('#/quote/' + q.id, 2800); await openQb();

  console.log('— 1. Đúng số bản chạy thử anh đã duyệt');
  await ev('#qbDate', '2026-12-28', 'change'); await typ('#qbPct', '5'); await typ('[data-cost="Vận chuyển"]', '6000000'); await typ('[data-cost="Bốc xếp"]', '4.000.000'); await typ('[data-cost="In hồ sơ đệ trình"]', '1500000'); await sleep(150);
  T('không cộng (mặc định): bán 449.880.000, lãi 83.312.547 (18,5%), ô hệ số ẩn', /449\.880\.000đ, lãi cuối cùng 83\.312\.54\dđ \(18,5%\)/.test(await say()) && await E(`document.querySelector('#qbCoef').closest('label').style.display`) === 'none', await say());
  await ev('#qbPkg', '1', 'change'); await sleep(150);
  T('trọn gói: bán 463.272.000, lãi 96.742.587 (20,9%), có cột Chi phí khác', /463\.272\.000đ, lãi cuối cùng 96\.742\.58\dđ \(20,9%\)/.test(await say()) && /Chi phí khác/.test(await txt('#qb_hang thead')), await say());
  T('thu đủ sau 82 ngày, 20/03/2027', /82 ngày, vào 20\/03\/2027/.test(await txt('#qb_ket')));
  T('chưa ghi mức so sánh: không hiện', await E(`document.querySelector('#qb_cmp').innerHTML`) === '');
  await typ('#qbCmp', '3; 5; 8'); await sleep(150); T('ghi 3; 5; 8: hiện 4 cột, cột 5% đậm', await E(`[...document.querySelectorAll('#qb_cmp .qr-cot>div')].map(x=>x.className+x.querySelector('span').textContent).join()`) === 'ofĐang chào,ofGiảm 3%,onGiảm 5%,ofGiảm 8%');
  await NOTOAST(); await pg.shot(SHOT + '/s201_1_o_dieu_chinh.png');

  console.log('— 2. Giá từng mặt hàng');
  await E(`(()=>{const a=document.getElementById('qbG0');a.focus();a.value='1.100.000';a.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('qbG1').focus();return 1})()`); await sleep(200);
  T('sửa giá dòng 1: giữ đúng giá, viền xanh, con trỏ vẫn ở ô kế', await E(`document.getElementById('qbG0').value+document.getElementById('qbG0').className+document.activeElement.id`) === '1.100.000qb-gi suaqbG1', await E(`document.activeElement.id`));
  await ev('#qbG0', '', 'change'); await sleep(200); T('xóa trống: về giá app tính 1.148.100', await E(`document.getElementById('qbG0').value`) === '1.148.100' && !(await E(`document.getElementById('qbG0').classList.contains('sua')`)));

  console.log('— 3. Đợt thanh toán');
  const cell = (i, n) => E(`document.querySelectorAll('.qb-dt tbody tr')[${i}].children[${n}].${n < 4 ? "querySelector('input,select').value" : 'textContent'}`), rows = () => E(`document.querySelectorAll('.qb-dt tbody tr').length`);
  T('3 đợt lấy sẵn, đợt cuối 10% chỉ đọc', await rows() === 3 && await cell(2, 1) === '10' && await E(`document.querySelectorAll('.qb-dt tbody tr')[2].children[1].querySelector('input').readOnly`));
  await E(`document.getElementById('qbAdd').click()`); await sleep(200);
  T('+ Thêm đợt: chia đôi phần còn lại (5% + 5%), ghi là chỉnh riêng', await rows() === 4 && await cell(2, 1) === '5' && await cell(3, 1) === '5' && /chỉnh riêng/.test(await txt('#qbSrc')), [await cell(2, 1), await cell(3, 1), await txt('#qbSrc')]);
  await E(`(()=>{const e=document.querySelectorAll('.qb-dt tbody tr')[0].children[1].querySelector('input');e.focus();e.value='30';e.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(150);
  T('tạm ứng 30% + 70% + 5%: đợt cuối còn 0, báo quá 100%', await cell(3, 1) === '0' && /quá 100%/.test(await say()), await say());
  await E(`(()=>{const e=document.querySelectorAll('.qb-dt tbody tr')[1].children[1].querySelector('input');e.focus();e.value='60';e.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(150);
  T('sửa còn 60%: hết báo, tiền tạm ứng = 30% tổng gồm VAT, con trỏ không nhảy', !/quá 100%/.test(await say()) && await cell(0, 4) === '150.100.128' && await E(`document.activeElement.value`) === '60', [await cell(0, 4), await say()]);
  await pg.shot(SHOT + '/s201_dot_tmp.png');
  await E(`document.querySelectorAll('.qb-dt tbody tr')[2].querySelector('button').click()`); await sleep(200);
  T('xóa đợt: hỏi 1 bước, chưa xóa', await rows() === 4 && await E(`!!document.querySelector('.pop.ask')`)); await E(`document.querySelector('.pop.ask button.pri').click()`); await sleep(200); T('xác nhận: còn 3 đợt, đợt cuối 10%', await rows() === 3 && await cell(2, 1) === '10');
  await E(`document.querySelector('#qb_dot').scrollIntoView({block:'center'})`); await sleep(200); await pg.shot(SHOT + '/s201_2_dot_thanh_toan.png');

  console.log('— 4. Tự lưu, mở lại còn đủ');
  await sleep(1800); let p = await saved(); T('ngừng gõ là tự lưu', p.pct === 5 && p.pkg === 1 && p.costs.length === 3 && p.terms.length === 3 && p.cmp === '3; 5; 8' && /Đã tự lưu/.test(await txt('#qbSt')), p);
  await typ('#qbPct', '6'); await closeAll(); await sleep(700); T('đóng ngay khi vừa gõ: vẫn lưu', (await saved()).pct === 6, await saved());
  await go('#/quote/' + q.id, 2800); await openQb(); T('mở lại: ô còn đủ', await E(`document.querySelector('#qbPct').value+'|'+document.querySelector('#qbPkg').value+'|'+document.querySelector('[data-cost="Vận chuyển"]').value+'|'+document.querySelector('#qbCmp').value`) === '6|1|6.000.000|3; 5; 8');
  await typ('#qbPct', '5'); await sleep(100);

  console.log('— 5. In, áp vào báo giá, chuyển HĐ');
  await btn('In / Lưu PDF'); await sleep(1500); const pdf = await E(`[...document.querySelectorAll('#modals iframe')].pop().srcdoc`);
  T('bản in theo đúng các ô đang chỉnh', /463\.272\.000/.test(pdf) && /So sánh các mức giảm/.test(pdf) && !/<input/.test(pdf)); await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);
  await btn('Áp vào báo giá'); await sleep(300); const ct = await E(`[...document.querySelectorAll('#modals .ov')].pop().textContent`);
  T('hộp xác nhận nêu câu thanh toán mới', /Tạm ứng 30% khi ký; 60% trong vòng 30 ngày sau khi giao hàng; 10% trong vòng 45 ngày sau khi nhận đủ hồ sơ/.test(ct), ct); await btn('Tạo phiên bản mới'); await sleep(2800);
  const nid = (await E(`location.hash`)).split('/').pop(), g = (await A('get', { table: 'quotes', id: nid })).data; T('v2: giá trọn gói, câu thanh toán mới', g.quote.version === 2 && g.items.reduce((s, x) => s + x.qty * x.price, 0) === 463272000 && /^Tạm ứng 30%/.test(g.quote.pay_method), g.quote);
  await openQb(); T('báo cáo của v2: Giá đang chào 463.272.000, lãi 21,0% theo tạm ứng 30%, chi phí ghi đã nằm trong đơn giá', /Giá đang chào: bán 463\.272\.000đ.*21,0%/.test(await say()) && /Đã nằm trong đơn giá/.test(await txt('#qb_cp')), [await say(), await txt('#qb_cp')]);
  await E(`document.getElementById('qbReset').click()`); await sleep(200); await E(`document.querySelector('.pop.ask button.pri').click()`); await sleep(200); T('Về ban đầu: hỏi trước, xong thì các ô trống', await E(`document.querySelector('[data-cost="Vận chuyển"]').value`) === '' && await cell(0, 1) === '20'); await closeAll(); await sleep(500);

  console.log('— 6. Điện thoại 390px');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/quote/' + q.id, 2800); await openQb();
  T('không tràn ngang', await E(`document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#ptbg').scrollWidth<=document.querySelector('#ptbg').clientWidth+1`)); await NOTOAST(); await pg.shot(SHOT + '/s201_dt.png'); await closeAll();
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x)); T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

// Bản 58 — giao diện: Phân tích báo giá – NỘI BỘ (menu ⋯ Thêm), Báo cáo dự án (nút trang dự án, chọn nhiều ở danh sách)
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
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Hòa Bình Minh' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Hòa Bình Minh', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const L = [{ name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 2, cost: 1000000, price: 1300000, coef: 1.3 }, { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 10, cost: 200000, price: 210000, coef: 1.05 },
    { name: 'Van góc DN50', unit: 'Cái', qty: 1, cost: 500000, price: 450000, coef: 0.9 }, { name: 'Công lắp đặt', unit: 'Gói', qty: 1, cost: 0, price: 300000 }];
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: L })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Mở Phân tích nội bộ từ ⋯ Thêm');
  await go('#/quote/' + q.id, 2800);
  await E(`document.querySelector('#btnQMore').click()`); await sleep(300);
  T('menu ⋯ Thêm có "Phân tích nội bộ (lãi, giảm giá)"', await E(`!!document.querySelector('#miPtbg')`));
  await E(`document.querySelector('#miPtbg').click()`); await sleep(500);
  T('hộp "Phân tích báo giá – NỘI BỘ" mở, có nhãn NỘI BỘ', await E(`/Phân tích báo giá – NỘI BỘ/.test(document.querySelector('#modals .mh').textContent) && /NỘI BỘ/.test(document.querySelector('#ptbg .ptnote').textContent)`));
  const now = await E(`[...document.querySelectorAll('#ptNow tbody tr')].map(t=>[t.className,t.children[7].textContent,t.children[8].textContent])`);
  T('4 dòng: lãi 600.000 (23,08%) · dòng 2 vàng · dòng 3 đỏ · dòng 4 chưa có giá mua', now.length === 4 && now[0][1] === '600.000' && now[0][2] === '23,08%' && now[1][0] === 'pt-low' && now[2][0] === 'pt-loss' && now[3][0] === 'pt-noc', now);
  T('tổng: giá bán 5.450.000, lãi 950.000 (17,43%)', await E(`/5\\.450\\.000/.test(document.querySelector('#ptKNow').textContent) && /950\\.000 \\(17,43%\\)/.test(document.querySelector('#ptKNow').textContent)`), await E(`document.querySelector('#ptKNow').textContent`));
  const tries = await E(`[...document.querySelectorAll('#ptTries tbody tr')].map(t=>t.children[0].textContent+'|'+t.children[4].textContent)`);
  T('tính thử 3/5/10% + tối đa còn lãi 10% = 8,2%', tries.length === 4 && /Giảm 5%\|13,09%/.test(tries[1]) && /Tối đa còn lãi 10%: 8,2%/.test(tries[3]), tries);

  console.log('— 2. Điền tay % giảm / số tiền giảm');
  await typ('#ptPct', '5'); await sleep(200);
  const p5 = await E(`[...document.querySelectorAll('#ptNew tbody tr')].map(t=>t.children[4].textContent)`);
  T('giảm 5% → đơn giá mới 1.235.000 · 199.500 · 427.500 · 285.000', JSON.stringify(p5) === JSON.stringify(['1.235.000', '199.500', '427.500', '285.000']), p5);
  await typ('#ptAmt', '545.000'); await sleep(200);
  T('gõ số tiền → ô % tự xóa (chỉ 1 cách giảm)', await E(`document.querySelector('#ptPct').value===''`));
  const pa = await E(`[...document.querySelectorAll('#ptNew tbody tr')].map(t=>t.children[4].textContent+'|'+t.children[5].textContent)`);
  T('giảm 545.000đ → 1.170.000 (hệ số 1,17) · 189.000 · 405.000 · 270.000', JSON.stringify(pa) === JSON.stringify(['1.170.000|1,17', '189.000|0,95', '405.000|0,81', '270.000|0']), pa);
  T('lãi sau giảm 405.000 (8,26%) tô cảnh báo', await E(`/405\\.000 \\(8,26%\\)/.test(document.querySelector('#ptKNew').textContent) && !!document.querySelector('#ptKNew b.wrn')`));
  await typ('#ptAmt', '9.999.999'); await sleep(200);
  T('giảm quá tổng → báo lỗi tiếng Việt, không có bảng', await E(`/lớn hơn tổng giá bán/.test(document.querySelector('#ptErr').textContent) && !document.querySelector('#ptNew')`));
  await typ('#ptAmt', ''); await E(`[...document.querySelectorAll('#ptTries button')].pop().click()`); await sleep(200);
  T('"Dùng mức này" ở dòng tối đa → điền 8,2%', await E(`document.querySelector('#ptPct').value==='8,2' && !!document.querySelector('#ptNew')`));
  await NOTOAST(); await E(`document.querySelector('#ptbg h4:nth-of-type(3)').scrollIntoView()`); await sleep(200); await pg.shot(SHOT + '/ui58_ptbg.png');

  console.log('— 3. Chép Zalo, email, PDF (nội bộ)');
  await btn('Chép tin Zalo'); await sleep(400);
  T('tin Zalo: PHÂN TÍCH BÁO GIÁ – NỘI BỘ, lãi, mức đề xuất', await E(`(()=>{const t=document.querySelector('#msgText').value;return /PHÂN TÍCH BÁO GIÁ – NỘI BỘ/.test(t)&&/Lãi gộp: 950\\.000 \\(17,43%\\)/.test(t)&&/Đề xuất giảm 8,2%/.test(t)})()`), await E(`document.querySelector('#msgText').value`));
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);
  await E(`window.__noMail=true;window.__lastMail=''`); await btn('Gửi email'); await sleep(200);
  T('Gửi email → mở thư soạn sẵn (mailto) có tiêu đề + nội dung', await E(`/^mailto:\\?subject=Ph/.test(window.__lastMail) && /N%E1%BB%98I%20B%E1%BB%98/.test(window.__lastMail)`), await E(`window.__lastMail.slice(0,120)`));
  await btn('PDF'); await sleep(900);
  const pdf = await E(`(()=>{const f=[...document.querySelectorAll('#modals iframe')].pop();return f?f.srcdoc:''})()`);
  T('PDF: tiêu đề PHÂN TÍCH BÁO GIÁ – NỘI BỘ, có phương án giảm 8,2%', /PHÂN TÍCH BÁO GIÁ – NỘI BỘ/.test(pdf) && /Phương án giảm 8,2%/.test(pdf));
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);

  console.log('— 4. Áp vào báo giá → phiên bản mới, bản cũ giữ nguyên');
  await btn('Áp vào báo giá'); await sleep(300);
  T('hỏi xác nhận, nêu lãi còn lại', await E(`/Tạo phiên bản mới.*lãi còn 10,06%/.test([...document.querySelectorAll('#modals .ov')].pop().textContent)`), await E(`[...document.querySelectorAll('#modals .ov')].pop().textContent`));
  await btn('Tạo phiên bản mới'); await sleep(2800);
  const h2 = await E(`location.hash`);
  T('chuyển sang phiên bản mới', h2.indexOf(q.id) < 0 && /#\/quote\//.test(h2), h2);
  const nid = h2.split('/').pop(), g2 = (await A('get', { table: 'quotes', id: nid })).data, g1 = (await A('get', { table: 'quotes', id: q.id })).data;
  T('bản mới v2: đơn giá đã giảm 8,2% (1.193.400 …)', g2 && g2.quote.version === 2 && Number(g2.items[0].price) === 1193400, g2 && g2.items.map(x => x.price));
  T('bản v1 giữ nguyên 1.300.000', Number(g1.items[0].price) === 1300000);

  console.log('— 5. Báo giá đang sửa chưa lưu → cảnh báo, không áp');
  await E(`(()=>{const i=document.querySelector('table.le tbody tr input[aria-label^="SL"]');i.focus();i.value='3';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur();return 1})()`); await sleep(900);
  await E(`document.querySelector('#btnQMore').click()`); await sleep(200); await E(`document.querySelector('#miPtbg').click()`); await sleep(500);
  T('có dòng cảnh báo chưa lưu, bảng tính theo màn hình (SL 3)', await E(`!!document.querySelector('#ptDirty') && /^3 /.test(document.querySelector('#ptNow tbody tr td:nth-child(3)').textContent)`), await E(`document.querySelector('#ptNow tbody tr td:nth-child(3)').textContent`));
  await typ('#ptPct', '3'); await btn('Áp vào báo giá'); await sleep(300);
  T('bấm Áp khi chưa lưu → nhắc Lưu trước, không hỏi tạo bản', await E(`/Lưu báo giá trước/.test(document.querySelector('#toasts').textContent) && ![...document.querySelectorAll('#modals .ov')].some(o=>/Tạo phiên bản mới/.test(o.textContent))`));
  await closeAll(); await E(`S.draftCtl&&S.draftCtl.clear()`);

  console.log('— 6. Báo cáo dự án (trang dự án)');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-11-20' }, items: L.slice(0, 2) })).data.doc;
  await A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, amount: 1000000, date: '2026-11-25' } });
  await E(`HatoStore.syncNow()`); await go('#/project/' + pj.id, 2800);
  T('trang dự án có nút "Báo cáo dự án"', await E(`!!document.querySelector('#btnReport')`));
  await E(`document.querySelector('#btnReport').click()`); await sleep(1500);
  let fr = await E(`document.querySelector('#bcFrame').srcdoc`);
  T('xem trước: BÁO CÁO DỰ ÁN, tiến độ, doanh số, lãi', /BÁO CÁO DỰ ÁN/.test(fr) && /Tiến độ/.test(fr) && /Doanh số/.test(fr) && /Lãi gộp dự kiến/.test(fr) && /4\.700\.000/.test(fr));
  T('đã thu 1.000.000 trong báo cáo', /1\.000\.000/.test(fr));
  await NOTOAST(); await pg.shot(SHOT + '/ui58_bao_cao_du_an.png');
  await E(`document.querySelector('#bcHide').click()`); await sleep(900);
  fr = await E(`document.querySelector('#bcFrame').srcdoc`);
  T('tick "Ẩn phần lãi" → không còn Giá vốn / Lãi gộp', !/Lãi gộp|Giá vốn/.test(fr) && /Doanh số/.test(fr));
  await btn('Chép tin Zalo'); await sleep(400);
  const zt = await E(`document.querySelector('#msgText').value`);
  T('tin Zalo ẩn lãi: 5–7 dòng, có giá trị ký, không có Lãi', zt.split('\n').length >= 5 && zt.split('\n').length <= 8 && /Giá trị ký: 5\.170\.000đ/.test(zt) && !/Lãi/.test(zt), zt);
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);
  await E(`window.__lastMail=''`); await btn('Gửi email'); await sleep(200);
  T('email báo cáo: tiêu đề "Báo cáo dự án …"', await E(`/subject=B%C3%A1o%20c%C3%A1o%20d%E1%BB%B1%20%C3%A1n/.test(window.__lastMail)`));
  await closeAll();

  console.log('— 7. Danh sách dự án: chọn nhiều → Báo cáo gộp');
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Tân Phú', customer_id: cu.id } })).data;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await go('#/projects', 2600);
  await E(`[...document.querySelectorAll('#view tbody tr')].filter(t=>/Hòa Bình Minh|Tân Phú/.test(t.textContent)).forEach(t=>{const c=t.querySelector('input[type=checkbox]');c.click();});1`); await sleep(300);
  T('thanh Đã chọn 2 có nút "Báo cáo gộp"', await E(`/Đã chọn 2/.test(document.querySelector('.selbar').textContent) && [...document.querySelectorAll('.selbar button')].some(b=>b.textContent==='Báo cáo gộp')`));
  await E(`[...document.querySelectorAll('.selbar button')].find(b=>b.textContent==='Báo cáo gộp').click()`); await sleep(1800);
  fr = await E(`(document.querySelector('#bcFrame')||{}).srcdoc||''`);
  T('báo cáo gộp 2 dự án trong 1 file', /2 dự án/.test(fr) && /Hòa Bình Minh/.test(fr) && /Tân Phú/.test(fr));
  await closeAll();

  console.log('— 8. Điện thoại 390px');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/quote/' + q.id, 2800);
  await E(`document.querySelector('#btnQMore').click()`); await sleep(200); await E(`document.querySelector('#miPtbg').click()`); await sleep(500);
  await typ('#ptPct', '5'); await sleep(200);
  T('hộp phân tích không làm trang cuộn ngang', await E(`document.documentElement.scrollWidth<=innerWidth+1`), await E(`[document.documentElement.scrollWidth,innerWidth]`));
  await NOTOAST(); await pg.shot(SHOT + '/ui58_ptbg_dt.png');
  await closeAll();
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

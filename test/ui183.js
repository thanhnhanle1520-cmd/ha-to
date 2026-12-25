// Bản 183: chế độ xem hiện chữ thay ô xám, dòng "Chưa nhập … Nhập ngay", bảng vừa màn 1366, không cụt chữ.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: process.env.SHOT_DIR ? 1.5 : 1, mobile: !!m }); await size(1366, 768);
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast,.spf').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 1800); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Tòa chung cư cao tầng tại ô đất quy hoạch ký hiệu CH-03', customer_id: cu.id } })).data;
  const items = [{ name: 'Tủ chữa cháy vách tường', model: 'HT-1200', brand: 'Ha To', origin: 'Việt Nam', unit: 'Cái', qty: 24.5, price: 3250000, cost: 2100000, spec: 'H1200 x W700 x D220 (mm)' }, { name: 'Cuộn vòi chữa cháy D50 20m', model: 'D50-20', brand: 'Jakob', origin: 'Đức', unit: 'Chuyến', qty: 48, price: 980000, cost: 720000 }];
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 10, base: 'sign' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 30, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '10/2026/HĐMB-HATO', sign_date: '2026-12-01', terms, attached: [{ name: 'CO', qty: 1, form: 'Bản sao' }], ext: { pay_list: [{ name: 'Hóa đơn GTGT', qty: 1, form: 'Bản gốc' }] } }, items })).data.doc;
  const qt = (await A('save', { table: 'quotes', force: true, rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8, date: '2026-12-11', pay_method: 'Tạm ứng 20% giá trị đơn hàng' }, items })).data.quote;
  await E(`MEMO={};reloadLookups()`); await sleep(300);
  const over = () => E(`[...document.querySelectorAll('#view div')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&/auto|scroll/.test(getComputedStyle(e).overflowX)).map(e=>e.className+':'+(e.scrollWidth-e.clientWidth))`);
  const shown = () => E(`[...document.querySelectorAll('.vl-on input,.vl-on select,.vl-on textarea')].filter(e=>e.offsetParent&&!/^(checkbox|radio)$/.test(e.type)&&!e.closest('.vl-keep')).length`);

  await go('#/quote/' + qt.id); await sleep(500);
  T('BG đang xem: không còn ô nhập nào hiện ra, chỉ có chữ', await shown() === 0, await shown());
  const tx = await E(`Object.fromEntries([...document.querySelectorAll('#qtHead .vl-f:not(.vl-emp)')].map(l=>[l.querySelector('.fl').textContent,l.querySelector('.vl-tx').textContent]))`);
  T('ngày, dự án, khách, điều kiện thanh toán hiện đúng', tx['Ngày báo giá'] === '11/12/2026' && Object.values(tx).some(x => /CH-03/.test(x)) && Object.values(tx).includes(cu.name) && Object.values(tx).includes('Tạm ứng 20% giá trị đơn hàng'), tx);
  const cell = await E(`[...document.querySelectorAll('table.le tbody tr:first-child td.vl-c')].map(t=>t.querySelector('.vl-tx').textContent)`);
  T('dòng hàng: số kiểu Việt, đơn giá có dấu chấm', cell.includes('24,5') && cell.includes('3.250.000') && cell.includes('HT-1200'), cell);
  T('BG đang xem vừa màn 1366, không cuộn ngang', !(await over()).length, await over()); await pg.shot(SHOT + '/s183_1_bg_xem.png');
  T('dòng "Chưa nhập" nêu ô thiếu, bỏ qua ghi chú và ô có câu mẫu', /Chưa nhập: .*Bảo hành.*Địa điểm giao hàng/.test(await E(`document.querySelector('.vl-miss').textContent`)) && !/Ghi chú|Công trình|Hệ số/.test(await E(`document.querySelector('.vl-miss').textContent`)), await E(`document.querySelector('.vl-miss').textContent`));
  await E(`document.querySelector('.vl-miss button').click()`); await sleep(300);
  T('Nhập ngay: mở sửa, con trỏ vào đúng ô thiếu đầu tiên', await E(`document.getElementById('btnEdit').hidden`) && /điện thoại/i.test(await E(`document.activeElement.closest('label').querySelector('.fl').textContent`)) && !await E(`!!document.querySelector('.vl-tx,.vl-miss,.vl-f,.vl-c')`));
  T('khi sửa: ĐVT "Chuyến", Model không cụt', await E(`[...document.querySelectorAll('table.le [data-k=unit],table.le [data-k=model]')].every(e=>e.scrollWidth<=e.clientWidth+1)`));
  T('khi sửa: hiệu lực báo giá không cụt', await E(`(e=>{e.value='30 ngày kể từ ngày gửi báo giá';return e.scrollWidth<=e.clientWidth+1})([...document.querySelectorAll('#qtHead label')].find(l=>/Hiệu lực/.test(l.textContent)).querySelector('input'))`)); await E(`S.draftCtl.clear();1`);

  await go('#/doc/' + hd.id); await sleep(500); const o1 = await over(), s1 = await shown(); T('HĐ, tab Thông tin chung: chỉ có chữ, 3 bảng chứng từ không cuộn ngang', !o1.length && s1 === 0, [o1, s1]);
  T('ô "mở / gập", tab, nút In vẫn bấm được khi xem', await E(`!document.getElementById('btnDocPrint').disabled&&!document.querySelector('.dtab').disabled`));
  await E(`[...document.querySelectorAll('.dtab')].find(b=>/Dòng hàng/.test(b.textContent)).click()`); await sleep(300); T('HĐ, tab Dòng hàng vừa màn 1366', !(await over()).length, await over()); await pg.shot(SHOT + '/s183_2_hd_dong_hang.png');
  await E(`document.querySelector('.dtab').click();document.getElementById('btnEdit').click()`); await sleep(400);
  T('khi sửa: Sinh số cùng hàng ô Số hợp đồng', await E(`((a,b)=>Math.abs(a.top-b.top)<6)(document.getElementById('btnHdNo').getBoundingClientRect(),document.getElementById('btnHdNo').previousElementSibling.getBoundingClientRect())`));
  T('khi sửa: bảng chứng từ không cuộn ngang', !(await over()).length, await over()); await pg.shot(SHOT + '/s183_3_hd_sua.png'); await E(`S.draftCtl.clear();1`);
  for (const u of ['#/projects', '#/docs', '#/quotes', '#/deliveries', '#/purchases']) { await go(u, 1000); const o = await over(); T('danh sách ' + u + ' vừa màn 1366', !o.length, o); }
  await size(390, 800, true); await go('#/quote/' + qt.id); T('điện thoại: trang không tràn ngang', await E(`document.documentElement.scrollWidth<=391`)); await pg.shot(SHOT + '/s183_4_dien_thoai.png');
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

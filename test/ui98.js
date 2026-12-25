// Bản 98: tab Báo cáo của HĐ/PO có bảng giao hàng theo mẫu Excel (mỗi đợt 1 cột, nháp = dự kiến) + nút "Không giao…" từng dòng.
// ĐỔI CẤU TRÚC: DOC_ITEMS thêm skip_qty, skip_reason (trống = giao bình thường).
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
  const rows = () => E(`[...document.querySelectorAll('#repDelivT tbody tr')].map(r=>({id:r.dataset.id,c:r.className,t:[...r.cells].map(x=>x.textContent.trim())}))`);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Thử nghiệm 98' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng thử 98', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: 'HĐ 98/2026' },
    items: [{ name: 'Tủ chữa cháy vách tường 500x1400x200', unit: 'Cái', qty: 20, price: 1300000, brand: 'Ha To', origin: 'Việt Nam', vat_line: 10 }, { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 30, price: 250000, brand: 'Tomoken', origin: 'Việt Nam', vat_line: 10 }, { name: 'Lăng phun D50', model: 'LP-50', unit: 'Cái', qty: 10, price: 400000, vat_line: 10 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const d1 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-3), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 12 }, { doc_id: hd.id, doc_item_id: its[2].id, name: its[2].name, unit: 'Cái', qty: 10 }] })).data.delivery;
  const d2 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(2), status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 8 }] })).data.delivery;

  console.log('— 1. Bảng giao hàng ở tab Báo cáo');
  await go('#/doc/' + hd.id + '/report', 3800);
  const head = await E(`[...document.querySelectorAll('#repDelivT thead th')].map(x=>x.textContent.trim())`);
  T('cột: STT, Tên hàng, Thương hiệu / Xuất xứ, ĐVT, SL HĐ, 2 cột đợt (mã + ngày), Tổng đã giao, Không giao, Còn lại, Ghi chú', head[0] === 'STT' && head[2] === 'Thương hiệu / Xuất xứ' && head[4] === 'SL HĐ' && head[5].startsWith(d1.code) && head[6].startsWith(d2.code) && /dự kiến/.test(head[6]) && head.slice(7, 11).join('|') === 'Tổng đã giao|Không giao|Còn lại|Ghi chú', head);
  let R = await rows();
  T('dòng 1: giao 12, dự kiến 8 (vàng), tổng đã giao 12, còn 8', R[0].t[5] === '12' && R[0].t[6] === '8' && R[0].t[7] === '12' && R[0].t[9] === '8' && await E(`document.querySelector('#repDelivT tbody tr td.rep-plan')!==null`), R[0].t);
  T('dòng 3 lăng phun: model dưới tên, giao đủ → "Đủ"', /LP-50/.test(R[2].t[1]) && R[2].t[9] === '0' && /^Đủ/.test(R[2].t[10]), R[2].t);
  T('dòng 2 chưa giao → "Chưa giao", còn 30', R[1].t[9] === '30' && /Chưa giao/.test(R[1].t[10]), R[1].t);

  console.log('— 2. Không giao…');
  await E(`document.querySelector('#repDelivT tbody tr[data-id="${its[1].id}"] .btnSkip').click()`); await sleep(500);
  T('hộp "Không giao" điền sẵn SL tối đa 30, có 3 lý do', await E(`(()=>{const q=document.getElementById('skipQty');const w=[...document.getElementById('skipWhy').options].map(o=>o.text);return q.value==='30'&&['Đổi thiết kế','Khách không mua','Khác'].every(x=>w.includes(x))})()`));
  await E(`${btn('Lưu')}.click()`); await sleep(1500);
  T('chưa chọn lý do → báo lỗi tiếng Việt, hộp vẫn mở', await E(`/Chọn lý do/.test(document.getElementById('toasts').textContent)&&!!document.getElementById('skipBox')`));
  await E(`(()=>{const q=document.getElementById('skipQty');q.value='40';q.dispatchEvent(new Event('input',{bubbles:true}));const w=document.getElementById('skipWhy');w.value='Khách không mua';w.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await E(`${btn('Lưu')}.click()`); await sleep(1500);
  T('SL vượt (40 > 30) → báo "Không giao tối đa 30"', await E(`/Không giao tối đa 30/.test(document.getElementById('toasts').textContent)`));
  await NOTOAST();
  await E(`(()=>{const q=document.getElementById('skipQty');q.value='30';q.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await E(`${btn('Lưu')}.click()`); await sleep(3500);
  R = await rows();
  T('dòng 2 xám: Không giao 30, còn lại 0, ghi chú "Không giao · Khách không mua"', /rep-skip/.test(R[1].c) && R[1].t[8] === '30' && R[1].t[9] === '0' && /Không giao · Khách không mua/.test(R[1].t[10]), R[1]);
  T('nút đổi thành "Sửa không giao"', R[1].t[11] === 'Sửa không giao');
  T('dưới bảng: 1 dòng không giao trị giá 7.500.000, nhắc làm Phụ lục HĐ', /1 dòng có phần không giao, trị giá 7\.500\.000/.test(await E(`document.getElementById('repSkipNote').textContent`)) && /Phụ lục HĐ/.test(await E(`document.getElementById('repSkipNote').textContent`)));
  T('thẻ số thêm "Giá trị thực hiện (chưa VAT)" 30.000.000', /Giá trị thực hiện[\s\S]*30\.000\.000/.test(await E(`document.querySelector('#repKpi .kpi-exec').textContent`)));
  T('tiêu đề: đã giao 65% (số nguyên, bản 190) theo giá trị thực hiện (19.600.000 / 30.000.000)', /đã giao 65% theo/.test(await E(`document.querySelector('#repDeliv h4').textContent`)), await E(`document.querySelector('#repDeliv h4').textContent`));
  await NOTOAST(); await E(`document.getElementById('repDeliv').scrollIntoView()`); await pg.shot(SHOT + '/s98_1_bao_cao_giao.png');

  console.log('— 3. Lọc, Excel, In');
  await E(`(()=>{const c=document.getElementById('repOnlyLeft');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(300);
  R = await rows();
  T('"Chỉ dòng còn lại" → chỉ còn dòng 1', R.length === 1 && R[0].id === its[0].id, R.map(x => x.id));
  await E(`window.__x=null;XlsxWrite.download=function(n,s){window.__x={n:n,s:s}};document.getElementById('btnRepXls').click()`); await sleep(300);
  const X = await E(`window.__x`);
  T('Xuất Excel: tên file Bao_cao_giao_hang_HD…, dòng tiêu đề + đầu cột + 1 dòng (đang lọc)', X && /^Bao_cao_giao_hang_HD/.test(X.n) && /BÁO CÁO GIAO HÀNG/.test(X.s[0].rows[0][0]) && X.s[0].rows[2][0] === 'STT' && X.s[0].rows.length === 4, X && X.s[0].rows.slice(0, 4));
  await E(`document.getElementById('btnRepPdf').click()`); await sleep(1200);
  T('In / PDF: xem trước A4 ngang có bảng', await E(`(()=>{const f=document.querySelector('#modals .ov iframe');return !!f&&/BÁO CÁO GIAO HÀNG/.test(f.srcdoc)&&/A4 landscape/.test(f.srcdoc)})()`));
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);

  console.log('— 4. Ảnh hưởng tab Giao hàng + bỏ đánh dấu');
  await go('#/doc/' + hd.id + '/giao', 3500);
  T('nhập nhanh đợt giao không còn dòng bình bột (đã không giao)', !(await E(`[...document.querySelectorAll('#qdLines tbody tr')].some(r=>/Bình bột/.test(r.textContent))`)));
  await go('#/doc/' + hd.id + '/report', 3800);
  await E(`document.querySelector('#repDelivT tbody tr[data-id="${its[1].id}"] .btnSkip').click()`); await sleep(500);
  await E(`${btn('Bỏ đánh dấu')}.click()`); await sleep(3500);
  R = await rows();
  T('Bỏ đánh dấu → dòng 2 còn lại 30 như cũ, mất thẻ Giá trị thực hiện', R[1].t[9] === '30' && !(await E(`!!document.querySelector('#repKpi .kpi-exec')`)), R[1].t);

  console.log('— 5. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/report', 3500);
  T('điện thoại: trang không tràn ngang, bảng cuộn trong khung', await E(`document.documentElement.scrollWidth<=392&&!!document.querySelector('#repDelivT').closest('.tw')`));
  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

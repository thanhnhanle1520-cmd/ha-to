// Bản 185: xuất xưởng đọc đúng tên hàng; báo cáo có dòng Cánh; hỏi lại khi giao trùng HĐ–PO; app tự cập nhật không lẫn 2 bản.
const { launch, open } = require('./cdp'); const fs = require('fs'), path = require('path'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 2, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };

  console.log('— 1. Đọc thông số từ tên hàng');
  const cad = it => E(`(()=>{const d=certAutoDevice(${JSON.stringify(it)});const o={};d.params.forEach(q=>{o[/^Kích/.test(q.desc)?'dim':/^Vật/.test(q.desc)?'mat':/^Độ/.test(q.desc)?'t':/^Kiểu/.test(q.desc)?'kl':'mau']=q.value});o.n=d.params.length;return o})()`);
  const N1 = 'Tủ trong nhà lắp âm kích thước thân tủ 600*1500*350mm Tole dày 1.6mm sơn tĩnh điện đỏ';
  let d = await cad({ name: N1, unit: 'Cái', qty: 80 });
  T('600*1500*350 → "600 x 1500 x 350 (mm)", dày 1.6 mm, Thép, Sơn tĩnh điện màu đỏ', d.dim === '600 x 1500 x 350 (mm)' && d.t === '1.6 mm' && d.mat === 'Thép' && d.mau === 'Sơn tĩnh điện màu đỏ' && d.kl === 'Lắp âm tường', d);
  d = await cad({ name: N1, spec: 'H1200 x W700 x D220 (mm), dày 1,0 mm, Inox 304', unit: 'Cái', qty: 1 });
  T('cột Quy cách có thì ưu tiên hơn tên hàng', d.dim === 'H1200 x W700 x D220 (mm)' && d.t === '1,0 mm' && d.mat === 'Thép không gỉ 304', d);
  d = await cad({ name: 'Tủ trong nhà 600*1500*350mm', spec: 'tôn dày 1.6mm sơn tĩnh điện đỏ', unit: 'Cái', qty: 1 });
  T('Quy cách gõ liền 1 cụm: tôn / 1.6 mm / sơn đỏ, kích thước lấy từ tên', d.dim === '600 x 1500 x 350 (mm)' && d.t === '1.6 mm' && d.mat === 'Thép' && d.mau === 'Sơn tĩnh điện màu đỏ', d);
  d = await cad({ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 1 });
  T('tủ không ghi thông số: để trống, không tự điền 1.2 mm / Tole / Đỏ', d.n === 5 && !d.kl && !d.dim && !d.t && !d.mat && !d.mau, d);
  d = await cad({ name: 'Bình bột chữa cháy MFZL4', unit: 'Bình', qty: 1 });
  T('bình bột: chỉ dòng Kích thước, không có Vật liệu / Độ dày / Màu', d.n === 1 && !d.dim, d);
  d = await cad({ name: 'Tủ ngoài nhà H1050 x W1050 x D350 mm, inox 304 dày 1,2 ly, không sơn', unit: 'Cái', qty: 1 });
  T('có chữ H W D thì giữ; inox 304, 1,2 ly, không sơn', d.dim === 'H1050 x W1050 x D350 (mm)' && d.mat === 'Thép không gỉ 304' && d.t === '1,2 mm' && d.mau === 'Không sơn', d);
  d = await cad({ name: 'Tủ điện 400x300 (12.5mm)', unit: 'Cái', qty: 1 }); T('2 số, không phải kích thước 3 chiều → không đoán', !d.dim && !d.t, d);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Đại Phát' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư Đại Phát', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const doc = async (type, items, x) => { const r = (await A('save', { table: 'docs', rec: Object.assign({ type, project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', vat_pct: 8 }, x), items })).data.doc; return { d: r, i: (await A('get', { table: 'docs', id: r.id })).data.items }; };
  const N2 = N1.replace('600*1500*350', '700*1200*250');
  const hd = await doc('HD', [{ name: N1, unit: 'Cái', qty: 377, price: 2800000 }, { name: 'Tủ chữa cháy ngoài nhà', unit: 'Cái', qty: 5, price: 5200000 }, { name: 'Bình bột MFZL4', unit: 'Bình', qty: 100, price: 150000 }], { doc_no: '15/2026/HĐ-DP' });
  const po = await doc('PO', [{ name: N1, unit: 'Cái', qty: 377, price: 2800000 }, { name: 'Bình bột MFZL4', unit: 'Bình', qty: 60, price: 150000 }], { doc_no: 'PO-THÁP-A', parent_id: hd.d.id });
  const G = (its, x) => A('save', { table: 'deliveries', force: true, rec: Object.assign({ project_id: pj.id, status: 'DA_GIAO', receiver: 'Anh Tâm' }, x), items: its });
  const L = (D, i, q, part, nm) => ({ doc_id: D.d.id, doc_item_id: D.i[i].id, name: nm || D.i[i].name, unit: D.i[i].unit, qty: q, part: part || '' });
  const g1 = (await G([L(po, 0, 80), L(po, 1, 60)], { date: '2026-12-05' })).data.delivery;
  await G([L(po, 0, 76, 'THAN')], { date: '2026-12-10' }); await G([L(po, 0, 30, 'CANH', 'Cánh tủ trong nhà')], { date: '2026-12-15' });
  await G([L(po, 0, 46, 'CANH', 'Cánh tủ trong nhà')], { date: '2026-12-28', status: 'NHAP' });

  console.log('— 2. Phiếu xuất xưởng: 2 tủ cùng loại khác kích thước không bị gộp');
  await go('#/project/' + pj.id + '/certs');
  const gx = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-06', status: 'NHAP' }, items: [{ name: N1, unit: 'Cái', qty: 60 }, { name: N2, unit: 'Cái', qty: 40 }, { name: 'Bình bột MFZL4', unit: 'Bình', qty: 10 }] })).data.delivery;
  await E(`entityModal('certs',${JSON.stringify(pj.id)},{delivery_id:${JSON.stringify(gx.id)}},function(){})`); await sleep(2500);
  /* bản 205: mở từng thiết bị, đọc bảng điền */
  const readCert = async () => { const o = [], n = await E(`document.querySelectorAll('#certList tr[data-i]').length`); for (let i = 0; i < n; i++) { await E(`document.querySelectorAll('#certList tr[data-i]')[${i}].dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`); await sleep(250); o.push(await E(`(()=>{const m=document.querySelector('#certListMd'),v=k=>(m.querySelector('#lcm_'+k)||{}).value;return {name:v('name'),spec:v('spec'),qty:v('qty'),p:[...m.querySelectorAll('.cert-tw tbody tr')].map(r=>[...r.querySelectorAll('input')].map(x=>x.value))}})()`)); await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(80); } return o; };
  const c5 = await readCert(), cx = { q: c5.map(x => x.qty), p: c5.map(x => x.p.map(r => r[1])) };
  T('3 thiết bị 60 / 40 / 10; kích thước từng tủ đúng', cx.q.join() === '60,40,10' && cx.p[0][0] === '600 x 1500 x 350 (mm)' && cx.p[1][0] === '700 x 1200 x 250 (mm)' && cx.p[2].length === 1, cx);
  await E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove())`); await pg.shot(SHOT + '/s185_1_xuat_xuong.png'); await NOPOP(); await A('remove', { table: 'deliveries', id: gx.id });

  console.log('— 3. Báo cáo giao hàng của HĐ');
  await go('#/doc/' + hd.d.id, 3000);
  await E(`document.querySelector('#pjTabs a[data-step=delivery]').click()`); await sleep(3000);      // bản 207: báo cáo giao nằm ở bước Giao hàng
  const rows = () => E(`[...document.querySelectorAll('#repDelivT tbody tr')].map(r=>({c:r.className,t:[...r.cells].map(x=>x.textContent.trim())}))`);
  let R = await rows();
  T('dòng tủ tách 2 dòng Thân / Cánh', R.length === 4 && R[1].c === 'rep-canh' && /Cánh/.test(R[1].t[1]) && /Thân/.test(R[0].t[1]), R);
  T('Cánh: 80 + 30 = 110, còn 267, "Nợ 46 cánh so với thân đã giao"', R[1] && R[1].t.includes('110') && R[1].t.includes('267') && R[1].t.some(x => x === 'Nợ 46 cánh'), R[1]);
  T('dòng Cánh không có nút Không giao', await E(`!document.querySelector('#repDelivT tr.rep-canh button')`));
  const X = await E(`(()=>{let o=null;const w=XlsxWrite.download;XlsxWrite.download=(n,s)=>{o=s[0].rows};document.querySelector('#btnRepXls').click();XlsxWrite.download=w;return o})()`);
  T('Excel có dòng Cánh như màn hình', X.length === 3 + 4 && X[4][1] === 'Cánh tủ' && /\(Thân\)$/.test(X[3][1]) && X[4].includes(110), X.slice(2, 5));
  await E(`document.querySelector('#repDelivT').scrollIntoView({block:'center'})`); await sleep(300); await pg.shot(SHOT + '/s185_2_bao_cao_canh.png');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(600);
  T('điện thoại: trang không tràn ngang', await E(`document.documentElement.scrollWidth<=391`), await E(`document.documentElement.scrollWidth`));
  await E(`document.querySelector('#repDelivT').scrollIntoView({block:'center'})`); await sleep(300); await pg.shot(SHOT + '/s185_4_dien_thoai.png');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 2, mobile: false });

  console.log('— 4. Phiếu giao mới: PO đứng trước, HĐ chỉ còn phần chưa ra PO; giao trùng thì hỏi');
  await go('#/delivery/new?project=' + pj.id, 3500);
  T('chọn sẵn PO (văn bản duy nhất còn phần của mình)', await E(`[...document.querySelectorAll('.dl-chip')].map(x=>x.dataset.doc).join()`) === po.d.id);
  await E(`document.querySelector('.dl-chip button').click()`); await sleep(200); await E(`document.querySelector('.pop.ask .del').click()`); await sleep(300);
  const S = await E(`[...document.querySelectorAll('.dl-sug')].map(x=>({id:x.dataset.doc,t:x.textContent}))`);
  T('nút PO đứng trước, HĐ cuối ghi "phần chưa ra PO"', S[0].id === po.d.id && S[S.length - 1].id === hd.d.id && /phần chưa ra PO/.test(S[S.length - 1].t), S);
  await E(`document.querySelector('.dl-sug[data-doc="${hd.d.id}"]').click()`); await sleep(400);
  const hr = await E(`[...document.querySelectorAll('table.le tbody tr')].filter(r=>r.querySelector('[data-k=name]')).map(r=>[r.querySelector('[data-k=name]').value.slice(0,20),r.querySelector('.le-left').textContent])`);
  T('HĐ: tủ trong nhà không vào phiếu (đã ra PO hết), còn tủ ngoài nhà 5 và bình 40', hr.length === 2 && hr[0][1] === '5' && hr[1][1] === '40', hr);
  await E(`document.querySelector('#btnDlDone').click()`); await sleep(300);
  await E(`(()=>{const q=[...document.querySelectorAll('table.le tbody [data-k=qty]')];q.forEach((e,i)=>{e.value=i===2?300:0;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})})()`); await sleep(500);
  const save = () => E(`document.querySelector('#btnGiao').click()`); await save(); await sleep(1500); console.log('TOAST', await E(`[...document.querySelectorAll('#toasts>*')].map(x=>x.textContent).join('|')+' # '+[...document.querySelectorAll('table.le tbody [data-k=qty]')].map(x=>x.value)`)); console.log('TOAST', await E(`[...document.querySelectorAll('#toasts>*')].map(x=>x.textContent).join('|')+' # '+[...document.querySelectorAll('table.le tbody [data-k=qty]')].map(x=>x.value)`));
  T('hỏi "Giao vượt khối lượng hợp đồng", nêu số HĐ 377, đã giao 156, vượt 79', /Giao vượt khối lượng hợp đồng/.test(await E(`document.querySelector('#modals').textContent`)) && /có 377, đã giao 156 .*sẽ vượt 79/.test(await E(`document.querySelector('#giaoAsk').textContent`)), await E(`document.querySelector('#modals').textContent`));
  await pg.shot(SHOT + '/s185_3_giao_trung.png');
  await E(`document.querySelector('#btnGiaoOk').click()`); await sleep(400);
  T('chưa ghi lý do thì chưa lưu', await E(`!!document.querySelector('#giaoAsk')`));
  await E(`document.querySelector('#giaoWhy').value='Khách đổi thêm, chờ phụ lục';document.querySelector('#btnGiaoOk').click()`); await sleep(1800);
  T('ghi lý do → lưu, lý do vào nhật ký', /Khách đổi thêm, chờ phụ lục/.test(await E(`JSON.stringify(readTable_('AUDIT').slice(-6))`)), await E(`document.querySelector('#modals').textContent.slice(0,200)`));

  console.log('— 5. sw.js: cả bộ tệp cùng một bản');
  const sw = fs.readFileSync(path.join(__dirname, '../src/sw.template.js'), 'utf8');
  T('cài đặt nạp thẳng từ máy chủ, tệp của app chỉ lấy trong bộ đã cài', /cache: 'reload'/.test(sw) && /if \(hit && u\.origin === location\.origin\) return hit/.test(sw));
  console.log('Lỗi console:', JSON.stringify(pg.logs.slice(0, 5)));
  T('không có lỗi console', pg.logs.length === 0, pg.logs.slice(0, 3));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

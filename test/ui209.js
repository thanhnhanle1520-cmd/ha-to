// Bản 209: BG bấm Đã chốt ra HĐ/PO/PLHĐ kèm đầu việc; phiếu giao chọn từ HĐ tự lấy hàng; tab Xuất xưởng, Bảo hành; một nút In / Xuất
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m });
  const wait = async (js, ms) => { for (let t = 0; t < (ms || 9000); t += 200) { if (await E(js)) return true; await sleep(200); } return false; };
  const go = async (hs, js) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(700); await wait(js || 'true'); await sleep(500); };
  const click = async (s, js) => { await E(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(300); if (js) await wait(js); await sleep(300); };
  const btn = async (t, js) => { await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}).click()`); await sleep(400); if (js) await wait(js); await sleep(500); };
  const setV = (sel, v) => E(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()})()`);
  const toastT = () => E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' | ')`), shut = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await dims(1366, 900);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Mẫu A', address: 'Số 1 đường Mẫu' } })).data, cb = (await A('save', { table: 'customers', rec: { name: 'Công ty Mẫu B', address: 'Số 2 đường Mẫu' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án mẫu', customer_id: cu.id, status: 'Đang chào giá', address: 'Khu đô thị Mẫu' } })).data;
  const it = [{ name: 'Tủ chữa cháy vách tường', name_kh: 'Tủ PCCC loại 1', area: 'Tầng hầm', unit: 'Cái', qty: 25, price: 2405000, cost: 1850000, spec: 'H1240 x W840 x D210, thép sơn tĩnh điện đỏ', vat_line: 10 }, { name: 'Bình chữa cháy bột ABC 8kg', model: 'MFZL8', area: 'Tầng 1', unit: 'Bình', qty: 120, price: 418500, cost: 310000, vat_line: 8 }];
  const mkQ = async (o) => (await A('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, vat_pct: 10, status: 'Nháp', deliver_place: 'Kho công trình Mẫu', pay_method: 'Thanh toán 100% trong vòng 30 ngày sau khi giao hàng' }, o), items: it })).data.quote;
  const q = await mkQ(), q2 = await mkQ(), nDoc = async () => (await A('list', { table: 'docs' })).data.length, nTask = async () => (await E(`readTable_('TASKS').length`));
  await E('MEMO={};reloadLookups()'); await sleep(500);

  console.log('1. Trạng thái báo giá');
  let r = await A('quoteStatus', { id: q2.id, status: 'Lạ' }); T('trạng thái lạ bị từ chối', !r.ok, r);
  await go('#/quote/' + q.id, `!!document.querySelector('#qtStatus')`);
  T('đủ 4 trạng thái, đang ở Nháp', await E(`[...document.querySelectorAll('#qtStatus [data-st]')].map(b=>b.dataset.st).join()+'|'+document.querySelector('#qtStatus [aria-pressed="true"],#qtStatus .on').dataset.st`) === 'Nháp,Đã gửi,Đã chốt,Không chốt|Nháp', await E(`document.querySelector('#qtStatus').outerHTML`));
  await click('#qtStatus [data-st="Đã gửi"]'); await sleep(900);
  let a = (await A('get', { table: 'quotes', id: q.id })).data; T('bấm Đã gửi: lưu ngay, tiền và dòng hàng giữ nguyên', a.quote.status === 'Đã gửi' && a.items.length === 2 && +a.items[0].price === 2405000, a.quote);

  console.log('2. Chốt báo giá');
  const d0 = await nDoc(), t0 = await nTask();
  await click('#qtStatus [data-st="Đã chốt"]', `!!document.querySelector('#cvTodo input')`);
  T('mở khung chọn HĐ / PO / phụ lục, chưa tạo gì', await E(`['Hợp đồng','PO','Phụ lục'].every(t=>document.querySelector('#modals').textContent.includes(t))`) && await nDoc() === d0);
  T('gợi ý 3 đầu việc, đều tích sẵn', await E(`document.querySelectorAll('#cvTodo input[type=checkbox]:checked').length`) === 3, await E(`document.querySelector('#cvTodo').textContent`));
  T('đóng khung thì báo giá vẫn Đã gửi', (await shut(), (await A('get', { table: 'quotes', id: q.id })).data.quote.status) === 'Đã gửi');
  r = await A('convertQuote', { quote_id: q2.id, type: 'HD', tasks: [{ title: 'Việc hỏng', end_date: '2026-13-45' }] }); T('hạn việc sai: báo lỗi, không tạo HĐ dở dang', !r.ok && await nDoc() === d0 && await nTask() === t0, r);
  await click('#qtStatus [data-st="Đã chốt"]', `!!document.querySelector('#cvTodo input')`);
  await E(`document.querySelectorAll('#cvTodo input[type=checkbox]')[1].click()`); await sleep(200); await click('#cvGo', `location.hash.startsWith('#/doc/')`);
  const hid = (await E('location.hash')).split('/')[2]; const H = (await A('get', { table: 'docs', id: hid })).data;
  T('tạo đúng 1 HĐ, đủ dòng, khu vực, tên theo khách', await nDoc() === d0 + 1 && H.doc.type === 'HD' && H.items.length === 2 && H.items[0].area === 'Tầng hầm' && H.items[0].name_kh === 'Tủ PCCC loại 1', H);
  T('bỏ tích 1 việc thì chỉ tạo 2 việc, gắn đúng dự án', await nTask() === t0 + 2 && await E(`readTable_('TASKS').filter(t=>t.project_id===${JSON.stringify(pj.id)}).length`) === 2, await E(`readTable_('TASKS')`));
  r = await A('quoteStatus', { id: q.id, status: 'Nháp' }); T('đã chuyển thành HĐ thì không đổi ngược trạng thái', !r.ok && /đã chuyển/i.test(r.error || JSON.stringify(r)), r);

  console.log('3. Phiếu giao chọn từ hợp đồng');
  await A('save', { table: 'docs', rec: Object.assign({}, H.doc, { doc_no: '01/HĐ-MẪU', ext: Object.assign({}, H.doc.ext, { alt_cust: cb.id }) }), items: H.items });
  await go('#/delivery/new', `!!document.querySelector('.dls-i')`);
  T('danh sách có HĐ còn hàng, tìm theo tên khách', await E(`!!document.querySelector('.dls-i[data-doc="${hid}"]')`) && (await setV('#dlsFind', 'mau a'), await sleep(300), await E(`document.querySelectorAll('.dls-i').length`)) === 1, await E(`document.querySelector('#dlStart').textContent`));
  await setV('#dlsFind', 'khong co gi'); await sleep(300); T('tìm không ra thì không còn dòng nào', await E(`document.querySelectorAll('.dls-i').length`) === 0); await setV('#dlsFind', ''); await sleep(300);
  await click(`.dls-i[data-doc="${hid}"]`, `!!document.querySelector('table.le [data-k="qty"]')`);
  const Q = i => E(`document.querySelector('table.le [data-k="qty"][data-i="${i}"]').value`);
  T('tự lấy 2 dòng, SL để trống (bản 214)', await Q(0) === '' && await Q(1) === '', [await Q(0), await Q(1)]);
  await E(`document.querySelector('#btnDlAll').click();1`); await sleep(400);
  T('bấm Điền hết: 2 dòng, đủ số còn lại', await Q(0) === '25' && await Q(1) === '120', [await Q(0), await Q(1)]);
  T('có cột Theo HĐ, Đã giao, Còn lại, Khu vực, tên theo khách, nút Cột tháp', await E(`['Theo HĐ','Đã giao','Còn lại','SL giao','Khu vực','theo khách'].every(t=>document.querySelector('table.le thead').textContent.includes(t))&&[...document.querySelectorAll('#view button')].some(b=>/Cột tháp/.test(b.textContent))`), await E(`document.querySelector('table.le thead').textContent`));
  T('nơi giao lấy theo HĐ', /Kho công trình Mẫu/.test(await E(`[...document.querySelectorAll('#dlHead input,#dlHead textarea')].map(e=>e.value).join('|')`)), await E(`[...document.querySelectorAll('#dlHead input,#dlHead textarea')].map(e=>e.value).join('|')`));
  await setV('table.le [data-k="qty"][data-i="0"]', '18'); await btn('Lưu', `/^#\\/delivery\\/(?!new)/.test(location.hash)||!!document.querySelector('#modals .ov')`);
  if (await E(`!!document.querySelector('#modals .ov')`)) console.log('    hộp hỏi:', await E(`document.querySelector('#modals').textContent.slice(0,160)`));
  const did = (await E('location.hash')).split('/')[2].split('?')[0]; let D = (await A('get', { table: 'deliveries', id: did })).data; T('lưu phiếu: 18 tủ, 120 bình', D && D.items.map(x => +x.qty).join() === '18,120', D);
  r = (await A('deliverable', { project_id: pj.id })).data; await go('#/delivery/new?project=' + pj.id + '&doc=' + hid, `!!document.querySelector('table.le [data-k="qty"]')`);
  await E(`document.querySelector('#btnDlAll').click();1`); await sleep(400);      // bản 214: SL để trống, bấm điền hết
  T('phiếu nháp chưa trừ hoặc đã trừ đều khớp số Còn lại của máy tính tiền', +(await Q(0)) === +r[0].remaining, [await Q(0), r[0].remaining]);
  await E(`S.draftCtl&&S.draftCtl.clear();1`);

  console.log('4. Tab Xuất xưởng, Bảo hành');
  await go('#/delivery/' + did, `!!document.querySelector('#dlTabs')`); T('ba tab, chưa lập', await E(`[...document.querySelectorAll('#dlTabs [data-k]')].length===3&&/chưa lập/.test(document.querySelector('#dlTabs').textContent)`));
  await click('#dlTabs [data-k=xx]', `!!document.querySelector('.lcs-p input')`);
  T('lập mới: danh sách trái đủ 2 dòng, bảng điền bên phải hiện ngay', await E(`document.querySelectorAll('.lcs-l tbody tr[data-i]').length===2&&document.querySelector('.lcs-p').offsetHeight>100`));
  T('điền sẵn kích thước từ quy cách', /1240/.test(await E(`[...document.querySelectorAll('.lcs-p input')].map(e=>e.value).join()`)));
  await btn('Lưu', `/✓|✔/.test(document.querySelector('#dlTabs [data-k=xx]').textContent)||!document.querySelector('#dlSubNew')`); let ce = (await A('list', { table: 'certs', project_id: pj.id })).data; T('lưu phiếu xuất xưởng gắn với phiếu giao', ce.length === 1 && ce[0].delivery_id === did, ce);
  await click('#dlTabs [data-k=bh]', `!!document.querySelector('.lcs-p input')`); await btn('Lưu', `!document.querySelector('#dlSubNew')`); let wa = (await A('list', { table: 'warranties', project_id: pj.id })).data; T('lưu phiếu bảo hành đủ 2 dòng', wa.length === 1 && wa[0].delivery_id === did && wa[0].items.length === 2, wa);
  D = (await A('get', { table: 'deliveries', id: did })).data; r = await A('save', { table: 'deliveries', rec: D.delivery || D.rec || D.deliverie, items: D.items.map((x, i) => i ? x : Object.assign({}, x, { qty: 10 })) });
  T('sửa số lượng phiếu giao còn 10 tủ', r.ok, r); await go('#/delivery/' + did, `!!document.querySelector('#btnDlPrint')`); await go('#/delivery/' + did + '/bh', `!!document.querySelector('#dlTabs')`); T('phiếu giao đổi số lượng: tab Bảo hành báo khác', await E(`!!document.querySelector('#dlSubDiff')`));
  if (await E(`!!document.querySelector('#btnSubSync')`)) { await click('#btnSubSync'); await btn('Lưu'); await sleep(1200); } wa = (await A('list', { table: 'warranties', project_id: pj.id })).data; T('Lấy lại theo phiếu giao: số lượng mới 10', +wa[0].items[0].qty === 10, wa[0].items);

  console.log('5. In / Xuất');
  await go('#/delivery/' + did, `!!document.querySelector('#btnDlPrint')`); await click('#btnDlPrint', `!!document.querySelector('#printDrawer iframe')`); await sleep(2500);
  const lab = () => E(`document.querySelector('#pdPrint').textContent`), src = () => E(`document.querySelector('#printDrawer iframe').srcdoc`);
  T('tích sẵn thông báo + biên bản, xem trước có hàng', /2 chứng từ/.test(await lab()) && /BIÊN BẢN/i.test(await src()) && /Tủ chữa cháy vách tường/.test(await src()), await lab());
  await click('#pdF_cnxx'); await click('#pdF_bh'); await sleep(2500); T('thêm xuất xưởng, bảo hành vào cùng lần in', /[4-9] chứng từ/.test(await lab()) && /BẢO HÀNH/.test(await src()), await lab());
  T('HĐ có công ty thứ 2: có ô chọn công ty', await E(`!!document.querySelector('#pvParty')`)); const pd0 = await src(); await setV('#pvParty', 'B'); await sleep(3000);
  T('chọn công ty 2: bản in đổi tên công ty', /MẪU B/i.test(await src()) && pd0 !== await src()); await setV('#pvParty', 'AB'); await sleep(400); T('in cả 2 công ty: nút ghi x 2 công ty', /x 2 công ty/.test(await lab()), await lab()); await shut();
  await go('#/delivery/' + did, `!!document.querySelector('#btnDlPrint')`); await click('#btnDlPrint', `!!document.querySelector('#printDrawer iframe')`); T('mở lại nhớ mẫu đã tích', await E(`document.querySelector('#pdF_bh').checked&&document.querySelector('#pdF_cnxx').checked`)); await shut();
  await go('#/doc/' + hid, `!!document.querySelector('#btnDocPrint')`); await click('#btnDocPrint', `!!document.querySelector('#printDrawer iframe')`); await sleep(2000); T('HĐ dùng cùng khung in, mặc định bản ký', /HỢP ĐỒNG KINH TẾ/.test(await src()) && /^In \/ Lưu PDF$/.test((await lab()).trim()), await lab()); await shut();
  await go('#/quote/' + q2.id, `!!document.querySelector('#btnQPrint')`); await click('#btnQPrint'); await sleep(700); await E(`(()=>{const b=[...document.querySelectorAll('#modals button')].find(b=>b.textContent==='Vẫn xuất');if(b)b.click()})()`); await wait(`!!document.querySelector('#printDrawer iframe')`); T('báo giá: Word, Excel, PDF nằm một chỗ', await E(`['pdPrint','pdWord','pdXls'].every(i=>!!document.getElementById(i))`)); await shut();

  console.log('6. Điện thoại');
  await dims(390, 844, true); for (const u of ['#/quote/' + q2.id, '#/delivery/new', '#/delivery/' + did, '#/delivery/' + did + '/xx']) { await go(u, `!!document.querySelector('#view .card,#dlStart')`); T('không bị kéo ngang ' + u.replace(/\/[A-Z][0-9a-f]+/, ''), await E(`document.documentElement.scrollWidth<=390&&document.getElementById('main').scrollWidth<=390`)); }
  await go('#/delivery/' + did, `!!document.querySelector('#btnDlPrint')`); await click('#btnDlPrint', `!!document.querySelector('#printDrawer iframe')`); await sleep(3000); T('xem trước thu vừa bề ngang điện thoại, bản in không đổi khổ', await E(`(()=>{const d=document.querySelector('#printDrawer iframe').contentDocument;return d.documentElement.scrollWidth<=d.documentElement.clientWidth+2&&[...d.querySelectorAll('style')].some(s=>/^@media screen\\{html\\{zoom/.test(s.textContent))})()`));
  const er = pg.logs.filter(l => /error|Uncaught/i.test(JSON.stringify(l)) && !/ERR_|jsdelivr|flatpickr|gsi|favicon|Failed to load/.test(JSON.stringify(l))); T('không có lỗi console', !er.length, er);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

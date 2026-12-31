// Bản 214: thêm đợt giao xếp theo khu vực, có Model, SL để trống (giao dòng nào gõ dòng đó); phiếu giao đầy đủ cũng vậy; tình trạng kho chuyển sang bước Mua hàng, mỗi mã một dòng.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), G = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await dims(1366, 900);
  await E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))`);
  const go = async (h, w) => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(S.draftCtl)S.draftCtl.clear();location.hash='#/projects'`); await sleep(600); await E(`location.hash=${JSON.stringify(h)}`); await sleep(w || 2600); };
  const click = async (s, w) => { await E(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(w || 400); };
  const cu = await G('save', { table: 'customers', rec: { name: 'Khách Mẫu' } }), pj = await G('save', { table: 'projects', rec: { name: 'Dự án Mẫu', customer_id: cu.id } });
  const mkIt = (code, name, model, area, qty) => ({ code, name, model, area, unit: 'Cái', qty, price: 100000 });
  const IT = [mkIt('SPA', 'Đầu phun hướng lên', 'TY-01', 'Tầng hầm B1', 26), mkIt('SPB', 'Đầu phun hướng xuống', 'TY-02', 'Tầng hầm B1', 50), mkIt('SPA', 'Đầu phun hướng lên', 'TY-01', 'Tầng 1', 442), mkIt('SPC', 'Đầu phun hướng ngang', 'TY-03', 'Tầng 1', 68), mkIt('', 'Bình bột', 'MFZ8', '', 5)];
  for (let i = 0; i < 6; i++) IT.push(mkIt('', 'Van góc ' + i, 'VG' + i, 'Tầng 2', 10 + i));
  const d = (await G('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, vat_pct: 10, doc_no: 'PO-1', sign_date: await E('today()') }, items: IT })).doc, its = (await G('get', { table: 'docs', id: d.id })).items;
  await E('MEMO={};reloadLookups()'); await sleep(400);
  const V = s => `document.querySelector('#quickDeliv ${s}')`, q = i => `document.querySelector('#quickDeliv .qd-q[data-id="${its[i].id}"]')`, put = (i, v) => E(`(()=>{const e=${q(i)};e.value='${v}';e.dispatchEvent(new Event('input',{bubbles:true}))})()`), sum = () => E(`${V('#qdSum')}.textContent`);
  const typed = () => E(`[...document.querySelectorAll('#quickDeliv .qd-q')].filter(e=>e.value!=='').length`);

  console.log('1. Thêm đợt giao'); await go(`#/project/${pj.id}/deliveries/${d.id}`, 3000); if (!await E(`!!document.querySelector('#quickDeliv')&&document.querySelector('#quickDeliv').offsetHeight>50`)) await click('#btnDlAdd');
  T('hiện đủ 11 dòng còn phải giao, SL để trống', await E(`document.querySelectorAll('#quickDeliv .qd-q').length`) === 11 && await typed() === 0, await typed());
  T('có cột Model', await E(`[...document.querySelectorAll('#qdLines th')].map(x=>x.textContent).join('|')`) === '#|Hàng|Model|ĐVT|SL đặt|Đã giao|Còn lại|SL giao đợt này', await E(`[...document.querySelectorAll('#qdLines th')].map(x=>x.textContent).join('|')`));
  T('xếp theo khu vực, đúng thứ tự trong PO, dòng chưa ghi khu vực có nhóm riêng', await E(`[...document.querySelectorAll('#qdLines .qd-g td:first-child')].map(x=>x.textContent).join('|')`) === 'Tầng hầm B1 còn 2 dòng|Tầng 1 còn 2 dòng|Chưa ghi khu vực còn 1 dòng|Tầng 2 còn 6 dòng');
  T('chưa gõ thì ghi "Chưa nhập số lượng giao"', await sum() === 'Chưa nhập số lượng giao'); await click('#btnQdSave'); T('bấm Lưu khi chưa gõ: báo, không tạo phiếu', (await G('list', { table: 'deliveries', project_id: pj.id })).length === 0);
  await put(1, 20); T('gõ 1 dòng: tổng "1 dòng, SL 20"', await sum() === 'Đợt này giao 1 dòng, SL 20', await sum());
  await E(`(()=>{const s=${V('.qd-t select')};s.value='Tầng 1';s.dispatchEvent(new Event('change',{bubbles:true}))})()`); const shown = () => E(`[...document.querySelectorAll('#qdLines tbody tr')].filter(t=>!t.hidden&&t.offsetHeight).length`);
  T('lọc Tầng 1: còn 1 dòng nhóm + 2 dòng hàng', await shown() === 3, await shown()); await click('#btnQdAll'); T('điền hết khi đang lọc: chỉ điền dòng đang hiện, số đã gõ giữ nguyên', await sum() === 'Đợt này giao 3 dòng, SL 530', await sum());
  await E(`[...document.querySelectorAll('#quickDeliv button')].find(b=>b.textContent==='Xóa hết SL').click()`); T('xóa hết khi đang lọc: dòng ngoài bộ lọc giữ nguyên', await sum() === 'Đợt này giao 1 dòng, SL 20', await sum());
  await E(`(()=>{const s=${V('.qd-t select')};s.value='';s.dispatchEvent(new Event('change',{bubbles:true}));const i=${V('input[type=search]')};i.value='mfz8';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); T('tìm theo model', await shown() === 2, await shown());
  await E(`(()=>{const i=${V('input[type=search]')};i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#qdLines .qd-g .linkbtn').click()})()`); T('Điền hết khu vực: chỉ điền dòng chưa gõ của khu vực đó', await sum() === 'Đợt này giao 2 dòng, SL 46', await sum());
  await put(0, 30); T('gõ quá số còn lại: ô đỏ', await E(`${q(0)}.classList.contains('bad')`)); await put(0, ''); await click('#btnQdSave', 1800);
  let L = await G('list', { table: 'deliveries', project_id: pj.id }), g1 = await G('get', { table: 'deliveries', id: L[0].id }); T('phiếu chỉ có dòng đã gõ', L.length === 1 && g1.items.length === 1 && g1.items[0].qty === 20 && g1.items[0].doc_item_id === its[1].id, g1.items);

  console.log('2. Phiếu giao đầy đủ'); await go(`#/delivery/new?project=${pj.id}&doc=${d.id}`, 3200); const lq = () => E(`[...document.querySelectorAll('#dlLines [data-k="qty"]')].map(e=>e.value).join('|')`), hd = () => E(`document.querySelector('#dlLines h3 .ttl-n').textContent`);
  T('hiện đủ dòng, SL trống', /^\|+$/.test(await lq()) && (await lq()).length === 10, await lq()); T('tiêu đề nói rõ cách nhập', await hd() === '11 dòng còn phải giao, gõ SL giao ở dòng cần giao', await hd());
  T('không báo nguồn hàng khi chưa gõ SL', await E(`document.getElementById('dlSupply').hidden`)); T('mở ra chưa tính là đang sửa', !await E(`S.draftCtl.changed()`));
  await E(`(()=>{const e=document.querySelector('#dlLines [data-k="qty"][data-i="3"]');e.value='8';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(1300);
  T('gõ 1 dòng: tiêu đề 1/11', await hd() === 'giao 1/11 dòng, tổng SL 8', await hd()); T('báo nguồn hàng gập một dòng, chỉ tính dòng đã gõ', await E(`(()=>{const d=document.querySelector('#dlSupply details');return !!d&&!d.open&&d.querySelectorAll('tbody tr').length===1})()`));
  await click('#btnDlArea'); T('điền theo khu vực: liệt kê đủ khu vực', await E(`['Tầng hầm B1','Tầng 1','Tầng 2','Chưa ghi khu vực'].every(t=>document.body.textContent.includes(t))`)); await E(`[...document.querySelectorAll('.qpop button,.qp button,[role=option],[role=listbox] button')].find(b=>/^Tầng 1/.test(b.textContent)).click()`); await sleep(500);
  T('điền Tầng 1: dòng đã gõ 8 giữ nguyên, dòng kia 442', await lq() === '||442|8|||||||', await lq());
  await click('#btnDlClear'); T('Xóa hết SL', /^\|+$/.test(await lq())); await click('#btnDlAll'); T('Điền hết phần còn lại', await lq() === '26|50|442|68|5|10|11|12|13|14|15', await lq()); await click('#btnDlClear');
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click()`); await sleep(1200); T('chưa gõ dòng nào: không lưu', /delivery\/new/.test(await E('location.hash')));
  await E(`(()=>{const e=document.querySelector('#dlLines [data-k="qty"][data-i="2"]');e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click()`); await sleep(2000); const id2 = (await E('location.hash')).split('/')[2], g2 = await G('get', { table: 'deliveries', id: id2 }); T('lưu: phiếu chỉ còn 1 dòng đã gõ', g2.items.length === 1 && g2.items[0].qty === 100, g2.items);
  T('mở lại phiếu đã lưu: 1 dòng, tổng 100', await hd() === '1 dòng, tổng SL 100', await hd());

  console.log('3. Đang gõ dở rồi mở phiếu đầy đủ'); await go(`#/project/${pj.id}/deliveries/${d.id}`, 3000); if (!await E(`!!document.querySelector('#quickDeliv')&&document.querySelector('#quickDeliv').offsetHeight>50`)) await click('#btnDlAdd');
  await put(4, 3); await E(`(()=>{const i=${V('input[aria-label="Người nhận"]')};i.value='Anh Mẫu 0900000000'})()`); await click('#btnQdFull', 3500);
  T('mang SL đã gõ sang, dòng khác trống', await lq() === '||||3||||||', await lq()); T('mang người nhận sang', await E(`/Anh Mẫu/.test([...document.querySelectorAll('#dlHead input')].map(i=>i.value).join('|'))`)); T('tính là đang nhập dở (có nháp)', await E(`S.draftCtl.changed()`));

  console.log('4. Tình trạng kho'); await go(`#/project/${pj.id}/deliveries/${d.id}`, 3000); T('trang giao hàng không còn tình trạng kho', await E(`!document.getElementById('docStock')&&!/Tồn thực/.test(document.getElementById('view').textContent)`));
  await go(`#/project/${pj.id}/purchases/${d.id}`, 3500); const st = await E(`(()=>{const c=document.getElementById('docStock');return c&&{h:c.querySelector('h3').textContent,th:[...c.querySelectorAll('th')].map(x=>x.textContent).join('|'),r:[...c.querySelectorAll('tbody tr')].map(t=>[...t.cells].map(x=>[...x.querySelectorAll('div')].map(y=>y.textContent).join(' + ')||x.textContent).join('|'))}})()`);
  T('ở bước Mua hàng, mỗi mã một dòng', st && st.r.length === 3 && /^Tình trạng kho3 mã còn phải giao/.test(st.h), st); T('có Model và SL từng khu vực, cộng tổng còn phải giao', st && /^SPA\|Đầu phun hướng lên\|TY-01\|Tầng hầm B1: 26 \+ Tầng 1: 442\|468 Cái\|/.test(st.r.find(x => /^SPA/.test(x))), st && st.r);
  T('mã thiếu ghi rõ thiếu bao nhiêu', st && /thiếu 468/.test(st.r.find(x => /^SPA/.test(x))), st && st.r);
  await dims(390, 844, true); await go(`#/project/${pj.id}/deliveries/${d.id}`, 3000); if (!await E(`document.querySelector('#quickDeliv').offsetHeight>50`)) await click('#btnDlAdd'); T('điện thoại: trang không tràn ngang', await E(`document.documentElement.scrollWidth<=innerWidth+1`)); await pg.shot('/root/rp/v214m.png');
  T('không có lỗi trong trang', !(await E('__e')).length, await E('__e'));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });

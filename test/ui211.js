// Bản 211: trường hiển thị khi nhập nhớ theo khách, báo lỗi ngay tại ô, tạo nhanh khách / dự án từ ô chọn.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), G = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await dims(1366, 900);
  await E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));['hato_le_hide','hato_le_view'].forEach(k=>localStorage.removeItem(k))`);
  const go = async (h, w) => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(S.draftCtl)S.draftCtl.clear();location.hash='#/projects'`); await sleep(700); await E(`location.hash=${JSON.stringify(h)}`); await sleep(w || 2200); };
  const heads = () => E(`[...document.getElementById('btnLeCols').closest('.le-bar').parentNode.querySelectorAll('table.le thead th')].map(x=>x.textContent.trim())`), tx = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`), click = async (s, w) => { await E(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(w || 300); };
  const toastT = () => E(`[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' | ')`), edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b)b.click()})()`); await sleep(400); };
  const save = async () => { await E(`document.querySelectorAll('.toast').forEach(x=>x.remove());[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click()`); await sleep(1800); };
  const put = (sel, v) => E(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const fld = t => `[...document.querySelectorAll('#view label')].find(l=>l.querySelector('.fl')&&l.querySelector('.fl').textContent===${JSON.stringify(t)})`;
  const cA = await G('save', { table: 'customers', rec: { name: 'Khách Mẫu A', tax_code: '0100000001' } }), cB = await G('save', { table: 'customers', rec: { name: 'Khách Mẫu B' } });
  const pA = await G('save', { table: 'projects', rec: { name: 'Dự án A', customer_id: cA.id } }), pB = await G('save', { table: 'projects', rec: { name: 'Dự án B', customer_id: cB.id } });
  const L = [{ name: 'Van cổng', spec: 'DN100', model: 'V1', brand: 'Hãng Mẫu', origin: 'Việt Nam', unit: 'Cái', qty: 2, price: 100000, vat_line: 10, note: 'Giao sớm' }, { name: 'Vòi', spec: 'D50', model: 'D50', unit: 'Cuộn', qty: 3, price: 50000, vat_line: 10 }];
  const q1 = (await G('save', { table: 'quotes', rec: { project_id: pA.id, vat_pct: 10 }, items: L })).quote, q2 = (await G('save', { table: 'quotes', rec: { project_id: pB.id, vat_pct: 10 }, items: L })).quote;
  const hd = (await G('save', { table: 'docs', rec: { type: 'HD', project_id: pA.id, vat_pct: 10, doc_no: '01/HĐ-MẪU', sign_date: await E('today()') }, items: L })).doc; const hi = (await G('get', { table: 'docs', id: hd.id })).items;
  const dl = (await G('save', { table: 'deliveries', rec: { project_id: pA.id, date: await E('today()'), status: 'NHAP' }, items: hi.map(x => ({ doc_id: hd.id, doc_item_id: x.id, name: x.name, unit: x.unit, qty: 1, model: x.model, note: 'Ghi' })) })).delivery;
  await E('MEMO={};reloadLookups()'); await sleep(500);

  console.log('1. Trường hiển thị');
  await go('#/quote/' + q1.id); await edit(); const h0 = await heads();
  T('chưa nhớ gì: cột như bản trước', ['Quy cách / kích thước', 'Model', 'Thương hiệu', 'Xuất xứ', 'VAT %', 'Ghi chú'].every(x => h0.includes(x)) && !h0.includes('Khu vực') && await tx('#btnLeCols') === 'Trường hiển thị', h0);
  await click('#btnLeCols'); T('ngăn có 4 kiểu, 8 trường, 3 nút lưu', await E(`document.querySelectorAll('.lf-p').length===4&&document.querySelectorAll('.lf-r').length===8&&['lfCus','lfAll','lfNow'].every(i=>document.getElementById(i))`));
  T('8 trường hiện đúng tình trạng đang có', await E(`[...document.querySelectorAll('.lf-r')].map(r=>r.querySelector('.on').dataset.v).join('')`) === 'msmsssss');
  await click('.lf-p[data-p=CB]'); T('chọn Cơ bản: chỉ Quy cách, Model luôn hiện', await E(`[...document.querySelectorAll('.lf-r')].filter(r=>r.querySelector('.on').dataset.v==='s').map(r=>r.dataset.k).join()`) === 'spec,model');
  await click('#lfCus', 900); let h = await heads();
  T('Nhớ cho khách này: bảng còn cột cơ bản, nút ghi tên kiểu', h.includes('Model') && !h.includes('Thương hiệu') && !h.includes('VAT %') && !h.includes('Ghi chú') && await tx('#btnLeCols') === 'Trường hiển thị: Cơ bản', h);
  T('trường ẩn đang có dữ liệu được ghi ra', /Đang ẩn nhưng có dữ liệu: Thương hiệu \(1 dòng\), Xuất xứ \(1 dòng\), Ghi chú \(1 dòng\)/.test(await tx('#leHidn')), await tx('#leHidn'));
  await save(); const it = (await G('get', { table: 'quotes', id: q1.id })).items[0]; T('lưu lại: dữ liệu trường ẩn còn nguyên', it.brand === 'Hãng Mẫu' && it.note === 'Giao sớm' && it.origin === 'Việt Nam', it);
  await go('#/quote/' + q2.id); T('khách khác không bị đổi', (await heads()).includes('Thương hiệu'));
  await go('#/doc/' + hd.id, 2800); h = await heads(); T('HĐ của khách A theo cùng kiểu', !h.includes('Thương hiệu') && h.includes('Model') && /Cơ bản/.test(await tx('#btnLeCols')), h);
  await go('#/delivery/' + dl.id, 2800); h = await heads(); T('phiếu giao của khách A theo cùng kiểu', h.includes('Model') && !h.includes('Ghi chú'), h);
  await go('#/quote/' + q1.id); await edit(); await click('#btnLeRow'); T('Từng dòng: 5 trường nằm trong mục Thêm', /Thêm 5 trường ít dùng/.test(await tx('#lelnMore')) && !await E(`!!document.getElementById('leln_brand')`), await tx('#lelnMore'));
  await click('#lelnMore'); T('bấm Thêm: ô Thương hiệu hiện, đúng dữ liệu', await E(`document.getElementById('leln_brand').value`) === 'Hãng Mẫu'); await click('#btnLeTbl');
  await click('#btnHidShow'); T('bấm Hiện: các cột có dữ liệu hiện lại, chỉ lần này', (await heads()).includes('Thương hiệu') && await tx('#btnLeCols') === 'Trường hiển thị: Tự chọn' && (await E(`S.customers.find(c=>c.id==='${cA.id}').le_fields.brand`)) === 'm');
  await save(); T('lưu xong vẫn giữ kiểu chọn cho lần này', (await heads()).includes('Thương hiệu')); await go('#/quote/' + q1.id); T('mở lại sau: vẫn giữ cột chọn riêng của văn bản này (bản 219)', (await heads()).includes('Thương hiệu')); await E(`localStorage.removeItem('hato_le_doc')`);

  console.log('2. Dùng chung, khu vực, tên theo khách');
  await go('#/quote/' + q2.id); await edit(); await click('#btnLeCols'); await click('.lf-p[data-p=KV]'); await click('#lfAll', 900);
  T('Dùng cho mọi khách: hiện cột Khu vực', (await heads()).includes('Khu vực') && /Theo khu vực/.test(await tx('#btnLeCols')), await heads());
  await put('table.le tbody [data-k="area"][data-i="0"]', 'Tầng hầm'); await put('table.le tbody [data-k="area"][data-i="1"]', 'Tầng 1'); await E(`document.querySelector('.le-ft button').click()`); await sleep(300); await put('table.le tbody [data-k="name"][data-i="2"]', 'Lăng'); await put('table.le tbody [data-k="area"][data-i="2"]', 'Tầng hầm'); await E(`document.querySelector('table.le tbody [data-k="area"][data-i="2"]').dispatchEvent(new Event('change',{bubbles:true}))`); await sleep(200);
  T('khu rải rác: có nút Gom, kẻ đậm chỗ đổi khu', await E(`!document.getElementById('btnArSort').hidden&&document.querySelectorAll('tr.le-ar1').length===2`));
  await click('#btnArSort'); T('gom: dòng cùng khu đứng cạnh nhau, nút ẩn', await E(`[...document.querySelectorAll('table.le tbody [data-k="area"][data-i]')].map(x=>x.value).join()`) === 'Tầng hầm,Tầng hầm,Tầng 1' && await E(`document.getElementById('btnArSort').hidden`));
  await click('#btnLeCols'); await click('.lf-p[data-p=KH]'); await click('#lfNow'); h = await heads(); T('Theo tên của khách: thêm cột tên theo khách, ô tích theo', h.includes('Tên hàng hóa (theo khách)') && await E(`document.getElementById('ckKh').checked`) && !h.includes('Khu vực'), h);
  T('Khu vực vừa ẩn mà có dữ liệu: ghi ra', /Khu vực \(3 dòng\)/.test(await tx('#leHidn')), await tx('#leHidn'));
  await E(`localStorage.removeItem('hato_le_doc')`); await go('#/quote/' + q1.id); T('khách có kiểu riêng không theo kiểu chung', /Cơ bản/.test(await tx('#btnLeCols')) && !(await heads()).includes('Khu vực'));
  await click('#btnLeCols'); await click('#lfForget', 900); T('Bỏ ghi nhớ: về kiểu chung', /Theo khu vực/.test(await tx('#btnLeCols')), await tx('#btnLeCols'));
  await click('#btnLeCols'); await click('#lfForget', 900); T('bỏ luôn kiểu chung: tự hiện như trước', await tx('#btnLeCols') === 'Trường hiển thị' && (await heads()).includes('Thương hiệu'));

  console.log('3. Báo lỗi tại ô, tạo nhanh');
  await go('#/quote/new'); await save();
  const er = await E(`[...document.querySelectorAll('#view .bad .ferr')].map(x=>x.textContent)`); T('lưu khi trống: 2 dòng lỗi dưới 2 ô', er.join('|') === 'Chọn dự án, hoặc gõ tên để tạo mới|Chọn khách hàng', er);
  T('báo "Còn 2 ô cần sửa", con trỏ ở ô Dự án, danh sách không che lỗi', /Còn 2 ô cần sửa/.test(await toastT()) && await E(`document.activeElement===${fld('Dự án')}.querySelector('.ss-in')&&![...document.querySelectorAll('.cb-list')].some(x=>x.style.display==='block')`), await toastT());
  await E(`(()=>{const i=${fld('Dự án')}.querySelector('.ss-in');i.value='Kho lạnh Mẫu';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  T('gõ tên chưa có: mục tạo mới mang tên vừa gõ', await E(`[...document.querySelectorAll('.cb-act')].filter(x=>x.offsetParent).map(x=>x.textContent).join()`) === '+ Tạo dự án mới “Kho lạnh Mẫu”');
  await E(`${fld('Dự án')}.querySelector('.ss-in').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))`); await sleep(400);
  T('Enter: mở hộp tạo dự án, tên điền sẵn', /Tạo dự án mới/.test(await tx('#modals .mh')) && await E(`document.querySelector('#modals input[type=text]').value`) === 'Kho lạnh Mẫu');
  await click('#btnQuickNew'); T('thiếu khách: báo ngay ô khách trong hộp', await tx('#modals .bad .ferr') === 'Chọn khách hàng', await tx('#modals .ferr'));
  await E(`document.querySelector('#modals .ss-in').click()`); await sleep(200); await E(`[...document.querySelectorAll('#modals .cb-act')][0].dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))`); await sleep(400);
  const M2 = `[...document.querySelectorAll('#modals .ov')].pop()`; await E(`(()=>{const m=${M2},i=m.querySelectorAll('input');i[0].value='Khách Mẫu C';i[1].value='0100000001';i[1].dispatchEvent(new Event('input',{bubbles:true}));m.querySelector('#btnQuickNew').click()})()`); await sleep(300);
  T('MST trùng: báo ở ô MST, ghi khách đang giữ', await E(`${M2}.querySelector('.ferr').textContent`) === 'MST này đã có ở khách Khách Mẫu A');
  await E(`(()=>{const m=${M2},i=m.querySelectorAll('input');i[1].value='';i[1].dispatchEvent(new Event('input',{bubbles:true}));m.querySelector('#btnQuickNew').click()})()`); await sleep(1200);
  T('tạo khách xong: quay lại hộp dự án, khách đã chọn', await E(`document.querySelectorAll('#modals .ov').length===1&&document.querySelector('#modals .ss-in').value`) === 'Khách Mẫu C');
  await click('#btnQuickNew', 1500); T('tạo dự án xong: vẫn ở báo giá, dự án và khách đã điền, hết báo đỏ', await E(`!document.querySelector('#modals .ov')&&location.hash==='#/quote/new'&&/Kho lạnh Mẫu/.test(${fld('Dự án')}.querySelector('.ss-in').value)&&${fld('Khách hàng nhận báo giá')}.querySelector('.ss-in').value==='Khách Mẫu C'&&!document.querySelector('#view .bad')`), await E(`[...document.querySelectorAll('#view .ss-in')].map(x=>x.value)`));
  await E(`document.querySelector('.le-ft button').click()`); await sleep(300); await put('table.le tbody [data-k="name"][data-i="0"]', 'Van'); await save(); T('lưu báo giá được', /#\/quote\/Q/.test(await E('location.hash')), await toastT());
  await go('#/quote/new'); await E(`(()=>{const i=${fld('Dự án')}.querySelector('.ss-in');i.focus();i.value='Kho lạnh Mẫu ';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  await E(`[...document.querySelectorAll('.cb-act')].find(x=>x.offsetParent).dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))`); await sleep(400); await E(`(()=>{const s=document.querySelector('#modals select');s.value=S.customers.find(c=>c.name==='Khách Mẫu C').id;s.dispatchEvent(new Event('change'));document.querySelector('#btnQuickNew').click()})()`); await sleep(900);
  T('trùng tên: hỏi, có nút Dùng', await E(`[...document.querySelectorAll('#dupBox button')].map(b=>b.textContent).join()`) === 'Dùng'); await click('#dupBox button', 900);
  T('bấm Dùng: chọn dự án đã có, không tạo thêm', await E(`!document.querySelector('#modals .ov')&&/Kho lạnh Mẫu/.test(${fld('Dự án')}.querySelector('.ss-in').value)&&S.projects.filter(p=>p.name.trim()==='Kho lạnh Mẫu').length===1`));
  await go('#/doc/new?type=PO'); await save(); T('PO mới: báo ở ô Dự án', (await E(`[...document.querySelectorAll('#view .bad .ferr')].map(x=>x.textContent)`)).includes('Chọn dự án, hoặc gõ tên để tạo mới'), await toastT());
  await go('#/quotes'); await E(`[...document.querySelectorAll('#acts button,#view .bar2 button.pri')].find(b=>/Báo giá/.test(b.textContent)).click()`); await sleep(300); await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>b.textContent==='Tiếp tục').click()`); await sleep(200);
  T('hộp chọn dự án: báo dưới ô, có mục tạo mới', await tx('#modals .ferr') === 'Chọn dự án, hoặc gõ tên để tạo mới' && await E(`document.querySelectorAll('#modals .ss-in').length===2`));

  console.log('4. Màn hình nhỏ');
  for (const [w, hh, m] of [[1024, 768, false], [390, 844, true], [320, 640, true]]) { await dims(w, hh, m); await go('#/quote/' + q1.id); await click('#btnLeCols'); T(w + 'px: ngăn không tràn ngang', await E(`(()=>{const b=document.querySelector('#modals .mb');return b.scrollWidth<=b.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()`), await E(`[document.querySelector('#modals .mb').scrollWidth,document.querySelector('#modals .mb').clientWidth]`)); }
  T('không lỗi JavaScript', await E(`__e.join()`) === '', await E(`__e`));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e.stack || e); process.exit(1); });

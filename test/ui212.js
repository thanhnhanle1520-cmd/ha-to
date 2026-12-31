// Bản 212: hai máy sửa cùng một báo giá → hỏi giữ bản nào; 8 bài bắt buộc: mất mạng sau khi lưu, đóng trình duyệt khi còn chờ gửi, hai phiên cùng sửa,
// Drive từ chối ghi, token hết hạn, JSON sai cấu trúc, khôi phục bản sao lưu cũ (xóa chứng từ đang được tham chiếu: phần dữ liệu ở bl212, giao diện ở đây).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(), URL0 = 'http://127.0.0.1:8765/index.html?local=1'; let pg = await open(c.port, URL0); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), G = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  const UI = (a, p) => E(`new Promise(res=>google.script.run.withSuccessHandler(res).api(${JSON.stringify(a)},${JSON.stringify(p || {})}))`);
  const ready = async () => { for (let i = 0; i < 40; i++) { try { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok && await E(`!!(window.S&&S.user)`)) break; } catch (e) { } await sleep(500); } };
  await ready(); const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await dims(1366, 900);
  const watch = () => E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));1`); await watch();
  const sync = async () => { await E(`HatoStore.syncNow()`); for (let i = 0; i < 40; i++) { await sleep(150); if (await E(`HatoStore.state.phase!=='syncing'`)) break; } };
  const dirty = () => E(`Object.keys(HatoStore.meta().dirty)`), chip = () => E(`document.getElementById('hato-sync').textContent`), logs = () => E(`HatoStore.meta().log.map(x=>x.m).join('\\n')`);
  const drv = n => E(`(async()=>{const D=window.__hatoDrive,l=await D.list(),f=l.filter(x=>x.name==='${n}.json')[0];return f?(await D.read(f.id)):null})()`);
  const go = async (h, w) => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(S.draftCtl)S.draftCtl.clear();location.hash='#/projects'`); await sleep(600); await E(`location.hash=${JSON.stringify(h)}`); await sleep(w || 2200); };
  const tx = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`), has = s => E(`!!document.querySelector(${JSON.stringify(s)})`), click = async (s, w) => { await E(`document.querySelector(${JSON.stringify(s)}).click()`); await sleep(w || 500); };
  const closeAll = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(document.activeElement)document.activeElement.blur();1`);
  const SL = i => `document.querySelectorAll('table.le tbody tr input[aria-label^="SL"]')[${i}]`, setSL = (i, v) => E(`(()=>{const i=${SL(i)};i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.blur()})()`);
  const saveBtn = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click()`); await sleep(1500); };
  /* máy B: sửa thẳng tệp trên Drive, giờ sửa ts; q: {cột: giá trị}, it: {thứ tự dòng: {cột: giá trị}} */
  const mayB = (id, ts, q, it) => E(`(async()=>{const D=window.__hatoDrive,l=await D.list(),rw=async(n,fn)=>{const f=l.filter(x=>x.name===n)[0],p=await D.read(f.id),h=p.rows[0];fn(p,h);await D.write(n,p,f.id)};const ts=${JSON.stringify(ts)};
    const put=(r,h,o)=>{for(let i=0;i<h.length;i++)if(r[i]==null)r[i]='';Object.keys(o).forEach(k=>r[h.indexOf(k)]=o[k]);r[h.indexOf('updated_at')]=ts};
    await rw('QUOTES.json',(p,h)=>p.rows.forEach((r,i)=>{if(i&&r[0]===${JSON.stringify(id)})put(r,h,${JSON.stringify(q)})}));
    await rw('QUOTE_ITEMS.json',(p,h)=>{const o=${JSON.stringify(it || {})};let n=0;p.rows.forEach((r,i)=>{if(i&&r[h.indexOf('quote_id')]===${JSON.stringify(id)}){put(r,h,o[n]||{});n++}})});return 1})()`);
  const qty = async id => (await G('get', { table: 'quotes', id })).items.map(x => x.qty).join();
  const cu = await G('save', { table: 'customers', rec: { name: 'Khách Mẫu A' } }), pj = await G('save', { table: 'projects', rec: { name: 'Nhà máy Mẫu', customer_id: cu.id } });
  const L = [{ name: 'Van cổng DN100', unit: 'Cái', qty: 2, price: 1000000 }, { name: 'Vòi chữa cháy D50', unit: 'Cuộn', qty: 3, price: 500000 }], mk = async () => (await G('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10, note: 'Gốc' }, items: L })).quote;
  const q1 = await mk(), q2 = await mk(), q3 = await mk(); await E(`HatoStore.syncNow()`); await sync(); await sync(); await E('MEMO={};reloadLookups()'); await sleep(500);
  T('ban đầu: đã gửi hết, không có gì phải chọn', (await dirty()).length === 0 && !(await E(`HatoStore.quoteConf.list().length`)), await dirty());

  console.log('1. Hai máy cùng sửa một báo giá (hai phiên)');
  const hold = v => E(`HatoStore.state.conflict=${v};1`);      // tạm dừng đồng bộ trong lúc dựng hai bản, không thì máy này nhận bản máy B trước khi sửa
  const base = async (q, s) => { const g = await G('get', { table: 'quotes', id: q.id }); const r = await G('save', { table: 'quotes', rec: Object.assign({}, g.quote, s.q || {}), items: g.items.map((x, i) => Object.assign({}, x, (s.it || {})[i] || {})) }); return r; };
  await hold(true); await mayB(q1.id, '2099-01-01 09:15:00', { note: 'Máy B' }, { 1: { qty: 8 } }); await base(q1, { it: { 0: { qty: 5 } } }); await hold(false); await sync(); await sleep(900);
  T('mở hộp hỏi, có hai cột Máy này và Máy kia', await has('#qConf') && await E(`[...document.querySelectorAll('.qc thead th')].map(x=>x.textContent).join('|')`) === 'Chỗ khác nhau|Máy này|Máy kia', await tx('#modals'));
  const tb = await E(`[...document.querySelectorAll('.qc tbody tr')].map(r=>[...r.children].map(x=>x.textContent.replace(/\\u00a0/g,' ')).join('|'))`);
  T('so đúng: giờ sửa, tổng tiền, chỗ khác', tb[0].endsWith('09:15 01/01/2099') && tb[1] === 'Tổng tiền (có VAT)|7.150.000 đ|6.600.000 đ' && tb.includes('Ghi chú|Gốc|Máy B') && tb.includes('Van cổng DN100|Số lượng: 5|Số lượng: 2') && tb.includes('Vòi chữa cháy D50|Số lượng: 3|Số lượng: 8'), tb);
  T('đang dùng trọn bản sửa sau (máy kia), không trộn hai bản', await qty(q1.id) === '2,8' && /App đang dùng bản máy kia/.test(await tx('#qConf')), await qty(q1.id));
  T('nút chính là bản sửa sau', await E(`document.getElementById('qcKeepB').classList.contains('pri')&&!document.getElementById('qcKeepA').classList.contains('pri')`));
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>b.textContent==='Để sau').click()`); await sleep(300); await sync(); await sleep(500);
  T('Để sau: không hỏi dồn, góc trên có nút Chọn', !await has('#qConf') && /Chọn bản báo giá/.test(await chip()) && await has('#btnQConf'), await chip());
  await click('#btnQConf', 900); await click('#qcKeepA', 1500); T('Giữ bản máy này: ghi trọn bản đó', await qty(q1.id) === '5,3' && (await G('get', { table: 'quotes', id: q1.id })).quote.note === 'Gốc', await qty(q1.id));
  await sync(); const dq = await drv('QUOTE_ITEMS'); T('Drive nhận bản đã chọn, hết việc phải chọn', dq.rows.filter(r => r[1] === q1.id).map(r => r[dq.rows[0].indexOf('qty')]).join() === '5,3' && !/Chọn bản/.test(await chip()) && !(await dirty()).length, [await chip(), await dirty()]);
  await E(`HatoMigrate.openMenu()`); await sleep(300); await E(`[...document.querySelectorAll('button')].find(b=>/Báo giá sửa ở hai máy/.test(b.textContent)).click()`); await sleep(400);
  T('menu Dữ liệu và đồng bộ có danh sách để xem lại', /đang giữ bản máy này/.test(await tx('#qConfList')), await tx('#qConfList')); await click('#qConfList button', 900); await click('#qcKeepB', 1500);
  T('đổi sang bản kia được, đổi xong đúng nội dung', await qty(q1.id) === '2,8'); await sync(); await sync(); T('đồng bộ xong vẫn đúng bản vừa đổi, không hỏi lại', await qty(q1.id) === '2,8' && !await has('#qConf'));

  console.log('2. Trường hợp không cần hỏi');
  await hold(true); await mayB(q2.id, '2099-01-01 09:20:00', { note: 'B sửa thật' }, { 0: { qty: 7 } }); await base(q2, {}); await hold(false); await sync(); await sleep(600);
  T('máy này chỉ bấm Lưu lại: lấy bản máy kia, không hỏi', !await has('#qConf') && await qty(q2.id) === '7,3');
  await hold(true); await mayB(q2.id, '2099-01-01 09:21:00', { note: 'B' }, {}); await base(q3, { it: { 0: { qty: 4 } } }); await hold(false); await sync(); await sleep(600);
  T('hai máy sửa hai báo giá khác nhau: gộp như cũ, không hỏi', !await has('#qConf') && await qty(q3.id) === '4,3' && (await G('get', { table: 'quotes', id: q2.id })).quote.note === 'B');

  console.log('3. Đang mở báo giá thì máy khác lưu');
  await go('#/quote/' + q3.id); await click('#btnEdit'); await setSL(0, '11'); await mayB(q3.id, '2099-01-01 10:00:00', {}, { 1: { qty: 9 } }); await sync(); await sleep(500);
  T('đang nhập không bị vẽ lại, không bị ngắt', await E(`${SL(0)}.value`) === '11' && !await has('#qConf')); await saveBtn();
  T('bấm Lưu: hỏi trước khi ghi đè', /vừa được sửa ở máy khác/.test(await tx('#modals .mh')) && await qty(q3.id) === '4,9' && /Bản đang nhập/.test(await tx('.qc thead')) && !/Khách nhận/.test(await tx('.qc tbody')), await tx('#modals'));
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>b.textContent==='Sửa tiếp').click()`); await sleep(300); T('Sửa tiếp: nội dung đang nhập còn nguyên', await E(`${SL(0)}.value`) === '11');
  await saveBtn(); await click('#qcKeepA', 1800); T('Lưu bản đang nhập: ghi đúng, về chế độ xem', await qty(q3.id) === '11,3' && await has('#btnEdit'), await qty(q3.id));
  await click('#btnEdit'); await setSL(0, '12'); await saveBtn(); T('lưu lần sau không hỏi nữa', !await has('#qConf') && await qty(q3.id) === '12,3'); await sync();
  await click('#btnEdit'); await setSL(0, '13'); await mayB(q3.id, '2099-01-01 11:00:00', {}, { 1: { qty: 6 } }); await sync(); await saveBtn(); await click('#qcKeepB', 1800);
  T('Lấy bản máy kia: trang hiện bản đó, bản đang nhập vẫn xem lại được', await qty(q3.id) === '12,6' && await E(`HatoStore.quoteConf.list().slice(-1)[0].a.items[0].qty`) == 13 && !await has('#draftHint'), await qty(q3.id));
  await click('#btnEdit', 700); await E(`[...document.querySelectorAll('#qtStatus button')].find(b=>b.dataset.st==='Đã gửi').click()`); await sleep(900); await setSL(0, '14'); await saveBtn(); T('đổi trạng thái rồi lưu trong cùng trang: không hỏi nhầm', !await has('#qConf') && await qty(q3.id) === '14,6', await tx('#modals'));

  console.log('4. Mất mạng ngay sau khi lưu');
  await go('#/projects'); await sync(); await E(`(()=>{const D=window.__hatoDrive;D.__k={list:D.list,write:D.write,read:D.read,readText:D.readText,meta:D.meta};['list','write','read','readText','meta'].forEach(k=>D[k]=()=>Promise.reject(window.__hatoDriveErr(0,'Failed to fetch')));return 1})()`);
  await UI('taskSave', { rec: { title: 'Việc lúc mất mạng', end_date: '2099-12-01' } }); await sync(); await sleep(400);
  T('việc vừa lưu còn trong máy, app nói rõ chưa gửi được', (await dirty()).includes('TASKS') && /Chưa gửi được/.test(await chip()) && (await G('taskList', {})).tasks.some(t => t.title === 'Việc lúc mất mạng'), [await chip(), await dirty()]);
  await E(`Object.assign(window.__hatoDrive,window.__hatoDrive.__k)`); await sync(); T('có mạng lại: gửi đủ lên Drive', !(await dirty()).length && JSON.stringify(await drv('TASKS')).includes('Việc lúc mất mạng'));

  console.log('5. Đóng trình duyệt khi còn chờ gửi');
  await E(`(()=>{const D=window.__hatoDrive;D.write=()=>new Promise(()=>{});return 1})()`); await UI('taskSave', { rec: { title: 'Việc chưa kịp gửi', end_date: '2099-12-01' } }); await sleep(700);
  T('đang chờ gửi', (await dirty()).includes('TASKS')); const tid = (await (await fetch(`http://127.0.0.1:${c.port}/json`)).json()).filter(x => x.type === 'page' && /index\.html/.test(x.url))[0].id;
  await fetch(`http://127.0.0.1:${c.port}/json/close/${tid}`); await sleep(1200); pg = await open(c.port, URL0); await sleep(3500); await ready(); await watch(); await dims(1366, 900);
  T('mở lại: việc còn nguyên', (await G('taskList', {})).tasks.some(t => t.title === 'Việc chưa kịp gửi')); await sync(); await sleep(400); await sync();
  T('mở lại: tự gửi lên Drive', !(await dirty()).length && JSON.stringify(await drv('TASKS')).includes('Việc chưa kịp gửi'), await dirty()); T('danh sách báo giá sửa ở hai máy còn sau khi mở lại', await E(`HatoStore.quoteConf.list().length`) >= 3);

  console.log('6. Drive từ chối ghi, token hết hạn');
  const deny = st => E(`(()=>{const D=window.__hatoDrive;D.__w=D.__w||D.write;D.write=()=>Promise.reject(window.__hatoDriveErr(${st},'${st === 403 ? 'insufficientPermissions' : 'Invalid Credentials'}'));return 1})()`), allow = () => E(`window.__hatoDrive.write=window.__hatoDrive.__w;1`);
  await deny(403); await UI('taskSave', { rec: { title: 'Việc bị từ chối', end_date: '2099-12-01' } }); await sync(); await sleep(500);
  T('Drive từ chối: giữ trong máy, báo chưa gửi được, ghi nhật ký', (await dirty()).includes('TASKS') && /Chưa gửi được/.test(await chip()) && /403|từ chối|quyền/i.test(await logs()), [await chip(), (await logs()).slice(-300)]); await allow(); await sync(); T('Drive nhận lại: gửi đủ', !(await dirty()).length);
  await deny(401); await UI('taskSave', { rec: { title: 'Việc lúc hết hạn', end_date: '2099-12-01' } }); await sync(); await sleep(500);
  T('token hết hạn: giữ trong máy, có nút Đăng nhập', (await dirty()).includes('TASKS') && /Chưa đồng bộ/.test(await chip()) && /Đăng nhập/.test(await chip()), await chip()); await allow(); await E(`[...document.querySelectorAll('#hato-sync button')].find(b=>b.textContent==='Đăng nhập').click()`); await sleep(1500); T('đăng nhập lại: gửi đủ', !(await dirty()).length && JSON.stringify(await drv('TASKS')).includes('Việc lúc hết hạn'), [await chip(), await dirty()]);

  console.log('7. Tệp JSON sai cấu trúc trên Drive');
  const n0 = (await G('list', { table: 'quotes' })).length, good = await drv('QUOTES');
  for (const [nm, js] of [['thiếu danh sách dòng', '{"sai":1}'], ['dòng không phải danh sách', '{"rows":[["id"],"hong"]}']]) {
    await E(`(async()=>{const D=window.__hatoDrive,f=(await D.list()).filter(x=>x.name==='QUOTES.json')[0];await D.write('QUOTES.json',${js},f.id);return 1})()`); await sync(); await sleep(300);
    T(nm + ': giữ dữ liệu máy này, báo tệp lỗi, không ghi đè', (await G('list', { table: 'quotes' })).length === n0 && /Tệp lỗi/.test(await chip()) && JSON.stringify(await drv('QUOTES')) === JSON.stringify(JSON.parse(js)), await chip());
  }
  await E(`HatoStore.useLocal('QUOTES')`); await sync(); T('chọn ghi bản máy này: Drive lành lại', (await drv('QUOTES')).rows.length === good.rows.length && !/Tệp lỗi/.test(await chip()), await chip());

  console.log('8. Khôi phục bản sao lưu cũ');
  await E(`(async()=>{const D=window.__hatoDrive;await HatoStore.backupNow('Mẫu.json');const l=await D.listBackups(),b=l.filter(x=>/Mẫu/.test(x.name))[0],s=await D.read(b.id);
    ['CUSTOMERS','QUOTES','QUOTE_ITEMS'].forEach(n=>{const k={CUSTOMERS:['le_fields','pay_terms'],QUOTES:['plan','site'],QUOTE_ITEMS:['name_kh','area']}[n],h=s.sheets[n][0],ix=k.map(x=>h.indexOf(x));s.sheets[n]=s.sheets[n].map(r=>r.filter((x,i)=>ix.indexOf(i)<0))});['OLD_STATS','DOC_TPLS'].forEach(n=>delete s.sheets[n]);
    await D.backup('HA TO cu.json',s);return 1})()`);
  const q0 = await qty(q3.id); await G('remove', { table: 'quotes', id: q3.id }); await sync(); T('xóa báo giá sau khi sao lưu', !(await A('get', { table: 'quotes', id: q3.id })).ok);
  await E(`(async()=>{const l=await HatoStore.listBackups(),b=l.filter(x=>/HA TO cu/.test(x.name))[0];await HatoStore.restoreBackup(b.id,b.name);return 1})()`); await sync(); await sleep(600);
  T('khôi phục bản cũ thiếu cột, thiếu bảng: báo giá sống lại đủ dòng', await qty(q3.id) === q0, await A('get', { table: 'quotes', id: q3.id }));
  T('có bản sao lưu ngay trước khi khôi phục', await E(`HatoStore.listBackups().then(l=>l.some(x=>/trước khi khôi phục/.test(x.name)))`)); const s9 = await mk(); T('sau khôi phục lập báo giá mới được, mã không trùng', s9.code && ![q1.code, q2.code, q3.code].includes(s9.code), s9);
  T('tệp sao lưu hỏng: từ chối, dữ liệu giữ nguyên', await E(`(async()=>{const D=window.__hatoDrive;await D.backup('hong.json',{a:1});const b=(await HatoStore.listBackups()).filter(x=>/hong/.test(x.name))[0];try{await HatoStore.restoreBackup(b.id,b.name);return 'ok'}catch(e){return e.message}})()`) === 'Tệp sao lưu không đúng cấu trúc.' && await qty(q3.id) === q0);

  console.log('9. Xóa chứng từ đang được tham chiếu, điện thoại');
  const po = (await G('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, vat_pct: 10, doc_no: 'PO-MẪU', sign_date: await E('today()') }, items: L })).doc, di = (await G('get', { table: 'docs', id: po.id })).items;
  await G('save', { table: 'deliveries', rec: { project_id: pj.id, date: await E('today()'), status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: di[0].id, name: di[0].name, unit: 'Cái', qty: 1 }] });
  await E(`safe(call('remove',{table:'docs',id:${JSON.stringify(po.id)}}))`); await sleep(400); T('xóa PO đã có phiếu giao: thông báo nêu lý do, PO còn', /đã có phiếu giao hàng, không xóa được/.test(await E(`[...document.querySelectorAll('.toast')].map(x=>x.textContent).join()`)) && (await A('get', { table: 'docs', id: po.id })).ok);
  await sync(); await dims(390, 844, true); await go('#/quotes'); await hold(true); await mayB(q2.id, '2099-01-02 08:00:00', { note: 'B2' }, { 1: { qty: 20 } }); await base(q2, { it: { 0: { qty: 21 } } }); await hold(false); await sync(); await sleep(1200);
  T('điện thoại: hộp hỏi vừa màn hình, đủ hai nút', await has('#qConf') && await E(`document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('.qc').getBoundingClientRect().right<=innerWidth+1&&['qcKeepA','qcKeepB'].every(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.height>=36&&r.right<=innerWidth})`), await E(`[document.documentElement.scrollWidth,innerWidth,...['qcKeepA','qcKeepB'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.height,r.right]}),document.querySelector('.qc').getBoundingClientRect().right]`));
  T('không có lỗi trong trang', !(await E('__e')).length, await E('__e'));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });

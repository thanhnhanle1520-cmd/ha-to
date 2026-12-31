// Bản 155: cột Khu vực ở bảng dòng hàng BG / HĐ — ẩn khi chưa có khu vực, menu "Cột ▾" bật / tắt; có khu vực thì tự hiện; gợi ý khu vực đã gõ; lưu được;
// file mẫu nhập hàng BG có cột "Khu vực", tiêu đề "Khu vực" nhận đúng vai trò.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const heads = () => E(`[...document.querySelectorAll('table.le thead th')].map(x=>x.textContent.trim())`);
  await E(`localStorage.removeItem('hato_le_hide');1`);

  console.log('— 0. File mẫu + nhận cột');
  T('file mẫu nhập hàng BG có cột "Khu vực" ngay sau STT', await E(`QI_TPL[1]==='Khu vực'`));
  T('tiêu đề "Khu vực" / "Vị trí lắp" nhận vai trò Khu vực; "Hạng mục" vẫn là Tên hàng', await E(`qiGuess('Khu vực')==='area'&&qiGuess('Vị trí lắp')==='area'&&qiGuess('Hạng mục')==='name'`));
  const rows = await E(`(()=>{const g=[['STT','Khu vực','Tên hàng','ĐVT','SL'],['1','Tầng hầm','Đầu phun','Cái','10']];const hi=qiHeaderAt(g);return qiRows(g,qiAutoRoles(g,hi),hi).filter(r=>r.kind==='item')})()`);
  T('dán vùng ô có cột Khu vực → dòng có area', rows.length === 1 && rows[0].area === 'Tầng hầm', rows);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 155' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 155', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Đầu phun TY325', unit: 'Cái', qty: 10, price: 100000 }, { name: 'Bình bột 4kg', unit: 'Bình', qty: 2, price: 300000 }] })).data.quote;

  console.log('— 1. BG chưa có khu vực: cột ẩn, bật ở menu Cột');
  await go('#/quote/' + q.id, 3000); await edit();
  T('chưa có khu vực → không có cột Khu vực', !(await heads()).includes('Khu vực'), await heads());
  await E(`document.getElementById('btnLeCols').click();1`); await sleep(250);
  T('ngăn trường hiển thị có Khu vực', await E(`!!document.querySelector('.lf-r[data-k=area]')`));
  await E(`document.querySelector('.lf-r[data-k=area] [data-v=s]').click();document.getElementById('lfNow').click();1`); await sleep(400);
  T('bật → cột Khu vực đứng trước Tên hàng', await E(`(()=>{const h=[...document.querySelectorAll('table.le thead th')].map(x=>x.textContent.trim());return h.indexOf('Khu vực')>=0&&h.indexOf('Khu vực')<h.indexOf('Tên hàng')})()`), await heads());
  await E(`(()=>{const a=document.querySelectorAll('table.le tbody [data-k="area"]');a[0].value='Tầng hầm';a[0].dispatchEvent(new Event('input',{bubbles:true}));a[1].value='Khối B';a[1].dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await E(`document.querySelector('table.le tbody [data-k="name"]').dispatchEvent(new Event('change',{bubbles:true}));1`);
  await pg.shot(SHOT + '/s155_1_cot_khu_vuc.png');
  await E(`document.querySelector('table.le tbody [data-k="area"]').dispatchEvent(new Event('focus'));1`); await sleep(200);
  T('ô Khu vực có gợi ý (datalist areaList chứa khu vực đã gõ)', await E(`(()=>{const d=document.getElementById('areaList');return !!d&&[...d.options].map(o=>o.value).join('|')})()`), await E(`[...document.querySelectorAll('datalist')].map(d=>d.id+':'+d.options.length).join(',')`));
  await save();
  const qi = (await A('get', { table: 'quotes', id: q.id })).data.items;
  T('lưu BG → khu vực ghi vào từng dòng', qi.map(x => x.area).join('|') === 'Tầng hầm|Khối B', qi.map(x => x.area));
  
  console.log('— 2. Máy khác (chưa chọn gì): chứng từ có khu vực → cột tự hiện');
  await E(`localStorage.removeItem('hato_le_hide');1`);
  await go('#/quote/' + q.id, 3000);
  T('BG có khu vực → cột Khu vực tự hiện (cả khi đang xem)', (await heads()).includes('Khu vực'), await heads());
  await edit();
  await E(`document.getElementById('btnLeCols').click();1`); await sleep(250); await E(`document.querySelector('.lf-r[data-k=area] [data-v=h]').click();document.getElementById('lfNow').click();1`); await sleep(400);
  T('tắt ở menu → ẩn cột, không mất dữ liệu', !(await heads()).includes('Khu vực'));
  await NOPOP(); await E(`localStorage.removeItem('hato_le_hide');1`);

  console.log('— 3. HĐ từ BG mang khu vực, bảng HĐ có cột');
  const cv = (await A('convertQuote', { quote_id: q.id, type: 'HD' })).data.doc;
  await go('#/doc/' + cv.id + '/lines', 3500);
  T('HĐ: cột Khu vực hiện, giá trị theo BG', await E(`(()=>{const a=[...document.querySelectorAll('table.le tbody [data-k="area"]')].map(x=>x.value);return a.join('|')})()`) === 'Tầng hầm|Khối B');
  console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

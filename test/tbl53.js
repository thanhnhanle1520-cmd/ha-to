// Bản 53: danh sách — Excel mọi bảng có ô tìm, nhớ bộ lọc từng trang, lọc nhanh dạng nút có số đếm, dòng "Đang lọc" + Bỏ lọc
// Phần 1 ghi lại hành vi bản 52 cần giữ (PART1=1 chạy được trên bản 52).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const td = await E('today()');
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Coteccons' } })).data;
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Cơ điện Lạnh Sài Gòn' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Bệnh viện Đa khoa Long An', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, sign_date: td, terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: 'Bình CO2 5kg', unit: 'Bình', qty: 30, price: 500000, cost: 300000 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const dl = (st, q, place) => A('save', { table: 'deliveries', rec: { project_id: pj.id, date: td, status: st, place }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: 'Bình', qty: q }], force: true });
  for (const [s, q, p] of [['DA_GIAO', 2, 'KhoAlpha'], ['DA_GIAO', 3, 'KhoBeta'], ['NHAP', 1, 'KhoGamma'], ['HUY', 1, 'KhoDelta']]) { const r = await dl(s, q, p); if (!r.ok) console.log('dl lỗi', r.error); }
  await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Tân Phong' } }); await A('supplierSave', { rec: { name: 'Công ty CP Phòng cháy Đông Á' } });
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(1200);
  await E(`window.__dl=[];XlsxWrite.download=function(n,s){__dl.push({n:n,rows:s[0].rows})};1`);
  const rows = () => E(`[...document.querySelectorAll('#view table.t tbody tr')].filter(t=>!t.querySelector('td.mut')).length`);
  const go = async (h, w) => { await E(`MEMO={};location.hash=${JSON.stringify(h)}`); await sleep(w || 1500); };

  console.log('— 1. Hành vi bản 52 giữ nguyên');
  await go('#/deliveries');
  T('Giao hàng: 4 phiếu', await rows() === 4, await rows());
  await E(`(()=>{const i=document.querySelector('#view .bar2 input[type=search]');i.value='KhoAlpha';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(400);
  T('ô tìm lọc đúng', await rows() === 1, await rows());
  await go('#/customers'); await go('#/deliveries');
  T('quay lại trang (không bấm menu): giữ chữ tìm', await rows() === 1 && await E(`document.querySelector('#view .bar2 input[type=search]').value`) === 'KhoAlpha');
  await E(`(()=>{const i=document.querySelector('#view .bar2 input[type=search]');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(400);
  await go('#/customers');
  await E(`[...document.querySelectorAll('#view .bar2 button')].find(b=>b.textContent==='Excel').click()`); await sleep(300);
  const x1 = await E(`__dl[__dl.length-1]`);
  T('Khách hàng: nút Excel xuất mọi dòng (tiêu đề + 2 khách)', x1 && /^Danh_sach_khach_hang|khach/i.test(x1.n) && x1.rows.length === 3, x1 && [x1.n, x1.rows.length]);
  await go('#/projects');
  T('Dự án: bộ lọc khách hàng vẫn là ô chọn', await E(`[...document.querySelectorAll('#view .bar2 select')].some(s=>s.options[0].text==='Mọi khách hàng')`));
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }

  console.log('— 2. Lọc nhanh dạng nút có số đếm');
  await go('#/deliveries');
  const chips = await E(`[...document.querySelectorAll('#view .fchips button')].map(b=>b.textContent.replace(/\\s+/g,' ').trim())`);
  T('bộ lọc ít lựa chọn → hàng nút: Tất cả 4 · Nháp 1 · Đã giao 2 · Hủy 1', JSON.stringify(chips) === JSON.stringify(['Tất cả 4', 'Nháp 1', 'Đã giao 2', 'Hủy 1']), chips);
  await E(`[...document.querySelectorAll('#view .fchips button')].find(b=>/Đã giao/.test(b.textContent)).click()`); await sleep(300);
  T('bấm "Đã giao" → 2 dòng, nút đang chọn có aria-pressed', await rows() === 2 && await E(`[...document.querySelectorAll('#view .fchips button[aria-pressed=true]')].map(b=>b.textContent).join()`) === 'Đã giao 2', await E(`[...document.querySelectorAll('#view .fchips button[aria-pressed=true]')].map(b=>b.textContent).join()`));
  T('dòng "Đang lọc: Trạng thái: Đã giao" + nút Bỏ lọc', /Đang lọc:\s*Trạng thái: Đã giao/.test(await E(`(document.querySelector('#view .tfnote')||{}).textContent||''`)), await E(`(document.querySelector('#view .tfnote')||{}).textContent||''`));
  await E(`(()=>{const i=document.querySelector('#view .bar2 input[type=search]');i.value='KhoBeta';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(400);
  T('số đếm theo chữ tìm: Tất cả 1 · Đã giao 1', /Tất cả\s*1/.test(await E(`document.querySelector('#view .fchips').textContent`)) && await rows() === 1);
  await pg.shot(SHOT + '/tbl53_loc_nhanh.png');
  await E(`[...document.querySelectorAll('#view .bar2 button')].find(b=>b.textContent==='Excel').click()`); await sleep(300);
  const x2 = await E(`__dl[__dl.length-1]`);
  T('Giao hàng có nút Excel, xuất đúng các dòng đang lọc', x2 && /Giao_hang/.test(x2.n) && x2.rows.length === 2, x2 && [x2.n, x2.rows.length]);

  console.log('— 3. Nhớ bộ lọc');
  await E(`location.reload()`); await sleep(4500);
  await go('#/deliveries');
  T('mở lại app: vẫn lọc "Đã giao", chữ tìm không nhớ', await rows() === 2 && await E(`document.querySelector('#view .bar2 input[type=search]').value`) === '', [await rows()]);
  await E(`document.querySelector('#view .tfnote button').click()`); await sleep(300);
  T('Bỏ lọc → đủ 4 dòng, hết dòng Đang lọc', await rows() === 4 && await E(`!document.querySelector('#view .tfnote')||document.querySelector('#view .tfnote').style.display==='none'`));
  await E(`location.reload()`); await sleep(4500); await go('#/deliveries');
  T('Bỏ lọc cũng xóa phần đã nhớ', await rows() === 4);
  // trang chi tiết dự án dùng chung phần nhớ cho mọi dự án (không phình bộ nhớ theo từng mã)
  const keys = await E(`Object.keys(localStorage).filter(k=>k.indexOf('hatoTbl:')===0)`);
  T('khóa nhớ không chứa mã riêng', keys.every(k => !/P[0-9a-f]{8}/.test(k)), keys);
  // giá trị nhớ không còn trong danh sách → bỏ qua
  await E(`(()=>{const k=Object.keys(localStorage).find(k=>k.indexOf('hatoTbl:')===0)||'hatoTbl:#/deliveries#0';localStorage.setItem('hatoTbl:#/deliveries#0',JSON.stringify({f:{0:'KHONG_CO'}}));return 1})()`);
  await E(`location.reload()`); await sleep(4500); await go('#/deliveries');
  T('giá trị nhớ không còn hợp lệ → bỏ qua, đủ 4 dòng', await rows() === 4, await rows());
  await E(`localStorage.setItem('hatoTbl:#/deliveries#0','{hỏng')`); await E(`location.reload()`); await sleep(4500); await go('#/deliveries');
  T('dữ liệu nhớ hỏng → vẫn mở được trang', await rows() === 4);
  await E(`Storage.prototype.getItem=function(){throw new Error('chặn')};Storage.prototype.setItem=function(){throw new Error('chặn')};1`);
  await go('#/customers'); await go('#/deliveries');
  await E(`[...document.querySelectorAll('#view .fchips button')].find(b=>/Nháp/.test(b.textContent)).click()`); await sleep(300);
  T('trình duyệt chặn bộ nhớ → vẫn lọc được', await rows() === 1);

  console.log('— 4. Excel mọi bảng có ô tìm');
  await E(`window.__dl=[];XlsxWrite.download=function(n,s){__dl.push({n:n,rows:s[0].rows})};1`);
  await go('#/suppliers');
  await E(`[...document.querySelectorAll('#view .bar2 button')].find(b=>b.textContent==='Excel').click()`); await sleep(300);
  const x3 = await E(`__dl[__dl.length-1]`);
  T('Nhà cung cấp: có nút Excel, tên file theo trang, 2 NCC', x3 && /^Nha_cung_cap_/.test(x3.n) && x3.rows.length === 3, x3 && [x3.n, x3.rows.length]);
  T('bảng không bật chọn dòng thì không có cột ô chọn', await E(`!document.querySelector('#view table.t th.ck')`));
  await go('#/projects');
  T('Dự án: có Excel', await E(`[...document.querySelectorAll('#view .bar2 button')].some(b=>b.textContent==='Excel')`));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

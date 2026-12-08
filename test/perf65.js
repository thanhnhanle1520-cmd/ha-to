// Bản 65: đo tốc độ khi dữ liệu lớn dần (không phải test đạt/lỗi — in bảng thời gian). Chạy: SCALES=1,5 node perf65.js
// Mức 1× (ước lượng ~1 năm của Ha To, chưa có số thật): 150 khách, 120 dự án, 400 báo giá × 12 dòng, 150 HĐ/PO × 10 dòng,
// 250 phiếu giao × 6 dòng, 300 khoản thu, 100 đơn mua × 8 dòng, 1.500 mã Bảng giá, 300 công việc.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const SCALES = (process.env.SCALES || '1,5').split(',').map(Number);
const GEN = `(function(k){
  const N = x => Math.round(x * k), now = '2026-12-01T08:00:00', rnd = (i, m) => (i * 7919 + 13) % m;
  const d0 = new Date('2022-01-01T00:00:00').getTime(), dt = i => new Date(d0 + rnd(i, 1700) * 864e5).toISOString().slice(0, 10);
  const names = ['Bình chữa cháy bột ABC', 'Bình CO2', 'Tủ chữa cháy trong nhà', 'Van góc', 'Lăng phun', 'Cuộn vòi', 'Đầu báo khói quang', 'Đầu báo nhiệt', 'Chuông báo cháy', 'Nút ấn khẩn', 'Đầu phun sprinkler', 'Đèn exit', 'Đèn sự cố', 'Trung tâm báo cháy', 'Máy bơm chữa cháy'];
  const sh = ss_(); let cat = sh.getSheetByName('DuLieu_Chung'); if (!cat) cat = sh.insertSheet('DuLieu_Chung');
  const nc = N(1500), cv = [['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái']];
  for (let i = 0; i < nc; i++) cv.push([i + 1, ['Tomoken','Hochiki','Ha To','Yamato','Pentax'][i % 5], names[i % 15].split(' ')[0], names[i % 15] + ' loại ' + i, 'M' + i, 'Cái', 100000 + rnd(i, 50) * 20000, 150000 + rnd(i, 50) * 30000, 'Đang bán']);
  cat.getRange(1, 1, cv.length, cv[0].length).setValues(cv);
  const C = [], P = [], Q = [], QI = [], D = [], DI = [], G = [], GI = [], PAY = [], PU = [], PUI = [], TK = [];
  for (let i = 0; i < N(150); i++) C.push({ id: 'C' + i, code: 'KH' + i, name: 'Công ty TNHH Khách hàng số ' + i, status: 'Hoạt động', created_at: now, updated_at: now });
  const nP = N(120);
  for (let i = 0; i < nP; i++) P.push({ id: 'P' + i, code: 'DA' + i, name: 'Dự án nhà máy số ' + i, customer_id: 'C' + (i % C.length), status: i % 3 ? 'Đang thực hiện' : 'Hoàn thành', created_at: dt(i) + 'T08:00:00', updated_at: now, kind: '', archived: '' });
  const line = (i, j) => ({ code: 'SP' + String((i * 13 + j) % nc + 1).padStart(4, '0'), name: names[(i + j) % 15] + ' loại ' + ((i * 13 + j) % nc), unit: 'Cái', qty: 1 + rnd(i + j, 40), price: 150000 + rnd(i * j + 1, 50) * 30000, cost: 100000 + rnd(i * j + 1, 50) * 20000 });
  for (let i = 0; i < N(400); i++) { Q.push({ id: 'Q' + i, code: 'BG' + i, project_id: 'P' + (i % nP), version: 1, date: dt(i), vat_pct: 10, status: i % 4 ? 'Đã gửi' : 'Không chốt', created_at: now, updated_at: now });
    for (let j = 0; j < 12; j++) QI.push(Object.assign({ id: 'QI' + i + '_' + j, quote_id: 'Q' + i, line_no: j + 1, disc_pct: 0 }, line(i, j))); }
  for (let i = 0; i < N(150); i++) { const pid = 'P' + (i % nP), po = i >= nP; D.push({ id: 'D' + i, code: (po ? 'PO' : 'HD') + i, type: po ? 'PO' : 'HD', project_id: pid, parent_id: po ? 'D' + (i % nP) : '', doc_no: 'SO-' + i, sign_date: dt(i), vat_pct: 10, terms: po ? [] : [{ name: 'Đợt 1', pct: 100, days: 30 }], created_at: now, updated_at: now });
    for (let j = 0; j < 10; j++) DI.push(Object.assign({ id: 'DI' + i + '_' + j, doc_id: 'D' + i, line_no: j + 1, price_offer: 0, ref_item_id: '' }, line(i, j))); }
  for (let i = 0; i < N(250); i++) { const di = i % D.length; G.push({ id: 'G' + i, code: 'GH' + i, project_id: D[di].project_id, date: dt(i), status: i % 5 ? 'DA_GIAO' : 'NHAP', created_at: now, updated_at: now });
    for (let j = 0; j < 6; j++) GI.push({ id: 'GI' + i + '_' + j, delivery_id: 'G' + i, line_no: j + 1, doc_id: D[di].id, doc_item_id: 'DI' + di + '_' + j, code: line(di, j).code, name: line(di, j).name, unit: 'Cái', qty: 1 }); }
  for (let i = 0; i < N(300); i++) PAY.push({ id: 'T' + i, code: 'TT' + i, project_id: D[i % D.length].project_id, doc_id: D[i % D.length].id, kind: 'PHAI_THU', amount: 5000000, date: dt(i), created_at: now });
  for (let i = 0; i < N(100); i++) { PU.push({ id: 'PU' + i, code: 'DM' + i, supplier_id: '', order_date: dt(i), eta: dt(i + 3), vat_pct: 10, status: 'DA_DAT', created_at: now, updated_at: now });
    for (let j = 0; j < 8; j++) { const di = i % D.length; PUI.push(Object.assign({ id: 'PI' + i + '_' + j, purchase_id: 'PU' + i, line_no: j + 1, project_id: D[di].project_id, doc_id: D[di].id, doc_item_id: 'DI' + di + '_' + j }, line(di, j), { price: 120000 })); } }
  for (let i = 0; i < N(300); i++) TK.push({ id: 'K' + i, kind: '', title: 'Việc số ' + i, start_date: dt(i), end_date: dt(i + 2), status: i % 3 ? 'Xong' : 'Chưa làm', created_at: now });
  [['CUSTOMERS', C], ['PROJECTS', P], ['QUOTES', Q], ['QUOTE_ITEMS', QI], ['DOCS', D], ['DOC_ITEMS', DI], ['DELIVERIES', G], ['DELIVERY_ITEMS', GI], ['PAYMENTS', PAY], ['PURCHASES', PU], ['PURCHASE_ITEMS', PUI], ['TASKS', TK]].forEach(x => appendMany_(x[0], x[1]));
  return { khach: C.length, du_an: P.length, bao_gia: Q.length, dong_bg: QI.length, hd_po: D.length, dong_hd: DI.length, phieu_giao: G.length, thu_tien: PAY.length, don_mua: PU.length, bang_gia: nc, cong_viec: TK.length };
})`;
const ACTS = [['Danh sách dự án', 'list', { table: 'projects' }], ['Danh sách báo giá', 'list', { table: 'quotes' }], ['Danh sách HĐ / PO', 'list', { table: 'docs' }],
  ['Mở 1 dự án (projectBundle)', 'projectBundle', { id: 'P0' }], ['Thống kê giao hàng 1 dự án', 'deliveryStats', { project_id: 'P0' }], ['Dashboard (cả năm)', 'dashboard', {}],
  ['Cần xử lý hôm nay', 'todayList', {}], ['Kho: danh sách tồn', 'stockList', {}], ['Bảng giá (trang 1)', 'catalogList', { size: 50 }], ['Tìm nhanh "bình"', 'search', { q: 'bình' }]];
(async () => {
  const out = {};
  for (const k of SCALES) {
    const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
    const E = s => pg.ev(s);
    for (let i = 0; i < 40; i++) { const r0 = await E(`api('list',{table:'customers'})`); if (r0 && r0.ok) break; await sleep(500); }
    const t0 = Date.now(), cnt = await E(`(${GEN})(${k})`); const gen = Date.now() - t0;
    const R = {};
    for (const [lb, a, p] of ACTS) {
      const ms = await E(`(()=>{const t=[];let err='',n=null;for(let i=0;i<4;i++){const s=performance.now();const r=api(${JSON.stringify(a)},${JSON.stringify(p)});t.push(performance.now()-s);if(!r.ok)err=r.error;else n=Array.isArray(r.data)?r.data.length:r.data&&r.data.rows?r.data.rows.length:r.data&&r.data.items?r.data.items.length:null}return {cold:Math.round(t[0]),warm:Math.round(t.slice(1).sort((a,b)=>a-b)[1]),n,err}})()`);
      R[lb] = ms;
    }
    // giao diện: từ lúc đổi trang tới khi vẽ xong
    const ui = async (hash, sel) => E(`new Promise(res=>{MEMO={};const s=performance.now();location.hash=${JSON.stringify(hash)};const iv=setInterval(()=>{if(document.querySelector(${JSON.stringify(sel)})&&!document.querySelector('#view .skel')){clearInterval(iv);res(Math.round(performance.now()-s))}},20);setTimeout(()=>{clearInterval(iv);res(-1)},60000)})`);
    await E(`reloadLookups()`); await sleep(1500);
    R['Giao diện: mở Dashboard'] = { warm: await ui('#/dashboard', '#view .dkpis, #view .kpi') };
    R['Giao diện: mở dự án'] = { warm: await ui('#/project/P0', '#kpibar') };
    R['Giao diện: danh sách báo giá'] = { warm: await ui('#/quotes', '#view tbody tr') };
    const mem = await E(`performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):-1`);
    const size = await E(`Math.round(JSON.stringify(Object.keys(TABLES).map(n=>readTable_(n))).length/1024)`);
    out[k + '×'] = { so_luong: cnt, tao_du_lieu_ms: gen, ram_mb: mem, du_lieu_kb: size, thoi_gian_ms: R, loi: pg.logs };
    c.proc.kill(); await sleep(800);
  }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });

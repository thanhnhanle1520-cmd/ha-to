// Bản 112: phiếu giao NHÁP cũ có dòng HĐ đã được phụ lục điều chỉnh → mở phiếu: tên theo phụ lục, cột Văn bản "HĐ · theo PL", bấm Lưu để giữ.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách PL 112' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch Sonasea', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-01', vat_pct: 10 }, items: [{ name: 'Tủ trong nhà 1200*1200*400 mm', unit: 'Cái', qty: 13, price: 2000000 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-12', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: 'Cái', qty: 13 }] })).data.delivery;
  // phụ lục ghi thẳng bảng (như dữ liệu trước bản 112: phiếu nháp còn tên cũ)
  await E(`(()=>{RT={};var pl={id:newId_('D'),code:'PL2611-002',type:'PLHD',project_id:${JSON.stringify(pj.id)},customer_id:${JSON.stringify(cu.id)},parent_id:${JSON.stringify(hd.id)},sign_date:'2026-11-26',vat_pct:10,status:'DA_KY',created_at:now_()};upsert_('DOCS',pl);appendMany_('DOC_ITEMS',[{id:newId_('DI'),doc_id:pl.id,line_no:1,ref_item_id:${JSON.stringify(it.id)},name:'Tủ trong nhà 1000x500x200 mm',unit:'Cái',qty:13,price:1800000}]);return 1})()`);
  T('giả lập: phiếu nháp còn tên cũ', (await A('get', { table: 'deliveries', id: dl.id })).data.items[0].name === 'Tủ trong nhà 1200*1200*400 mm');
  await E(`MEMO={};location.hash='#/delivery/${dl.id}'`);
  let ts = [];
  for (let i = 0; i < 16; i++) { await sleep(300); ts = ts.concat(await E(`[...document.querySelectorAll('#toasts > *')].map(x=>x.textContent)`)); if (ts.some(t => /theo PL2611-002/.test(t))) break; }
  await sleep(500);
  const row = await E(`(()=>{const t=document.querySelector('table.le tbody tr');if(!t)return null;const n=t.querySelector('[data-k="name"]');return {name:n?n.value:'',txt:t.textContent}})()`);
  T('mở phiếu: dòng lấy tên theo phụ lục', row && row.name === 'Tủ trong nhà 1000x500x200 mm', row);
  T('cột Văn bản ghi "… · theo PL2611-002"', row && new RegExp(hd.code + ' · theo PL2611-002').test(row.txt), row && row.txt.slice(0, 120));
  T('thông báo "Đã cập nhật tên 1 dòng theo PL2611-002 — bấm Lưu để giữ"', ts.some(t => /Đã cập nhật tên 1 dòng theo PL2611-002 — bấm (Sửa rồi )?Lưu để giữ/.test(t)), ts);
  await pg.shot(SHOT + '/s112_1_phieu_nhap_theo_pl.png');
  const pick = await E(`(()=>{const s=[...document.querySelectorAll('.pickbar select')][0];return s?[...s.options].map(o=>o.textContent):null})()`);
  T('ô "Lấy hàng còn lại từ" vẫn ghi mã văn bản gọn', pick && pick.some(x => x === hd.code), pick);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

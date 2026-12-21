// Bản 164: bảng "Lấy hàng còn lại" của phiếu giao — dòng tủ có ô chọn Cả tủ / Thân / Cánh; hàng khác không có. Thêm gắn đúng phần, không gộp thân vào cánh.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Đầu tư Minh Long' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Long', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '01/2026/HĐ-ML', sign_date: '2026-12-01', vat_pct: 10 }, items: [
    { name: 'Tủ chữa cháy âm tường', unit: 'Cái', qty: 10, price: 2000000 }, { name: 'Bình bột MFZL4', unit: 'Bình', qty: 20, price: 200000 }, { name: 'Lăng phun D50', unit: 'Cái', qty: 10, price: 150000 }] })).data.doc;
  const tu = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-10', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: tu.id, name: tu.name, unit: 'Cái', qty: 6, part: 'THAN' }] });

  await go('#/delivery/new?project=' + pj.id, 3500);
  await E(`(()=>{const s=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>/01\\/2026/.test(o.text)));s.value=${JSON.stringify(hd.id)};s.dispatchEvent(new Event('change'));})()`); await sleep(500);
  const rows = await E(`[...document.querySelectorAll('#dlPick tbody tr')].map(r=>({t:r.cells[0].textContent,sel:!!r.querySelector('select.dl-part'),v:(r.querySelector('select.dl-part')||{}).value,done:r.cells[4].textContent,left:r.cells[5].textContent,q:r.querySelector('input').value}))`);
  T('3 dòng: chỉ dòng tủ có ô chọn phần', rows.length === 3 && rows[0].sel && !rows[1].sel && !rows[2].sel, rows);
  T('mặc định Cả tủ: còn 4 (thân 6 đã giao), giao đợt này 4', rows[0].v === '' && /^4$/.test(rows[0].left) && rows[0].q === '4', rows[0]);
  T('bình, lăng giữ như cũ: còn 20 / 10', rows[1].left === '20' && rows[2].left === '10', rows);
  const setP = v => E(`(()=>{const s=document.querySelector('#dlPick select.dl-part');s.value='${v}';s.dispatchEvent(new Event('change'));const r=s.closest('tr');return {done:r.cells[4].textContent,left:r.cells[5].textContent,q:r.querySelector('input').value}})()`);
  let x = await setP('THAN'); T('chọn Thân: đã giao "thân 6", còn "thân 4"', x.done === 'thân 6' && x.left === 'thân 4' && x.q === '4', x);
  x = await setP('CANH'); T('chọn Cánh: đã giao "cánh 0", còn "cánh 10" (không chờ thân đủ)', x.done === 'cánh 0' && x.left === 'cánh 10' && x.q === '10', x);
  await E(`document.querySelector('#dlPick tbody tr .btnAddPart').click()`); await sleep(400);
  await setP('THAN'); await E(`document.querySelector('#dlPick tbody tr .btnAddPart').click()`); await sleep(400);
  const ln = await E(`[...document.querySelectorAll('table.le tbody tr')].map(r=>({n:r.querySelector('[data-k="name"]').value,q:r.querySelector('[data-k="qty"]').value,p:(r.querySelector('select[data-k="part"]')||{}).value}))`);
  T('phiếu có 2 dòng riêng: "Cánh tủ …" 10 phần Cánh và tên theo HĐ 4 phần Thân (không gộp)', ln.length === 2 && ln[0].n === 'Cánh tủ chữa cháy âm tường' && ln[0].q === '10' && ln[0].p === 'CANH' && ln[1].n === 'Tủ chữa cháy âm tường' && ln[1].q === '4' && ln[1].p === 'THAN', ln);
  await setP('CANH'); await E(`document.querySelector('#dlPick select.dl-part').closest('tr').querySelector('input').value='2';document.querySelector('#dlPick tbody tr .btnAddPart').click()`); await sleep(400);
  const q0 = await E(`document.querySelector('table.le tbody tr [data-k="qty"]').value`);
  T('thêm cánh lần nữa → cộng vào dòng cánh (12)', q0 === '12', q0);
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))`); await sleep(300);
  T('Ctrl+Z → lại 10', await E(`document.querySelector('table.le tbody tr [data-k="qty"]').value`) === '10');
  await setP('CANH'); await E(`document.getElementById('dlPick').scrollIntoView({block:'start'})`); await sleep(200);
  await pg.shot(SHOT + '/s164_1_chon_than_canh.png');
  await E(`if(S.draftCtl){S.draftCtl.clear();S.draftCtl=null}1`);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

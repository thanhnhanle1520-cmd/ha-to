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
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(r=>r.querySelector('[data-k="name"]')).map(r=>({n:r.querySelector('[data-k="name"]').value,q:r.querySelector('[data-k="qty"]').value,p:(r.querySelector('select[data-k="part"]')||{}).value,left:r.querySelector('.le-left').textContent}))`);
  await E(`document.getElementById('btnDlAll').click();1`); await sleep(400);      // bản 214: SL để trống, bấm điền hết
  let r = await rows();      // bản 188: chỉ còn 1 HĐ → hàng còn lại vào thẳng phiếu
  T('3 dòng vào thẳng phiếu: chỉ dòng tủ có ô chọn phần', r.length === 3 && r[0].p === '' && r[1].p === undefined && r[2].p === undefined, r);
  T('mặc định Cả tủ: còn 4 (thân 6 đã giao), giao đợt này 4', r[0].left === '4' && r[0].q === '4', r[0]);
  T('bình, lăng: còn 20 / 10', r[1].left === '20' && r[1].q === '20' && r[2].left === '10', r);
  const setP = async v => { await E(`(()=>{const s=document.querySelector('table.le select[data-k="part"]');s.value='${v}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(250); return (await rows())[0]; };
  let x = await setP('THAN'); T('chọn Thân: còn thân 4', x.left === '4' && x.n === 'Tủ chữa cháy âm tường', x);
  x = await setP('CANH'); T('chọn Cánh: còn cánh 10 (không chờ thân đủ), tên "Cánh tủ …"', x.left === '10' && x.n === 'Cánh tủ chữa cháy âm tường', x);
  x = await setP('');
  T('gợi ý thêm 6 cánh còn nợ của đợt trước', /Thêm 6 cánh còn nợ/.test(await E(`document.querySelector('#btnDlCanh').textContent`)));
  await E(`document.querySelector('#btnDlCanh').click()`); await sleep(400); r = await rows();
  T('bấm → thêm dòng riêng "Cánh tủ …" 6, dòng Cả tủ giữ 4 (không gộp)', r.length === 4 && r[0].q === '4' && r[0].p === '' && r[3].p === 'CANH' && r[3].q === '6' && r[3].n === 'Cánh tủ chữa cháy âm tường', r);
  await E(`document.activeElement&&document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))`); await sleep(300);
  T('Ctrl+Z → lại 3 dòng', (await rows()).length === 3);
  await E(`document.querySelector('#btnDlCanh').click()`); await sleep(300); await E(`document.getElementById('dlPick').scrollIntoView({block:'start'})`); await sleep(200);
  await pg.shot(SHOT + '/s164_1_chon_than_canh.png');
  await E(`if(S.draftCtl){S.draftCtl.clear();S.draftCtl=null}1`);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

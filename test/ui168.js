// Bản 168: (1) tab Hồ sơ giao hàng của HĐ hiện cả đợt giao theo PO thuộc HĐ (nhãn "theo <số PO>");
// (2) cột Quy cách: chứng từ có quy cách luôn hiện cột; nút "+ Cột Quy cách" ghi nhớ (trước chỉ hiện tạm, lưu xong lại ẩn).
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
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const heads = () => E(`[...document.querySelectorAll('table.le thead th')].map(t=>t.textContent).join('|')`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty 168' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 168', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);

  console.log('— 1. HĐ thấy đợt giao theo PO');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-30', doc_no: 'HĐ 168' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 1000000 }] })).data.doc;
  const hi = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', parent_id: hd.id, project_id: pj.id, customer_id: cu.id, doc_no: 'APEC-S3-FP-010', sign_date: '2026-08-05' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 1000000, ref_item_id: hi[0].id }] })).data.doc;
  const pi = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-08-06', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: pi[0].id, name: 'Tủ chữa cháy', unit: 'Cái', qty: 10 }] })).data.delivery;
  await go('#/doc/' + hd.id + '/giao', 3500);
  T('tab HĐ: nhãn vàng "Thiếu … 1 đợt" (bản 190), % xem ở báo cáo', /Thiếu .+ 1 đợt/.test(await E(`document.querySelector('#docTabs .dtab[data-k="giao"]').textContent`)), await E(`document.querySelector('#docTabs .dtab[data-k="giao"]').textContent`));
  T('có BBGH của phiếu giao theo PO', await E(`[...document.querySelectorAll('#docDeliv tbody tr')].some(r=>r.textContent.includes('BBGH')&&r.textContent.includes(${JSON.stringify(dl.code)}))`));
  T('nhãn "theo APEC-S3-FP-010"', await E(`(document.querySelector('#docDeliv .dl-via')||{}).textContent`) === 'theo APEC-S3-FP-010');
  T('không còn chữ "Chưa có đợt giao nào"', !(await E(`document.getElementById('docDeliv').textContent.includes('Chưa có đợt giao nào')`)));
  await pg.shot(SHOT + '/s168_1_hd_thay_bbgh_po.png');

  console.log('— 2. Cột Quy cách');
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Hộp đựng phương tiện', unit: 'Cái', qty: 2, price: 100 }] })).data.quote;
  await E(`localStorage.setItem('hato_le_hide',JSON.stringify({spec:true}))`); await go('#/quotes', 1500); await go('#/quote/' + q.id, 3000);
  await edit();
  T('máy nhớ ẩn + BG chưa có quy cách → cột ẩn, có nút "+ Cột Quy cách"', !/Quy cách/.test(await heads()) && await E(`!!document.getElementById('btnShowSpec')`));
  await E(`document.getElementById('btnShowSpec').click()`); await sleep(300);
  T('bấm "+ Cột Quy cách" → hiện cột, máy ghi nhớ hiện', /Quy cách/.test(await heads()) && await E(`JSON.parse(localStorage.getItem('hato_le_hide')).spec===false`));
  await E(`(()=>{const i=document.querySelector('table.le tbody [data-k="spec"]');i.value='H1500 x W800 x D250 (mm)';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await save();
  T('lưu: quy cách vào dữ liệu', (await A('get', { table: 'quotes', id: q.id })).data.items[0].spec === 'H1500 x W800 x D250 (mm)');
  await go('#/quotes', 1500); await go('#/quote/' + q.id, 3000);
  T('mở lại (chế độ xem): cột Quy cách vẫn hiện, có chữ', /Quy cách/.test(await heads()) && await E(`document.querySelector('table.le tbody [data-k="spec"]').value`) === 'H1500 x W800 x D250 (mm)');
  await pg.shot(SHOT + '/s168_2_quy_cach_sau_luu.png');
  await E(`localStorage.setItem('hato_le_hide',JSON.stringify({spec:true}))`); await go('#/quotes', 1500); await go('#/quote/' + q.id, 3000);
  T('máy còn nhớ "ẩn" (bản cũ) nhưng BG có quy cách → vẫn hiện cột', /Quy cách/.test(await heads()));
  await A('save', { table: 'docs', rec: Object.assign({}, hd), items: [Object.assign({}, hi[0], { spec: 'H1500 x W800' })] });
  await go('#/doc/' + hd.id + '/lines', 3500);
  T('HĐ có quy cách → cột hiện (cùng quy tắc)', /Quy cách/.test(await heads()), await heads());

  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

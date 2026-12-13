// Bản 116: dán số từ Excel dạng "500,000" (dấu phẩy nghìn) vào cột Đơn giá / SL không mất "000"; gõ "150.000" vẫn đúng.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Sonasea', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>{const g=k=>{const i=t.querySelector('[data-k="'+k+'"]');return i?i.value:null};return {name:g('name'),qty:g('qty'),price:g('price')}})`);
  const pasteOn = (sel, t) => E(`(()=>{const el=${sel};const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(t)});const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true});el.dispatchEvent(ev);return ev.defaultPrevented})()`);
  const cell = (i, k) => `document.querySelector('table.le tbody [data-k="${k}"][data-i="${i}"]')`;
  await E(`MEMO={};location.hash='#/quote/new?project=${pj.id}'`); await sleep(1500);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click()`); await sleep(200);
  await pasteOn(cell(0, 'name'), 'Tủ chữa cháy\nCuộn vòi D50\nLăng phun D50\n'); await sleep(300);
  await pasteOn(cell(0, 'price'), '500,000\n150,000\n1,500,000\n'); await sleep(300);
  let L = await rows();
  T('dán cột Đơn giá Excel "500,000 / 150,000 / 1,500,000" → 500.000 / 150.000 / 1.500.000', L.map(x => x.price).join('|') === '500.000|150.000|1.500.000', L.map(x => x.price));
  await pasteOn(cell(0, 'qty'), '2,000\n12,5\n3\n'); await sleep(300); L = await rows();
  T('dán cột SL "2,000 / 12,5 / 3" → 2000 / 12,5 / 3', L.map(x => x.qty).join('|') === '2000|12.5|3', L.map(x => x.qty));
  await E(`(()=>{const i=${cell(1, 'price')};i.focus();i.value='250,000';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur();return 1})()`); await sleep(200);
  L = await rows();
  T('gõ tay "250,000" vào ô Đơn giá → 250.000', L[1].price === '250.000', L[1].price);
  T('Thành tiền đúng (2.000×500.000 + 12,5×250.000 + 3×1.500.000)', /1\.007\.625\.000/.test(await E(`document.querySelector('table.le tfoot').textContent`)), await E(`document.querySelector('table.le tfoot tr').textContent`));
  await E(`document.querySelector('table.le').scrollIntoView({block:'center'});1`); await sleep(200);
  await pg.shot(SHOT + '/s116_1_dan_so_excel.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

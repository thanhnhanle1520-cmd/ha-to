// Bản 194: phiếu giao gộp hàng giống nhau trên màn hình; cặp gần giống hỏi Gộp / Để riêng; báo cáo giao hàng gộp, tách được
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = async (a, p) => { const r = await E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`); return r && r.ok ? r.data : { ERR: r }; }, shot = f => pg.shot(SHOT + '/' + f);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && !r0.ERR) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 2, mobile: false });
  const cu = await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Mẫu' } }), pj = await A('save', { table: 'projects', rec: { name: 'Khu đô thị mẫu CH-04', customer_id: cu.id } });
  const po = async (no, items) => (await A('save', { table: 'docs', hd2: 'new', rec: { type: 'PO', project_id: pj.id, doc_no: no, sign_date: '2026-12-01', vat_pct: 10, ext: { po_kind: 'own' } }, items })).doc;
  const L = (name, qty, x) => Object.assign({ name, unit: 'Cái', qty, price: 100000 }, x);
  const a = await po('PO.01', [L('Đầu phun Sprinkler hướng lên K5.6, 68 độ', 300), L('Đầu phun hướng xuống K5.6, DN15, 93oC', 100)]), b = await po('PO.02', [L('Đầu phun sprinkler hướng lên K5.6 68 độ', 60), L('Đầu phun Sprinkler hướng lên K5.6, 68 độ', 40), L('Đầu phun hướng xuống K5.6, DN15, 93°', 20)]);
  await E(`MEMO={};reloadLookups()`); await sleep(500); await E(`location.hash='#/delivery/new?project=${pj.id}'`); await sleep(2800);
  for (const d of [a, b]) { await E(`(()=>{const s=document.querySelector('.dl-sug[data-doc="${d.id}"]');if(s){s.click();return}document.querySelector('#btnDlDoc').click()})()`); await sleep(400); if (!(await E(`!!document.querySelector('.dl-chip[data-doc="${d.id}"]')`))) { await E(`document.querySelector('.qp-i[data-v="${d.id}"]').click()`); await sleep(500); } }
  const mx = () => E(`[...document.querySelectorAll('.mx tbody tr')].map(tr=>[...tr.cells].map(c=>{const i=c.querySelector('.mx-c input');return i?i.value+c.textContent.trim():c.textContent.trim()}))`);
  await E(`document.querySelector('#btnDlAll').click();1`); await sleep(400);      // bản 214: SL để trống, bấm điền hết
  let R = await mx(); T('hướng lên về 1 hàng: PO.01 300, PO.02 100 (60 + 40), tổng 400', R.length === 3 && R[0].some(x => /^300\/ 300/.test(x)) && R[0].some(x => /^100\/ 100/.test(x)) && R[0].includes('400'), R);
  await shot('s194_1_phieu.png');
  const setC = async v => { await E(`(()=>{const i=document.querySelectorAll('.mx tbody tr')[0].querySelectorAll('.mx-c input')[1];i.value=${v};i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(300); return E(`S.draftCtl.get?JSON.stringify(1):1`); };
  await setC(70); R = await mx(); T('sửa ô gộp còn 70 → tổng 370', R[0].includes('370'), R[0]);
  T('chia lần lượt: dòng 60 đủ, dòng 40 còn 10', await E(`(()=>{document.querySelector('#dlView button[data-v=DONG]').click();return 1})()`) && (await sleep(400), await E(`[...document.querySelectorAll('.le tbody [data-k=qty]')].map(x=>x.value).join()`)) === '300,100,60,10,20', await E(`[...document.querySelectorAll('.le tbody [data-k=qty]')].map(x=>x.value).join()`));
  await E(`document.querySelector('#dlView button[data-v=COT]').click()`); await sleep(300);
  const nt = await E(`(document.querySelector('#dlNear')||{}).textContent||''`); T('hỏi 1 cặp gần giống 93oC / 93°', /Có 1 cặp dòng gần giống nhau, chưa gộp/.test(nt) && /93oC/.test(nt) && /93°/.test(nt), nt);
  await E(`[...document.querySelectorAll('#dlNear button')].find(b=>b.textContent==='Gộp').click()`); await sleep(400);
  R = await mx(); T('bấm Gộp → còn 2 hàng, 100 + 20 = 120', R.length === 2 && R[1].includes('120'), R); T('có nút tách lại', /Tách lại 1 cặp/.test(await E(`document.querySelector('#dlNear').textContent`)));
  await E(`document.querySelector('#dlNear button').click()`); await sleep(300); T('tách lại → 3 hàng, hỏi lại', (await mx()).length === 3 && /Có 1 cặp/.test(await E(`document.querySelector('#dlNear').textContent`)));
  await E(`[...document.querySelectorAll('#dlNear button')].find(b=>b.textContent==='Để riêng').click()`); await sleep(300); T('Để riêng → không hỏi nữa', (await mx()).length === 3 && !(await E(`!!document.querySelector('#dlNear')`)));
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^Lưu/.test(b.textContent.trim())).click()`); await sleep(2500);
  const ds = await A('list', { table: 'deliveries', project_id: pj.id }), dl = await A('get', { table: 'deliveries', id: (ds[0] || {}).id });
  T('lưu 5 dòng riêng từng PO + lựa chọn Để riêng', dl.items && dl.items.length === 5 && (dl.delivery.po_cols.g || [])[0] && dl.delivery.po_cols.g[0][2] === 'R', dl.delivery && dl.delivery.po_cols);
  await E(`location.hash='#/delivery/${dl.delivery.id}'`); await sleep(2500); T('mở lại xem: vẫn gộp 3 hàng, không hỏi', (await mx()).length === 3 && !(await E(`!!document.querySelector('#dlNear')`)), await mx());
  console.log('— Báo cáo giao hàng của PO.02'); await E(`location.hash='#/doc/${b.id}'`); await sleep(2000);
  await E(`document.querySelector('#pjTabs a[data-step=delivery]').click()`); await sleep(3000);      // bản 207: báo cáo giao nằm ở bước Giao hàng
  const rows = () => E(`document.querySelectorAll('#repDelivT tbody tr').length`); T('bảng gộp 3 dòng còn 2', await rows() === 2, await rows()); await shot('s194_2_bao_cao.png');
  await E(`document.querySelector('#repSplit').click()`); await sleep(300); T('bật "Tách 2 dòng giống nhau" → 3 dòng', await rows() === 3 && /Tách 2 dòng giống nhau/.test(await E(`document.querySelector('#repSplit').parentNode.textContent`)), await rows());
  await E(`document.querySelector('#repSplit').click()`); await sleep(200); await E(`document.querySelector('#repDelivT tbody .btnSkip').click()`); await sleep(300); T('bấm Không giao ở dòng gộp → tự tách để chọn đúng dòng', await rows() === 3);
  T('không có lỗi console', pg.logs.length === 0, pg.logs.slice(0, 3));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

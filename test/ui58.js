// Bản 58, giao diện: Báo cáo dự án (nút trang dự án, chọn nhiều ở danh sách). Báo cáo báo giá: ui200.js
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2400); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  const typ = (sel, v) => E(`(()=>{const i=document.querySelector(${JSON.stringify(sel)});i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  const btn = (label, root) => E(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify((root || '#modals') + ' button')})].reverse().find(b=>b.textContent.trim()===${JSON.stringify(label)});if(b)b.click();return !!b})()`);
  const closeAll = () => E(`document.querySelectorAll('#modals .ov').forEach(o=>o._close&&o._close());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Hòa Bình Minh' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Hòa Bình Minh', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const L = [{ name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 2, cost: 1000000, price: 1300000, coef: 1.3 }, { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 10, cost: 200000, price: 210000, coef: 1.05 },
    { name: 'Van góc DN50', unit: 'Cái', qty: 1, cost: 500000, price: 450000, coef: 0.9 }, { name: 'Công lắp đặt', unit: 'Gói', qty: 1, cost: 0, price: 300000 }];
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: L })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Báo cáo dự án (trang dự án)');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-11-20' }, items: L.slice(0, 2) })).data.doc;
  await A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, amount: 1000000, date: '2026-11-25' } });
  await E(`HatoStore.syncNow()`); await go('#/project/' + pj.id, 2800);
  T('trang dự án có nút "Báo cáo dự án"', await E(`!!document.querySelector('#btnReport')`));
  await E(`document.querySelector('#btnReport').click()`); await sleep(200); await E(`document.getElementById('miReport').click()`); await sleep(1500);
  let fr = await E(`document.querySelector('#bcFrame').srcdoc`);
  T('xem trước: BÁO CÁO DỰ ÁN, tiến độ, doanh số, lãi', /BÁO CÁO DỰ ÁN/.test(fr) && /Tiến độ/.test(fr) && /Doanh số/.test(fr) && /Lãi gộp dự kiến/.test(fr) && /4\.700\.000/.test(fr));
  T('đã thu 1.000.000 trong báo cáo', /1\.000\.000/.test(fr));
  await NOTOAST(); await pg.shot(SHOT + '/ui58_bao_cao_du_an.png');
  await E(`document.querySelector('#bcHide').click()`); await sleep(900);
  fr = await E(`document.querySelector('#bcFrame').srcdoc`);
  T('tick "Ẩn phần lãi" → không còn Giá vốn / Lãi gộp', !/Lãi gộp|Giá vốn/.test(fr) && /Doanh số/.test(fr));
  await btn('Chép tin Zalo'); await sleep(400);
  const zt = await E(`document.querySelector('#msgText').value`);
  T('tin Zalo ẩn lãi: 5–7 dòng, có giá trị ký, không có Lãi', zt.split('\n').length >= 5 && zt.split('\n').length <= 8 && /Giá trị ký: 5\.170\.000đ/.test(zt) && !/Lãi/.test(zt), zt);
  await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(200);
  await E(`window.__lastMail=''`); await btn('Gửi email'); await sleep(200);
  T('email báo cáo: tiêu đề "Báo cáo dự án …"', await E(`/subject=B%C3%A1o%20c%C3%A1o%20d%E1%BB%B1%20%C3%A1n/.test(window.__lastMail)`));
  await closeAll();

  console.log('— 2. Danh sách dự án: chọn nhiều → Báo cáo gộp');
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Tân Phú', customer_id: cu.id } })).data;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await go('#/projects', 2600);
  await E(`[...document.querySelectorAll('#view tbody tr')].filter(t=>/Hòa Bình Minh|Tân Phú/.test(t.textContent)).forEach(t=>{const c=t.querySelector('input[type=checkbox]');c.click();});1`); await sleep(300);
  T('thanh Đã chọn 2 có nút "Báo cáo gộp"', await E(`/Đã chọn 2/.test(document.querySelector('.selbar').textContent) && [...document.querySelectorAll('.selbar button')].some(b=>b.textContent==='Báo cáo gộp')`));
  await E(`[...document.querySelectorAll('.selbar button')].find(b=>b.textContent==='Báo cáo gộp').click()`); await sleep(1800);
  fr = await E(`(document.querySelector('#bcFrame')||{}).srcdoc||''`);
  T('báo cáo gộp 2 dự án trong 1 file', /2 dự án/.test(fr) && /Hòa Bình Minh/.test(fr) && /Tân Phú/.test(fr));
  await closeAll();

  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

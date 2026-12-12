// Bản 109: dự án giao đủ 100% mà còn "Đang thực hiện" (dữ liệu cũ) → mở danh sách dự án là tự chuyển Hoàn thành, có thông báo.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 800, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách GH 109' } })).data;
  const mk = async (nm, full) => {
    const pj = (await A('save', { table: 'projects', rec: { name: nm, customer_id: cu.id, status: 'Đang thực hiện' } })).data;
    const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01' }, items: [{ name: 'Tủ chữa cháy', unit: 'Bộ', qty: 4, price: 1500000 }] })).data.doc;
    const it = (await A('get', { table: 'docs', id: po.id })).data.items[0];
    await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: it.id, name: it.name, unit: 'Bộ', qty: full ? 4 : 2 }] });
    // giả lập dữ liệu trước bản 109: giao đủ nhưng trạng thái vẫn Đang thực hiện
    await E(`(function(){RT={};var pr=readTable_('PROJECTS').filter(function(x){return x.id===${JSON.stringify(pj.id)};})[0];upsert_('PROJECTS',Object.assign({},pr,{status:'Đang thực hiện',status_auto:''}));return 1;})()`);
    return pj;
  };
  const p1 = await mk('Nhà xưởng giao đủ 109', true), p2 = await mk('Nhà xưởng giao nửa 109', false);
  await E(`MEMO={};location.hash='#/tasks'`); await sleep(1200);
  await E(`MEMO={};location.hash='#/projects'`);
  let ts = [];
  for (let i = 0; i < 14; i++) { await sleep(250); ts = ts.concat(await E(`[...document.querySelectorAll('#toasts > *')].map(x=>x.textContent)`)); if (ts.some(t => /Hoàn thành/.test(t))) break; }
  await pg.shot(SHOT + '/s109_1_tu_hoan_thanh.png'); await sleep(1500);
  const rows = await E(`[...document.querySelectorAll('#view table tbody tr')].map(r=>r.textContent)`);
  const r1 = rows.find(t => t.indexOf(p1.code) >= 0) || '', r2 = rows.find(t => t.indexOf(p2.code) >= 0) || '';
  T('dự án giao đủ 100% → hiện Hoàn thành ngay trong danh sách', /Hoàn thành/.test(r1) && !/Đang thực hiện/.test(r1), r1);
  T('dự án giao 50% → giữ Đang thực hiện', /Đang thực hiện/.test(r2), r2);
  T('thông báo "Dự án … → Hoàn thành (đã giao đủ 100%)"', ts.some(t => t.indexOf(p1.code + ' → Hoàn thành') >= 0), ts);
  const sv = (await A('list', { table: 'projects' })).data.find(x => x.id === p1.id);
  T('máy chủ đã lưu Hoàn thành (status_auto 1)', sv && sv.status === 'Hoàn thành' && sv.status_auto === '1', sv && [sv.status, sv.status_auto]);
  await E(`MEMO={};location.hash='#/tasks'`); await sleep(1000);
  await E(`MEMO={};location.hash='#/projects'`); await sleep(2500);
  const ts2 = await E(`[...document.querySelectorAll('#toasts > *')].filter(x=>!x._out).map(x=>x.textContent)`);
  T('mở lại danh sách: không thông báo lặp', !ts2.some(t => t.indexOf(p1.code + ' → Hoàn thành') >= 0) || ts2.length <= 1, ts2);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

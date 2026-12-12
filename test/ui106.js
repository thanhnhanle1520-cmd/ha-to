// Bản 106: sửa ngày chứng từ sang tháng khác → hộp hỏi "Đổi số / Giữ số cũ / Hủy" (dùng chung cho mọi lệnh lưu qua call()).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách GT 106' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án GT 106', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const today = await E(`today_()`), ym = today.slice(2, 4) + today.slice(5, 7);
  const nx = (() => { const [y, m] = today.split('-').map(Number); const d = new Date(Date.UTC(y, m, 3)); return d.toISOString().slice(0, 10); })(), nym = nx.slice(2, 4) + nx.slice(5, 7);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: today, vat_pct: 10 }, items: [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 200000 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: po.id })).data.items[0];
  const mk = async () => (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: today, status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: it.id, name: it.name, unit: 'Bình', qty: 1 }] })).data.delivery;
  const send = (dl) => E(`window.__r='chờ';call('save',${JSON.stringify({ table: 'deliveries', force: true, rec: { id: dl.id, project_id: pj.id, date: nx, status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: it.id, name: it.name, unit: 'Bình', qty: 1 }] })}).then(r=>window.__r=r,e=>window.__r='lỗi: '+e.message);1`);
  const code = async id => (await A('get', { table: 'deliveries', id })).data.delivery.code;

  console.log('— 1. Đổi số');
  const d1 = await mk(); T('phiếu mới theo ngày hôm nay: GH' + ym + '-…', new RegExp('^GH' + ym + '-').test(d1.code), d1.code);
  await send(d1); await sleep(1200);
  const tx = await E(`(document.getElementById('recodeAsk')||{}).textContent||''`);
  T('hiện hộp hỏi: số cũ, tháng mới, lưu ý đã gửi khách', tx.includes(d1.code) && tx.includes(nx.slice(5, 7) + '/' + nx.slice(0, 4)) && /Giữ số cũ/.test(tx), tx);
  T('có 3 nút: Đổi số, Giữ số cũ, Hủy', await E(`!!document.getElementById('btnRecodeYes')&&!!document.getElementById('btnRecodeNo')&&[...document.querySelectorAll('#modals .mf button')].some(b=>b.textContent==='Hủy')`));
  await pg.shot(SHOT + '/s106_1_hoi_doi_so.png');
  T('chưa bấm: chưa lưu', (await E(`window.__r`)) === 'chờ' && (await code(d1.id)) === d1.code);
  await E(`document.getElementById('btnRecodeYes').click();1`); await sleep(1500);
  const r1 = await E(`window.__r`), toasts = await E(`[...document.querySelectorAll('#toasts .toast')].map(t=>t.textContent).join(' | ')`);
  T('bấm Đổi số → lưu, số mới GH' + nym + '-…', r1 && r1.delivery && new RegExp('^GH' + nym + '-').test(await code(d1.id)), [r1, await code(d1.id)]);
  T('thông báo "Đã đổi số … → …"', /Đã đổi số GH\d{4}-\d{3} → GH\d{4}-\d{3}/.test(toasts), toasts);

  console.log('— 2. Giữ số cũ');
  const d2 = await mk(); await send(d2); await sleep(1200);
  await E(`document.getElementById('btnRecodeNo').click();1`); await sleep(1500);
  const g2 = (await A('get', { table: 'deliveries', id: d2.id })).data.delivery;
  T('bấm Giữ số cũ → lưu ngày mới, số cũ', g2.code === d2.code && g2.date === nx, [g2.code, g2.date]);

  console.log('— 3. Hủy');
  const d3 = await mk(); await send(d3); await sleep(1200);
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>b.textContent==='Hủy').click();1`); await sleep(800);
  const g3 = (await A('get', { table: 'deliveries', id: d3.id })).data.delivery;
  T('bấm Hủy → không lưu (ngày, số giữ nguyên), không báo lỗi đỏ', g3.date === today && g3.code === d3.code && /đã hủy/.test(await E(`window.__r`)) && !(await E(`[...document.querySelectorAll('#toasts .toast')].some(t=>/hủy/.test(t.textContent))`)), [g3.date, await E(`window.__r`)]);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

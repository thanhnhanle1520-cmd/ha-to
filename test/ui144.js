// Bản 144: Kế hoạch thu tiền — tích 1 dòng chỉ chọn 1 dòng, chép tin Zalo đúng số khoản đã chọn; tên khoản không lặp "Đợt 1 · Đợt 1".
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(w || 2800); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách chọn dòng 144' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 144', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-30), doc_no: 'HĐ-144',
    terms: [{ kind: 'TU', name: 'Đợt 1', pct: 30, days: 5 }, { kind: '', name: 'Đợt 2', pct: 40, days: 20 }, { kind: '', name: 'Thanh toán phần còn lại', pct: 30, days: 40 }] },
    items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 10000000, vat_line: 8 }] })).data.doc;
  const P = (await A('payPlan', {})).data, mine = P.rows.filter(r => r.doc_id === hd.id);
  T('mỗi khoản có id riêng', mine.length >= 3 && mine.every(r => r.id && r.id === r.key) && new Set(P.rows.map(r => r.id)).size === P.rows.length, mine.map(r => r.id));
  await go('#/payplan', 3500);
  const rowsSel = `[...document.querySelectorAll('#view table.t tbody tr')].filter(r=>r.textContent.includes('HĐ-144'))`;
  const nm = await E(`${rowsSel}.map(r=>r.textContent)`);
  T('không lặp "Đợt 1 · Đợt 1"', nm.length >= 3 && !nm.some(t => /Đợt 1 · Đợt 1/.test(t)) && nm.some(t => /Đợt 3 · Thanh toán phần còn lại/.test(t)), nm);
  await E(`${rowsSel}[0].querySelector('input[type=checkbox]').click();1`); await sleep(400);
  T('tích 1 dòng → chỉ 1 dòng được chọn', await E(`document.querySelectorAll('#view table.t tbody tr.picked').length`) === 1 && await E(`document.querySelectorAll('#view table.t tbody input[type=checkbox]:checked').length`) === 1);
  await E(`window.__cp='';copyText=function(t){window.__cp=t;return Promise.resolve(true)};[...document.querySelectorAll('#view button')].find(b=>/Chép tin Zalo/.test(b.textContent)).click();1`); await sleep(400);
  const cp = await E(`window.__cp`);
  T('chép tin chỉ 1 khoản', /\(1 khoản\)/.test(cp) && (cp.match(/^- /gm) || []).length === 1, cp);
  await pg.shot(SHOT + '/s144_chon_1_dong.png');
  await E(`${rowsSel}[1].querySelector('input[type=checkbox]').click();1`); await sleep(300);
  await E(`window.__cp='';[...document.querySelectorAll('#view button')].find(b=>/Chép tin Zalo/.test(b.textContent)).click();1`); await sleep(400);
  T('tích thêm 1 dòng → chép 2 khoản', /\(2 khoản\)/.test(await E(`window.__cp`)));
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

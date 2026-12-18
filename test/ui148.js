// Bản 148: bỏ "Kế hoạch thu tiền" khỏi menu và bỏ tóm tắt "Kế hoạch thu tuần này" trong Cần xử lý hôm nay (mọi ngày, kể cả thứ Hai)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = n => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  T('menu Kinh doanh không còn "Kế hoạch thu tiền"', await E(`!document.querySelector('#nav a[data-k="payplan"]') && !/Kế hoạch thu tiền/.test(document.getElementById('nav').textContent)`));
  T('menu Kinh doanh vẫn có Quyết toán', await E(`!!document.querySelector('#nav a[data-k="settles"]')`));
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 148' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 148', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-40), doc_no: 'HĐ-148', terms: [{ name: 'Đợt 1', pct: 100, days: 5, base: 'sign', remind: 7 }] }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000, vat_line: 8 }] });
  // giả làm thứ Hai: today_() trả về thứ Hai gần nhất
  const mon = await E(`(()=>{const d=new Date();while(d.getDay()!==1)d.setDate(d.getDate()-1);return d.toISOString().slice(0,10)})()`);
  const TL = (await E(`(()=>{const o=today_;today_=function(){return ${JSON.stringify(mon)}};try{return api('todayList',{})}finally{setTimeout(()=>{today_=o},3000)}})()`)).data.items;
  T('thứ Hai: không có dòng "Kế hoạch thu tuần này"', !TL.some(x => x.kind === 'payweek' || /Kế hoạch thu/.test(x.title)), TL.map(x => x.kind + ':' + x.title));
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

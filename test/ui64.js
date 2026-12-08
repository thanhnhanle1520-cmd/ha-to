// Bản 64 — điện thoại: khung số liệu đầu trang dự án / khách hàng (#kpibar) không dính, 2 cột gọn; máy tính giữ nguyên
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2600); };
  const B = await build(A, n => E(`addD(today(),${n})`));
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  const K = () => E(`(()=>{const k=document.querySelector('#kpibar'),cs=getComputedStyle(k),r=k.getBoundingClientRect(),its=[...k.querySelectorAll(':scope>.i')].map(i=>i.getBoundingClientRect());return {pos:cs.position,disp:cs.display,h:Math.round(r.height),cols:new Set(its.map(x=>Math.round(x.left))).size,over:document.documentElement.scrollWidth>window.innerWidth+1,first:Math.round(its[0].width),w:Math.round(r.width),progFull:(()=>{const p=k.querySelector('.prog');if(!p)return null;const i=p.closest('.i'),sp=i.querySelector('.mut');return i.getBoundingClientRect().width>=r.width-30&&sp.getBoundingClientRect().right<=i.getBoundingClientRect().right+1})()}})()`);
  const scrollDown = () => E(`(()=>{const t=document.querySelector('.tabs');t.scrollIntoView({block:'start'});let p=t.parentElement;while(p&&p!==document.body&&!(p.scrollHeight>p.clientHeight&&/auto|scroll/.test(getComputedStyle(p).overflowY)))p=p.parentElement;const sc=(p&&p!==document.body)?p:document.scrollingElement;sc.scrollTop+=400;return 1})()`);
  const kTop = () => E(`Math.round(document.querySelector('#kpibar').getBoundingClientRect().bottom)`);

  console.log('— 1. Máy tính: giữ như cũ (dính dưới thanh tiêu đề)');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await go('#/project/' + B.pj.id + '/deliveries', 3000);
  let k = await K();
  T('máy tính: #kpibar vẫn sticky, hiện dạng hàng (flex)', k.pos === 'sticky' && k.disp === 'flex', k);

  console.log('— 2. Điện thoại 390px');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/project/' + B.pj.id + '/deliveries', 3000);
  k = await K();
  T('điện thoại: #kpibar không dính (static), 2 cột', k.pos === 'static' && k.disp === 'grid' && k.cols === 2, k);
  T('điện thoại: ô Khách hàng (có link) và ô Giao hàng (thanh tiến độ) chiếm trọn 1 hàng, chữ không đè; khung cao ≤ 320px; không tràn ngang', k.first >= k.w - 30 && k.progFull === true && k.h <= 320 && !k.over, k);
  await pg.shot(SHOT + '/s64_1_dien_thoai_dau_trang.png');
  await scrollDown(); await sleep(400);
  T('cuộn xuống: khung số liệu cuộn đi, không còn che bảng giao hàng', (await kTop()) < 0, await kTop());
  await pg.shot(SHOT + '/s64_2_dien_thoai_cuon.png');
  await go('#/customer/' + B.cu.id, 3000);
  k = await K();
  T('trang khách hàng: cùng cách hiện (static, 2 cột, không tràn)', k.pos === 'static' && k.cols === 2 && !k.over, k);
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });

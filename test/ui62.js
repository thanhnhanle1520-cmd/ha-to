// Bản 62 — logo Ha To ở góc trên menu: thu gọn hiện biểu tượng, mở hiện logo đầy đủ; bấm logo vẫn ghim/thu gọn menu
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`try{localStorage.setItem('navOpen','0')}catch(e){};document.getElementById('nav').classList.remove('open','hover');1`); await sleep(300);
  const st = () => E(`(()=>{const n=document.getElementById('nav'),mk=n.querySelector('.logo img.mk'),fu=n.querySelector('.logo img.full');const v=e=>!!e&&e.offsetWidth>0&&e.complete&&e.naturalWidth>0;return {open:n.classList.contains('open'),mk:v(mk),full:v(fu),mkw:mk?mk.offsetWidth:0,fw:fu?fu.offsetWidth:0,fh:fu?fu.offsetHeight:0,nav:n.offsetWidth,title:n.querySelector('.logo').title,alt:mk&&mk.alt,txt:n.querySelector('.logo').textContent}})()`);
  let s = await st();
  T('menu thu gọn: hiện biểu tượng Ha To, ẩn logo đầy đủ', s.mk && !s.full && s.mkw === 24, s);
  T('không còn chữ "H" / "HA TO ☰" cũ, có alt + title', s.txt === '' && s.alt === 'HA TO' && /Ghim/.test(s.title), s);
  await pg.shot(SHOT + '/ui62_menu_thu_gon.png');
  await E(`document.querySelector('#nav .logo').click()`); await sleep(400);
  s = await st();
  T('bấm logo → ghim menu mở, hiện logo đầy đủ', s.open && s.full && !s.mk && s.fh === 36 && s.fw > 80 && s.fw < s.nav, s);
  await pg.shot(SHOT + '/ui62_menu_mo.png');
  T('màu menu giữ nguyên (nền navy)', await E(`getComputedStyle(document.getElementById('nav')).backgroundColor`) === await E(`(()=>{const d=document.createElement('div');d.style.background='var(--navy)';document.body.appendChild(d);const b=getComputedStyle(d).backgroundColor;d.remove();return b})()`));
  await E(`document.querySelector('#nav .logo').click()`); await sleep(400);
  s = await st(); T('bấm lần nữa → thu gọn, về biểu tượng', !s.open && s.mk && !s.full, s);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(500);
  s = await st(); T('điện thoại: biểu tượng vừa menu 44px', s.mk && s.nav === 44, s);
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });

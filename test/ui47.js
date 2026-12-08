// Bản 47: một bộ màu (biến :root, Js không viết mã màu thẳng); menu trái không đẩy trang khi rê chuột (không animate width); giảm chuyển động giữ đổi màu/mờ
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const fs = require('fs'), path = require('path');
const SHOT = process.env.SHOT_DIR || '/tmp';
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  console.log('— 1. Mã nguồn: một bộ màu');
  const src = path.join(__dirname, '..', 'src'), css = fs.readFileSync(path.join(src, 'Css.html'), 'utf8');
  T('chỉ một khối :root định nghĩa màu', (css.match(/:root\{/g) || []).length === 1, (css.match(/:root\{/g) || []).length);
  // mã màu còn được viết thẳng trong Js: chỉ cho phép #fff/#000, mẫu in (cửa sổ in không có biến CSS), canvas và biểu đồ SVG/Chart.js
  const ALLOW = /^#(fff|000)$/i, left = [];
  fs.readdirSync(src).filter(f => /^Js_.*\.html$/.test(f)).forEach(f => fs.readFileSync(path.join(src, f), 'utf8').split('\n').forEach((l, i) => {
    if (/@page|fillStyle|backgroundColor:|stroke=|fill=|barChart\(|'■'|màu biểu đồ/.test(l)) return;
    (l.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || []).forEach(c => { if (!ALLOW.test(c)) left.push(f + ':' + (i + 1) + ' ' + c); });
  }));
  T('giao diện Js không còn mã màu viết thẳng (dùng var(--…))', left.length === 0, left);

  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  const E = s => pg.ev(s);
  await E(`MEMO={};location.hash='#/tasks'`); await sleep(1500);
  const col = await E(`(()=>{const b=document.createElement('span');b.className='badge b-ok';document.body.append(b);const r=getComputedStyle(b).color;b.remove();return [r,getComputedStyle(document.documentElement).getPropertyValue('--ok').trim()]})()`);
  T('nhãn "xong" lấy màu từ biến --ok (#15803d)', col[0] === 'rgb(21, 128, 61)' && col[1] === '#15803d', col);

  console.log('— 2. Menu trái');
  await E(`(()=>{try{localStorage.setItem('navOpen','0')}catch(e){};document.getElementById('nav').classList.remove('open');return 1})()`); await sleep(200);
  T('menu không animate width', !/width|all/.test(await E(`getComputedStyle(document.getElementById('nav')).transitionProperty`)), await E(`getComputedStyle(document.getElementById('nav')).transitionProperty`));
  const before = await E(`(()=>{const r=document.getElementById('main').getBoundingClientRect();return [Math.round(r.left),Math.round(r.width)]})()`);
  await E(`window.__ls=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.__ls+=e.value})).observe({type:'layout-shift'});1`);
  // trình duyệt thử không báo có chuột (hover:none) nên gắn lớp hover như khi rê chuột thật
  await E(`document.getElementById('nav').classList.add('hover');1`); await sleep(400);
  const hov = await E(`(()=>{const n=document.getElementById('nav'),r=document.getElementById('main').getBoundingClientRect();return {hover:n.classList.contains('hover'),w:Math.round(n.getBoundingClientRect().width),main:[Math.round(r.left),Math.round(r.width)],lb:getComputedStyle(n.querySelector('a .lb')).opacity}})()`);
  T('rê chuột: menu mở rộng 210px, hiện chữ', hov.hover && hov.w === 210 && hov.lb === '1', hov);
  T('rê chuột: nội dung không bị đẩy (menu phủ lên)', JSON.stringify(hov.main) === JSON.stringify(before), { before, hov });
  await pg.shot(SHOT + '/s47_1_menu_re_chuot.png');
  await E(`document.getElementById('nav').classList.remove('hover');1`); await sleep(400);
  // chỉ còn tên nhóm trong menu hiện ra (các mục menu dịch xuống chút), nội dung trang không dịch
  T('mở/đóng menu: dịch chuyển bố cục rất nhỏ (< 0,02, trước là 0,12–0,22)', (await E(`window.__ls`)) < 0.02, await E(`window.__ls`));
  await E(`document.querySelector('#nav .navtg').click()`); await sleep(300);
  T('ghim menu: nội dung lùi sang phải để chừa chỗ', (await E(`Math.round(document.getElementById('main').getBoundingClientRect().left)`)) === 210);
  await E(`document.querySelector('#nav .navtg').click()`); await sleep(300);
  await E(`busy(1)`); await sleep(400);
  const ld = await E(`(()=>{const s=getComputedStyle(document.getElementById('loading'));return [s.transform,s.width,s.transitionProperty]})()`);
  T('thanh đang tải chạy bằng transform (không đổi width)', /matrix\(0\.7/.test(ld[0]) && ld[1] === '1366px' && ld[2] === 'transform', ld);
  await E(`busy(-1)`); await sleep(600);

  console.log('— 3. Điện thoại: mở menu phủ lên nội dung');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await sleep(400);
  const m0 = await E(`Math.round(document.getElementById('main').getBoundingClientRect().width)`);
  await E(`document.querySelector('#nav .navtg').click()`); await sleep(300);
  const m1 = await E(`(()=>({main:Math.round(document.getElementById('main').getBoundingClientRect().width),nav:Math.round(document.getElementById('nav').getBoundingClientRect().width)}))()`);
  T('mở menu trên điện thoại: nội dung giữ nguyên bề rộng ' + m0 + 'px', m1.main === m0 && m1.nav === 190, { m0, m1 });
  await pg.shot(SHOT + '/s47_2_menu_dien_thoai.png');
  await E(`document.querySelector('#nav .navtg').click()`); await sleep(300);

  console.log('— 4. Giảm chuyển động');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  await pg.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await sleep(300);
  const rm = await E(`(()=>{toast('Đã lưu');const t=document.querySelector('#toasts .toast');const b=document.querySelector('button');return {toast:getComputedStyle(t).transitionProperty,btn:getComputedStyle(b).transitionProperty}})()`);
  T('thông báo vẫn hiện dần (opacity), bỏ trượt', /opacity/.test(rm.toast) && !/transform/.test(rm.toast), rm);
  T('nút không phóng to/thu nhỏ khi bấm', !/transform/.test(rm.btn), rm);
  await pg.send('Emulation.setEmulatedMedia', { features: [] });
  console.log('Lỗi console:', JSON.stringify(pg.logs.filter(x => !/favicon/.test(x))));
  console.log(ok + ' đạt, ' + bad + ' lỗi');
  pg.close(); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

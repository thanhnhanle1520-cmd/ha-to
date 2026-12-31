// Bản 216: chữ Geist, giao diện gọn: danh sách một dòng, "Lần trước" chỉ ghi giá, bỏ nền vàng / đỏ cả dòng, nút và ô 28px; bản in giữ font cũ; điện thoại giữ ô to.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), G = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await dims(1440, 900);
  await E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))`);
  const go = async (h, w) => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(S.draftCtl)S.draftCtl.clear();location.hash='#/customers'`); await sleep(600); await E(`location.hash=${JSON.stringify(h)}`); await sleep(w || 2200); };
  const LONG = 'Khu công nghiệp công nghệ cao giai đoạn 2 hạng mục phòng cháy chữa cháy nhà xưởng số 1, nhà xưởng số 2 và khu văn phòng điều hành trung tâm', LK = 'Công ty Trách nhiệm hữu hạn Thương mại Dịch vụ Kỹ thuật Phòng cháy Chữa cháy Mẫu Dài';
  const cu = await G('save', { table: 'customers', rec: { name: 'Công ty Cổ phần Cơ điện Mẫu A' } }), cl = await G('save', { table: 'customers', rec: { name: LK } });
  const pj = await G('save', { table: 'projects', rec: { name: 'Khu chung cư CT-01', customer_id: cu.id } }), pl = await G('save', { table: 'projects', rec: { name: LONG, customer_id: cl.id } });
  const day = n => E(`(()=>{const d=new Date();d.setDate(d.getDate()-${n});return Utilities.formatDate(d,'Asia/Ho_Chi_Minh','yyyy-MM-dd')})()`);
  const it = [{ name: 'Tủ chữa cháy vách tường trong nhà', model: 'TCC-600', unit: 'Bộ', qty: 6, price: 1450000 }], Q = async (p, k, n, st) => (await G('save', { table: 'quotes', rec: { project_id: p.id, customer_id: k.id, vat_pct: 10, status: st, date: await day(n), valid_days: 30 }, items: it })).quote;
  await Q(pj, cu, 1, 'Nháp'); await Q(pj, cu, 15, 'Đã gửi'); await Q(pj, cu, 45, 'Đã gửi'); await Q(pl, cl, 2, 'Nháp'); const q = await Q(pj, cu, 0, 'Nháp');
  await E('MEMO={};reloadLookups()'); await sleep(500);

  console.log('1. Chữ');
  await go('#/quotes'); await E('document.fonts.ready.then(()=>1)');
  T('app dùng Geist kèm app (2 tệp), Inter chưa tải', await E(`getComputedStyle(document.body).fontFamily.replace(/"/g,'').startsWith('Geist')&&[...document.fonts].filter(f=>/Geist/.test(f.family)&&f.status==='loaded').length===2&&![...document.fonts].some(f=>/Inter/.test(f.family)&&f.status==='loaded')`), await E(`[...document.fonts].map(f=>f.family+f.status)`));
  const miss = await E(`(async()=>{const S='ẶặỠỡỮữỸỹỆệĐđƠơƯưẦầẨẩỐốỢợỈỉỤụ',cv=document.createElement('canvas').getContext('2d');await document.fonts.load('40px Geist',S+'A');return [...S].filter(ch=>{cv.font='40px Geist, monospace';const a=cv.measureText(ch).width;cv.font='40px Geist, serif';return a!==cv.measureText(ch).width}).join('')})()`); T('Geist có đủ dấu tiếng Việt, không lấy font khác', miss === '', miss);
  T('bản in, tệp Word giữ font cũ (không có Geist)', await E(`!/Geist/.test(QR_CSS_+PRINT_CSS+FONT_)`));
  T('chạy được khi mất mạng: sw.js lưu sẵn tệp font', /font-geist-latin\.woff2.*font-geist-viet\.woff2/.test(await E(`fetch('sw.js').then(r=>r.text())`)) && await E(`Promise.all(['font-geist-latin.woff2','font-geist-viet.woff2'].map(f=>fetch(f).then(r=>r.ok))).then(a=>a.every(Boolean))`));

  console.log('2. Danh sách một dòng');
  const row = s => E(`(()=>{const t=[...document.querySelectorAll('#view table.t tbody tr')].find(r=>r.textContent.includes(${JSON.stringify(s)}));if(!t)return null;const p=t.querySelector('.pjc-p'),k=t.querySelector('.pjc-k'),a=p.getClientRects()[0],b=k.getClientRects()[0];return {h:t.offsetHeight,same:Math.abs(a.bottom-b.bottom)<4&&b.left>a.right,cut:t.querySelector('.pjc').scrollWidth>t.querySelector('.pjc').clientWidth+1,txt:p.textContent+'|'+k.textContent}})()`);
  let r = await row('CT-01'); T('dự án và khách cùng một dòng, cao ≤ 32', r.same && r.h <= 32 && !r.cut, r);
  r = await row(LONG); T('tên quá dài thì xuống dòng, đủ chữ', r.h > 32 && !r.cut && r.txt.includes(LONG) && r.txt.includes(LK), r);
  const bg = await E(`[...document.querySelectorAll('#view tr.q-warn,#view tr.q-bad')].map(t=>{const g=e=>getComputedStyle(e).backgroundColor;return {c:t.className,td:g(t.children[2]),b:g(t.querySelector('.badge.b-warn,.badge.b-bad')),t:t.querySelector('.badge').textContent}})`);
  T('dòng cần theo dõi nền trắng, chỉ nhãn có màu', bg.length === 2 && bg.every(x => /, 0\)$/.test(x.td) && !/, 0\)$/.test(x.b) && x.b !== 'rgb(255, 255, 255)'), bg);
  for (const [w, h] of [[1366, 768], [1024, 768]]) { await dims(w, h); await sleep(500); T('màn ' + w + ' không tràn ngang trang', await E(`document.documentElement.scrollWidth`) <= w); }
  await dims(1440, 900);
  await go('#/projects'); T('danh sách dự án: tên khách ngắn nằm một dòng', await E(`[...document.querySelectorAll('#view table.t tbody tr')].find(r=>/CT-01/.test(r.textContent)).offsetHeight`) <= 32);

  console.log('3. Bảng dòng hàng');
  await go('#/quote/' + q.id, 3200);
  const ph = () => E(`(()=>{const b=document.querySelector('table.le .phist'),t=b.closest('tr');return {t:b.textContent,l:b.innerText,ti:b.title,ar:b.getAttribute('aria-label'),lines:Math.round((b.offsetHeight-2)/16),h:t.offsetHeight,cut:b.scrollWidth>b.clientWidth+1}})()`);
  let p = await ph(); T('"Lần trước" chỉ ghi giá, ngày ở chú thích', /Lần trước 1\.450\.000$/.test(p.t) && /\d+\/\d+\/\d{4}/.test(p.ti) && /ngày \d+\/\d+\/\d{4}/.test(p.ar), p);
  T('đang xem: "Lần trước" một dòng, dòng hàng cao ≤ 52', p.lines === 1 && p.h <= 52 && !p.cut, p);
  T('chưa sửa: ô mờ nền xám nhạt', await E(`getComputedStyle([...document.querySelectorAll('.fcard .vl-tx')].find(x=>x.offsetParent)).backgroundColor`) === 'rgb(245, 245, 245)');
  await E(`document.getElementById('btnEdit').click()`); await sleep(700); p = await ph(); T('đang sửa màn 1440: vẫn một dòng, cao ≤ 52, không tràn', p.lines === 1 && p.h <= 52 && !p.cut && await E(`(()=>{const w=document.querySelector('table.le').parentNode;return w.scrollWidth<=w.clientWidth+1})()`), p);
  await dims(1920, 1000); await sleep(400); p = await ph(); T('màn rộng ghi đủ "Lần trước"', /^Lần trước/.test(p.l), p); await dims(1440, 900); await sleep(300); p = await ph(); T('màn 1440 ghi gọn "Trước"', /^trước/i.test(p.l), p);
  const hs = await E(`(()=>{const f=[...document.querySelectorAll('.fcard .fg input:not([type=checkbox]):not(.ss-sel):not([type=hidden]),.fcard .fg select:not(.ss-sel)')].filter(x=>x.offsetParent&&x.offsetHeight>8),b=[...document.querySelectorAll('#bar .acts>button')].filter(x=>x.offsetParent);return {f:[...new Set(f.map(x=>x.offsetHeight))],b:[...new Set(b.map(x=>x.offsetHeight))]}})()`);
  T('ô nhập và nút đầu trang cao 28', hs.f.length && hs.f.every(x => x === 28) && hs.b.every(x => x === 28), hs);

  console.log('4. Điện thoại');
  await dims(390, 844, true); await go('#/quote/' + q.id, 3000); await E(`document.getElementById('btnEdit')&&document.getElementById('btnEdit').click()`); await sleep(700);
  const m = await E(`(()=>{const f=[...document.querySelectorAll('.fcard .fg input:not([type=checkbox]):not(.ss-sel):not([type=hidden])')].filter(x=>x.offsetParent&&x.offsetHeight>8);return {min:Math.min(...f.map(x=>x.offsetHeight)),fs:Math.min(...f.map(x=>parseFloat(getComputedStyle(x).fontSize))),w:document.documentElement.scrollWidth}})()`);
  T('ô nhập giữ to ≥ 40, chữ 16, không tràn ngang', m.min >= 40 && m.fs >= 16 && m.w <= 390, m);
  await go('#/quotes'); r = await row('CT-01'); T('danh sách giữ hai dòng', !r.same, r);

  const er = await E('__e'); T('không lỗi JS', !er.length, er); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack || e); process.exit(1); });

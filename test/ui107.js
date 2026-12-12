// Bản 107: số đỏ "Công việc hằng ngày" luôn hiện đủ (menu mở / thu gọn), có giải thích, bấm → lọc 🔔 Đang nhắc, dòng đang nhắc tô vàng.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 800, deviceScaleFactor: 1, mobile: false });
  const td = await E('today_()'), add = n => E(`addD(${JSON.stringify(td)},${n})`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách GT 107' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu chung cư cao tầng', customer_id: cu.id } })).data;
  // giống ảnh anh gửi: 2 việc còn 7 ngày nhắc trước 1 tuần (đang nhắc), 3 việc chưa tới lúc nhắc
  const L = [['Gửi HS GIAO HÀNG ĐỢT 1 - PO06', 7, '7'], ['Gửi HS GIAO HÀNG đợt 2 - PO 06', 7, '7'], ['Gửi HS GIAO HÀNG PO281', 8, '7'], ['Gửi HS GIAO HÀNG CÁNH TỦ', 8, '6'], ['TRIỂN KHAI PLHD', 8, '5']];
  for (const [t, d, r] of L) await A('taskSave', { rec: { title: t, project_id: pj.id, start_date: td, end_date: await add(d), remind: r, status: 'Chưa làm', type: 'Khác' } });
  await E(`localStorage.setItem('navOpen','1');MEMO={};buildNav();refreshReminders();1`); await sleep(1500);
  await E(`MEMO={};location.hash='#/tasks'`); await sleep(2500);
  const bx = () => E(`(()=>{const a=document.querySelector('#nav a[data-k="tasks"]'),b=a&&a.querySelector('.cnt'),n=document.getElementById('nav').getBoundingClientRect();if(!b)return null;const r=b.getBoundingClientRect();return {t:b.textContent,l:Math.round(r.left),r:Math.round(r.right),nr:Math.round(n.right),title:a.title}})()`);
  let b = await bx();
  T('số đỏ = 2 (2 việc đã tới lúc nhắc)', b && b.t === '2', b);
  T('menu mở: số đỏ nằm trọn trong menu, không bị cắt', b && b.r <= b.nr - 2, b);
  T('rê chuột menu: giải thích "2 sắp đến hạn (đã tới lúc nhắc)"', b && /2 sắp đến hạn \(đã tới lúc nhắc\)/.test(b.title), b && b.title);
  await pg.shot(SHOT + '/s107_1_menu_so_do.png');
  await E(`document.getElementById('nav').classList.remove('open','hover');1`); await sleep(300);
  b = await bx(); T('menu thu gọn: số đỏ vẫn hiện ở góc biểu tượng', b && b.r <= b.nr && b.l > 0, b);
  await E(`document.getElementById('nav').classList.add('open');1`);
  console.log('— Bấm số đỏ → lọc Đang nhắc');
  await E(`MEMO={};location.hash='#/projects'`); await sleep(1200);
  await E(`document.querySelector('#nav a[data-k="tasks"] .cnt').click();1`); await sleep(2500);
  const st = await E(`(()=>{const on=document.querySelector('.taskbox .seg button.on');return {on:on&&on.textContent,rows:[...document.querySelectorAll('.taskbox table.t')[0].querySelectorAll('tbody tr')].map(r=>[r.querySelector('.tasktt').textContent,r.classList.contains('rem-on'),/Đang nhắc/.test(r.textContent)])}})()`);
  T('mở sẵn lọc "🔔 Đang nhắc 2"', st.on && /Đang nhắc\s*2/.test(st.on), st);
  T('chỉ 2 việc đang nhắc, tô vàng, ghi "🔔 Đang nhắc"', st.rows.length === 2 && st.rows.every(r => r[1] && r[2]), st.rows);
  await pg.shot(SHOT + '/s107_2_dang_nhac.png');
  await E(`[...document.querySelectorAll('.taskbox .seg button')].find(x=>/Đang mở/.test(x.textContent)).click();1`); await sleep(400);
  const r2 = await E(`[...document.querySelectorAll('.taskbox table.t')[0].querySelectorAll('tbody tr')].map(r=>r.classList.contains('rem-on'))`);
  T('Đang mở: 5 việc, 2 dòng tô vàng', r2.length === 5 && r2.filter(Boolean).length === 2, r2);
  console.log('— Đánh dấu xong → số đỏ tự giảm');
  for (let k = 0; k < 2; k++) { await E(`[...document.querySelectorAll('.taskbox tr.rem-on input[type=checkbox]')][0].click();1`); await sleep(1800); }
  b = await bx(); T('xong cả 2 việc đang nhắc → số đỏ tự mất', b === null, b);
  await E(`MEMO={};location.hash='#/projects'`); await sleep(800); await E(`MEMO={};location.hash='#/tasks'`); await sleep(1800);
  T('mở lại Công việc (không có số đỏ) → lọc mặc định Đang mở', /Đang mở/.test(await E(`document.querySelector('.taskbox .seg button.on').textContent`)));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

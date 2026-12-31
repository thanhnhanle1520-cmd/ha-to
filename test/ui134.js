// Bản 134: giao diện — chữ nhỏ nhất 12px (nhãn, chip), tiêu đề bảng 12,5px, dòng bảng giãn vừa, hộp thoại / menu có chuyển động ngắn (tắt khi giảm chuyển động).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thương mại Dịch vụ Kỹ thuật Phòng cháy Chữa cháy Đặng Thị Ngọc Hân' } })).data;
  for (const n of ['Nhà máy Ặ Ỡ Ữ', 'Kho Bình Dương']) await A('save', { table: 'projects', rec: { name: n, customer_id: cu.id, status: 'Đang thực hiện' } });
  await E(`MEMO={};location.hash='#/projects'`); await sleep(2800);
  const st = await E(`(()=>{const th=document.querySelector('table.t th'),td=document.querySelector('table.t tbody td'),b=document.querySelector('.badge');return {th:getComputedStyle(th).fontSize,pad:getComputedStyle(td).paddingTop,badge:b?getComputedStyle(b).fontSize:'12px'}})()`);
  T('bảng danh sách giữ mật độ đã duyệt (tiêu đề 13px, đệm 3px, bản 216), nhãn trạng thái 13px (bản 206)', st.th === '13px' && st.pad === '3px' && st.badge === '13px', st);
  await pg.shot(SHOT + '/s134_1_danh_sach.png');
  await E(`confirmBox('Thử hộp thoại',function(){},'Đồng ý')`); await sleep(50);
  const an = await E(`(()=>{const o=document.querySelector('#modals .ov'),m=o&&o.querySelector('.md');return {ov:o&&getComputedStyle(o).animationName,md:m&&getComputedStyle(m).animationName,dur:m&&getComputedStyle(m).animationDuration}})()`);
  T('hộp thoại mở có hiệu ứng ngắn (mờ + nhích lên, 0,15 giây)', an.ov === 'ovIn' && an.md === 'mdIn' && an.dur === '0.15s', an);
  await E(`closeAllModals()`); await sleep(200);
  await pg.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await E(`confirmBox('Thử',function(){},'OK')`); await sleep(50);
  T('máy bật giảm chuyển động: hộp thoại không có hiệu ứng', await E(`getComputedStyle(document.querySelector('#modals .md')).animationName`) === 'none');
  await E(`closeAllModals()`);
  const rules = await E(`[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).map(r=>r.cssText).join(' ')`);
  T('không dùng "transition: all"', !/transition:\s*all/.test(rules));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

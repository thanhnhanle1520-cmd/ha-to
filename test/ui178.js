// Bản 178: Nhật ký tốc độ không tính thời gian hộp in đang mở là "đứng màn hình" / "bấm chậm"; ghi riêng "Hộp in mở".
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  T('có hatoPrint', await E(`typeof hatoPrint==='function'`));
  // giả hộp in: print() chặn 1,5 giây (như Chrome lúc hộp in đang mở)
  await E(`hatoSpeedClear();window.__fakeWin={focus(){},addEventListener(){},print(){const t=performance.now();while(performance.now()-t<1500){}}};1`);
  await E(`(()=>{const b=document.createElement('button');b.textContent='In / Lưu PDF';b.id='bt178';b.addEventListener('click',()=>hatoPrint(__fakeWin));document.body.appendChild(b);return 1})()`);
  const bx = await E(`document.getElementById('bt178').getBoundingClientRect().toJSON()`);
  await pg.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: bx.x + 5, y: bx.y + 5, button: 'left', clickCount: 1 });
  await pg.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: bx.x + 5, y: bx.y + 5, button: 'left', clickCount: 1 });
  await sleep(2500);
  let L = await E(`hatoSpeedList().map(x=>x.k+' '+x.ms+' '+x.m)`);
  T('lúc hộp in mở: không ghi "Đứng màn hình"', !L.some(x => /^dung /.test(x)), L);
  T('… không ghi "Bấm/gõ phản hồi chậm"', !L.some(x => /^bam /.test(x)), L);
  T('ghi riêng "Hộp in mở" ~1,5 s', L.some(x => /^in (1[4-9]\d\d|2\d\d\d) /.test(x)), L);
  // đứng thật (không phải in) vẫn ghi
  await E(`hatoSpeedClear();setTimeout(()=>{const t=performance.now();while(performance.now()-t<600){}},10);1`); await sleep(2000);
  L = await E(`hatoSpeedList().map(x=>x.k+' '+x.ms)`);
  T('đứng thật 0,6 s vẫn ghi "Đứng màn hình"', L.some(x => /^dung (5\d\d|6\d\d|7\d\d)$/.test(x)), L);
  // hộp in bị trình duyệt chặn → báo lỗi như cũ, không kẹt
  T('print() lỗi → ném lỗi ra cho nút báo "Trình duyệt chặn in"', await E(`(()=>{try{hatoPrint({focus(){},addEventListener(){},print(){throw new Error('x')}});return 0}catch(e){return 1}})()`) === 1);
  // nhãn trong Cấu hình → Nhật ký tốc độ
  T('nhãn "Hộp in mở" trong bảng tóm tắt', await E(`SPD_LB.in==='Hộp in mở (không tính là đứng)'`));
  // các nút In thật đều đi qua hatoPrint
  T('mọi nút In dùng hatoPrint', await E(`(async()=>{const s=[...document.scripts].map(x=>x.src).filter(u=>u&&u.startsWith(location.origin));let t='';for(const u of s){t+=await (await fetch(u)).text()}t+=[...document.scripts].map(x=>x.textContent).join('');return !/contentWindow\\.print\\(\\)/.test(t) && (t.match(/hatoPrint\\(fr\\.contentWindow\\)/g)||[]).length>=6})()`));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})();

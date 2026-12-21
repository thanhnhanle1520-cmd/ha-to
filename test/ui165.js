// Bản 165: Nhật ký tốc độ — ghi lệnh chậm, mở trang chậm, đứng màn hình, vẽ lại trang (có lý do), lưu vào máy; xem ở Cấu hình → Nhật ký tốc độ.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const L = () => E(`hatoSpeedList()`);
  await E(`hatoSpeedClear();1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Tốc độ 165' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA tốc độ 165', customer_id: cu.id } })).data;
  console.log('— lõi');
  T('có hàm hatoSpeed + danh sách rỗng sau khi xóa', await E(`typeof hatoSpeed==='function'&&hatoSpeedList().length===0`));
  // lệnh chậm 400 ms (giả lập: bọc hành động dashboard)
  await E(`(()=>{const f=ACTIONS.dashboard;ACTIONS.dashboard=function(u,p){const t=Date.now();while(Date.now()-t<400){}return f(u,p)};MEMO={};return 1})()`);
  await E(`call('dashboard',{from:'',to:'',customer_id:'',project_id:'x'}).then(()=>1)`); await sleep(600);
  let a = await L();
  const lenh = a.find(x => x.k === 'lenh');
  T('lệnh ≥ 300 ms → ghi "lenh" kèm tên lệnh + thời gian tính', !!lenh && lenh.ms >= 380 && /^dashboard \(tính \d+ ms\)$/.test(lenh.m), a);
  T('khối chạy liền ≥ 200 ms → ghi "dung" (đứng màn hình)', a.some(x => x.k === 'dung' && x.ms >= 200), a);
  await E(`hatoSpeedClear();1`);
  // lệnh nhanh không ghi
  await E(`call('list',{table:'customers'}).then(()=>1)`); await sleep(300);
  T('lệnh nhanh không ghi', (await L()).filter(x => x.k === 'lenh').length === 0, await L());
  // mở trang chậm: trang dự án, mã bản ghi được bỏ
  await E(`(()=>{const f=PAGES.project;PAGES.project=function(){const t=Date.now();while(Date.now()-t<350){}return f.apply(this,arguments)};return 1})()`);
  await E(`location.hash='#/project/${pj.id}';1`); await sleep(2500);
  a = await L(); const tr = a.find(x => x.k === 'trang');
  T('mở trang ≥ 300 ms → ghi "trang", đường dẫn bỏ mã bản ghi', !!tr && tr.ms >= 340 && tr.p === '#/project/…' && /^Mở trang project/.test(tr.m), a);
  T('không lưu mã dự án vào nhật ký', !JSON.stringify(a).includes(pj.id));
  // vẽ lại do dữ liệu mới: có lý do
  await E(`hatoSpeedClear();softRefresh('thử vẽ lại');1`); await sleep(2500);
  a = await L(); const vl = a.find(x => x.k === 'velai');
  T('vẽ lại trang do dữ liệu mới → ghi "velai" kèm lý do', !!vl && /thử vẽ lại/.test(vl.m), a);
  await sleep(1700);
  T('lưu vào máy (localStorage hato_speed)', await E(`JSON.parse(localStorage.getItem('hato_speed')||'[]').some(x=>x.k==='velai')`));
  T('giữ tối đa 400 dòng', await E(`(()=>{for(let i=0;i<500;i++)hatoSpeed('lenh',300+i,'x'+i);return hatoSpeedList().length<=450})()`));
  await E(`hatoSpeedClear();hatoSpeed('dongbo',2400,'Gửi: QUOTES, AUDIT. 5 lượt gọi Drive');hatoSpeed('dung',260,'sau: bấm "Lưu"');hatoSpeed('trang',520,'Mở trang doc');hatoSpeed('bam',340,'click · Lưu');hatoSpeed('dangnhap',1800,'Gia hạn đăng nhập Google');1`);
  console.log('— màn hình');
  await E(`MEMO={};location.hash='#/config';1`); await sleep(2500);
  await E(`document.getElementById('btnSpeed').click();1`); await sleep(600);
  T('Cấu hình → nút "Nhật ký tốc độ" mở hộp xem', await E(`!!document.getElementById('spdBox')`));
  T('tóm tắt theo loại (số lần, lâu nhất)', await E(`(()=>{const t=document.getElementById('spdSum').textContent;return /Đồng bộ Drive: 1 lần · lâu nhất 2,4 s/.test(t)&&/Đứng màn hình: 1 lần/.test(t)})()`), await E(`document.getElementById('spdSum')&&document.getElementById('spdSum').textContent`));
  T('bảng chi tiết mới nhất trước', await E(`(()=>{const r=document.querySelectorAll('#spdBox tbody tr');return r.length===5&&/Gia hạn đăng nhập/.test(r[0].textContent)})()`));
  T('máy + bản app ở đầu', await E(`/Bản 1\\.\\d+\\.0 · máy \\d+ nhân/.test(document.querySelector('#spdBox p').textContent)`));
  const txt = await E(`spdText(hatoSpeedList())`);
  T('nội dung chép gửi: có TÓM TẮT + CHI TIẾT từng dòng', /TÓM TẮT:/.test(txt) && /Đồng bộ Drive \| 2,4 s \| #\/project\/… \| Gửi: QUOTES, AUDIT/.test(txt), txt);
  await pg.shot(SHOT + '/s165_1_nhat_ky_toc_do.png');
  await E(`document.getElementById('btnSpdClear').click();1`); await sleep(300);
  T('Xóa nhật ký → rỗng', (await L()).length === 0);
  T('không lỗi console', pg.logs.length === 0, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); await c.close?.(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

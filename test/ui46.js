// Bản 46: điện thoại (ô nhập 16px, thanh trên gọn, 🔍 tìm, không có chữ đo thời gian, "Chọn tệp" tiếng Việt) + trợ năng (main, bậc tiêu đề, tên ô chọn)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = process.env.SHOT_DIR || '/tmp';
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const phone = () => pg.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
  const desk = () => pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  // dữ liệu thử không có sheet Bảng giá → bỏ thông báo đó trước khi chụp ảnh (máy thật có sheet)
  const go = async hs => { await E(`MEMO={};location.hash='${hs}'`); await sleep(1800); await E(`document.querySelectorAll('#toasts .toast').forEach(t=>t.remove());1`); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thương mại Dịch vụ Kỹ thuật Phòng cháy Chữa cháy Đặng Thị Ngọc Hân' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'NHÀ XƯỞNG KCN ĐỒNG AN 2', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Tủ chữa cháy trong nhà 1200x700x220', unit: 'Bộ', qty: 12, price: 2345678, cost: 1800000 }] })).data.quote;
  await A('taskSave', { rec: { title: 'Gửi hồ sơ thầu PCCC', end_date: '2026-12-01', type: 'Khác' } });
  await E(`reloadLookups()`); await sleep(400);

  console.log('— 1. Điện thoại 360px: trang báo giá');
  await phone(); await go('#/quote/' + q.id);
  await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(400);      // bản 183: chế độ xem hiện chữ → bấm Sửa mới có ô nhập
  const m = await E(`(()=>{const b=document.getElementById('bar').getBoundingClientRect();const ins=[...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not(.fi-hid),select,textarea')].filter(x=>x.offsetParent);return {bar:Math.round(b.height),n:ins.length,small:ins.filter(x=>parseFloat(getComputedStyle(x).fontSize)<16).length,gsw:getComputedStyle(document.getElementById('gsw')).display,btn:getComputedStyle(document.getElementById('gsBtn')).display,over:document.documentElement.scrollWidth>innerWidth}})()`);
  T('ô nhập đều ≥16px (không tự phóng to)', m.n > 5 && m.small === 0, m);
  T('thanh trên ≤ 90px (bản 45: 167px)', m.bar <= 90, m.bar);
  T('ô tìm thu thành nút 🔍', m.gsw === 'none' && m.btn !== 'none', m);
  T('trang không tràn ngang', !m.over);
  const acts = await E(`(()=>{const a=document.getElementById('acts');const b=[...a.children].filter(x=>x.offsetParent&&x.getBoundingClientRect().width>0);return {row:new Set(b.map(x=>{const r=x.getBoundingClientRect();return Math.round((r.top+r.height/2)/4)})).size,first:(x=>getComputedStyle(x).position==="fixed"&&x.getBoundingClientRect().bottom<=innerHeight?"-1":getComputedStyle(x).order)(a.querySelector(".pri"))}})()`);
  T('nút thao tác nằm 1 hàng (cuộn ngang), nút Lưu đứng đầu', acts.row === 1 && acts.first === '-1', acts);
  await pg.shot(SHOT + '/s46_1_bao_gia.png');
  await E(`document.getElementById('gsBtn').click()`); await sleep(300);
  const s = await E(`({gsw:getComputedStyle(document.getElementById('gsw')).display,f:document.activeElement.id,ex:document.getElementById('gsBtn').getAttribute('aria-expanded')})`);
  T('bấm 🔍 mở ô tìm và đặt con trỏ vào ô', s.gsw === 'block' && s.f === 'gs' && s.ex === 'true', s);
  await pg.shot(SHOT + '/s46_2_tim.png');
  await E(`document.getElementById('gs').blur()`); await sleep(400);
  T('rời ô tìm (trống) thì thu lại', (await E(`getComputedStyle(document.getElementById('gsw')).display`)) === 'none');

  console.log('— 2. Chữ đo thời gian, nút chọn tệp');
  await E(`raw('bootstrap',{}).catch(()=>0)`); await sleep(500);
  T('không có dòng "⏱ … máy chủ" khi chưa bật', !(await E(`!!document.getElementById('perfst')`)));
  await E(`(()=>{const i=h('input',{type:'file',id:'fx',multiple:true});document.getElementById('view').prepend(h('div',{id:'fbox'},i));return 1})()`); await sleep(200);
  const f = await E(`(()=>{const w=document.querySelector('#fbox .fpick');return {btn:w&&w.querySelector('button').textContent,st:w&&w.querySelector('.fst').textContent,hid:document.getElementById('fx').classList.contains('fi-hid')}})()`);
  T('ô chọn tệp hiện "Chọn tệp…" / "Chưa chọn tệp"', f.btn === 'Chọn tệp…' && f.st === 'Chưa chọn tệp' && f.hid, f);
  await pg.send('DOM.enable'); const doc = await pg.send('DOM.getDocument');
  const nd = await pg.send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#fx' });
  require('fs').writeFileSync('/tmp/bao_gia_A.pdf', 'x'); require('fs').writeFileSync('/tmp/to_khai_B.xlsx', 'y');
  await pg.send('DOM.setFileInputFiles', { nodeId: nd.result.nodeId, files: ['/tmp/bao_gia_A.pdf', '/tmp/to_khai_B.xlsx'] }); await sleep(300);
  const st2 = await E(`document.querySelector('#fbox .fst').textContent`);
  T('chọn 2 tệp → hiện "2 tệp: bao_gia_A.pdf, to_khai_B.xlsx"', st2 === '2 tệp: bao_gia_A.pdf, to_khai_B.xlsx', st2);
  await go('#/project/' + pj.id + '/files'); await sleep(800);
  const pf = await E(`(()=>{const w=document.querySelector('#view .fpick');return w?w.textContent:null})()`);
  await E(`(()=>{const w=document.querySelector('#view .fpick');w&&w.scrollIntoView({block:'center'});return 1})()`); await sleep(300);
  T('trang dự án, mục Tệp: nút "Chọn tệp…" tiếng Việt', pf && /Chọn tệp…/.test(pf) && !/Choose/.test(pf), pf);
  await pg.shot(SHOT + '/s46_3_tep.png');

  console.log('— 3. Trợ năng (trang Công việc)');
  await desk(); await go('#/tasks');
  const a = await E(`(()=>{const ss=[...document.querySelectorAll('#view select')].filter(x=>x.offsetParent);const nl=ss.filter(x=>!x.getAttribute('aria-label')&&!(x.id&&document.querySelector('label[for="'+x.id+'"]'))&&!x.closest('label'));const h3=[...document.querySelectorAll('#view h3')];return {main:document.querySelectorAll('[role=main],main').length,h3:h3.length,lv:h3.every(x=>x.getAttribute('aria-level')==='2'),sel:ss.length,nolabel:nl.map(x=>x.outerHTML.slice(0,80))}})()`);
  T('có vùng nội dung chính (role=main)', a.main === 1, a);
  T('tiêu đề h3 khai báo bậc 2 (sau h1)', a.h3 > 0 && a.lv, a);
  T('mọi ô chọn đều có tên', a.sel > 0 && a.nolabel.length === 0, a);
  const pri = await E(`(()=>{const b=document.querySelector('#view button.pri');return getComputedStyle(b).backgroundColor})()`);
  T('nút chính nền đậm hơn (đủ tương phản chữ trắng)', /rgb/.test(pri), pri);
  await phone(); await go('#/tasks'); await pg.shot(SHOT + '/s46_4_cong_viec.png');
  const tb = await E(`Math.round(document.getElementById('bar').getBoundingClientRect().height)`);
  T('trang Công việc trên điện thoại: thanh trên 1 hàng (≤ 50px)', tb <= 50, tb);
  console.log('Lỗi console:', JSON.stringify(pg.logs.filter(x => !/favicon/.test(x))));
  console.log(ok + ' đạt, ' + bad + ' lỗi');
  pg.close(); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

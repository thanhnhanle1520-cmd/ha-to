// Bản 210: tab Điều hành trên trình duyệt: 5 khối, bấm dòng mở đúng chỗ, lọc, nhớ tab, ngưỡng ở Cấu hình, điện thoại không phải kéo ngang.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m });
  const wait = async js => { for (let t = 0; t < 9000; t += 200) { if (await E(js)) return true; await sleep(200); } return false; };
  const home = async () => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());location.hash='#/projects'`); await sleep(700); await E(`MEMO={};location.hash='#/dashboard'`); await wait(`!!document.querySelector('#dwOrders,#dCharts,#dwTasks')`); await sleep(400); };
  const tx = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`), rows = id => E(`[...document.querySelectorAll('#${id} tbody tr')].map(r=>[...r.cells].map(c=>c.textContent).join('|'))`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  /* "ResizeObserver loop" là lời nhắc của trình duyệt ở bảng dòng hàng (có từ trước), không phải lỗi */
  await dims(1366, 900); await E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));localStorage.removeItem('hatoDashPeriod');S.dash=null;1`);
  await home(); T('chưa có dữ liệu: đủ 5 khối, có câu báo trống', await E(`document.querySelectorAll('.dwb').length===5&&document.querySelectorAll('.dwb .dnone').length===5`));
  const X = await require('./seed210')(E, A, sleep); await home();

  console.log('1. Tab đầu, 5 khối');
  T('Điều hành là tab đầu và đang mở, 3 tab cũ còn nguyên', await E(`[...document.querySelectorAll('#dTabs a')].map(a=>a.textContent+(a.classList.contains('on')?'*':'')).join()`) === 'Điều hành*,Tăng trưởng,Khách hàng,Vận hành');
  T('không có ô chọn kỳ và nút báo cáo kỳ, ghi ngày số liệu', await E(`!document.querySelector('.dseg')&&!document.querySelector('#btnDaPrint')&&/Số liệu đến \\d\\d\\/\\d\\d\\/\\d{4}/.test(document.querySelector('.dper').textContent)`));
  T('số đơn và 4 ô trạng thái', /6đơn, còn phải giao 579\.800\.000/.test(await tx('#dwOrders .dhd')) && await E(`[...document.querySelectorAll('.dst b')].map(b=>b.textContent).join()`) === '1,2,2,1', await tx('#dwOrders'));
  const srv = (await A('dashReport', { part: 'work' })).data; T('số trên màn hình = số máy tính ra', srv.orders.n === 6 && srv.orders.left === 579800000);
  let r = await rows('dwTasks'); T('việc: trễ đứng trước, nhãn vàng, hôm nay', r.length === 5 && /Gửi mẫu tủ cho khách duyệt\|Khu chung cư CT-01\|Trễ 2 ngày/.test(r[0]) && /Hôm nay$/.test(r[2]) && await E(`document.querySelectorAll('#dwTasks .b-warn').length`) === 2, r);
  r = await rows('dwStuck'); T('đơn tắc: chỗ tắc và lý do', r.length === 3 && r.some(x => /01\/HĐ-MẪU.*\|Mua hàng\|Cuộn vòi chữa cháy D50 thiếu 48, NCC hẹn /.test(x)) && r.some(x => /PO-MẪU-011.*\|Giao hàng\|Hàng đã về, chưa hẹn ngày giao/.test(x)) && r.some(x => /03\/HĐ-MẪU.*2 dòng chưa đặt/.test(x)), r);
  r = await rows('dwMoney'); T('tiền sắp đến hạn: khoản trễ trước, số tiền gồm VAT', r.length === 3 && /Trễ 5 ngày\|22\.022\.000$/.test(r[0]), r);
  r = await rows('dwMargin'); T('dự án giảm lãi: trước, nay, do đâu', r.length === 2 && /Trường học Mẫu\|23,1%\|16,6%\|Phát sinh vận chuyển/.test(r[0]) && /Giá mua Cuộn vòi chữa cháy D50 tăng/.test(r[1]), r);

  console.log('2. Bấm là tới chỗ xử lý');
  await E(`document.querySelector('.dst[data-st="mua"]').click()`); await sleep(200); T('bấm ô Đang mua hàng: hiện 2 đơn', (await rows('dwList')).length === 2 && await E(`document.querySelector('.dst.on').getAttribute('aria-expanded')`) === 'true');
  await E(`document.querySelector('.dst[data-st="mua"]').click()`); T('bấm lần nữa: thu lại', await E(`document.querySelector('#dwList').hidden`));
  const press = async (id, t) => { await E(`[...document.querySelectorAll('#${id} tbody tr')].find(r=>r.textContent.includes(${JSON.stringify(t)})).cells[1].click()`); await sleep(1500); return E('location.hash'); };
  let h = await press('dwStuck', '01/HĐ-MẪU'); T('đơn chờ NCC: mở đúng đơn mua', h === '#/purchase/' + X.u1.id, h); await home();
  h = await press('dwStuck', '03/HĐ-MẪU'); T('đơn chưa đặt: mở bước Mua hàng của đơn đó', h === '#/project/' + X.pj[2].id + '/purchases/' + X.h3.id && !/Không tìm thấy/.test(await tx('#view')), h); await home();
  h = await press('dwStuck', 'PO-MẪU-011'); T('hàng đã về: mở bước Giao hàng', h === '#/project/' + X.pj[1].id + '/deliveries/' + X.o2.id, h); await home();
  h = await press('dwMoney', 'Đợt 2'); T('khoản tiền: mở bước Tài chính của đơn', h === '#/project/' + X.pj[0].id + '/money/' + X.h1.id, h); await home();
  h = await press('dwMargin', 'Trường học'); T('dự án giảm lãi: mở Tài chính của dự án', h === '#/project/' + X.pj[4].id + '/money', h); await home();
  await press('dwTasks', 'Báo giá bổ sung'); T('việc: mở hộp sửa ngay tại chỗ', /Sửa công việc/.test(await tx('#modals')));
  await E(`(()=>{const m=document.querySelector('#modals');const s=[...m.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='Xong'));s.value='Xong';s.dispatchEvent(new Event('change',{bubbles:true}));[...m.querySelectorAll('button')].find(b=>b.textContent.trim()==='Lưu').click()})()`); await sleep(1800);
  T('đánh Xong rồi lưu: việc biến mất khỏi bảng', (await rows('dwTasks')).length === 4, await rows('dwTasks'));

  console.log('3. Lọc, nhớ tab, tab cũ');
  await E(`S.dash.customer_id='${X.cus[1].id}';S.dash.project_id='';1`); await home(); T('lọc theo khách: các khối cùng theo khách đó', (await rows('dwStuck')).length === 1 && (await rows('dwMoney')).length === 0, await rows('dwStuck')); await E(`S.dash.customer_id='';1`);
  await E(`document.querySelector('#dTabs [data-t=ops]').click()`); await sleep(1500); T('sang Vận hành: có lại chọn kỳ và nút In báo cáo', await E(`!!document.querySelector('.dseg')&&!!document.querySelector('#btnDaPrint')`));
  await E(`S.dash=null;1`); await home(); T('mở lại: nhớ tab đang xem', await E(`document.querySelector('#dTabs .on').dataset.t`) === 'ops');
  await E(`localStorage.setItem('hatoDashPeriod',JSON.stringify({v:2,mode:'custom',from:'',to:'',tab:'cust'}));S.dash=null;1`); await home(); T('lựa chọn nhớ từ bản cũ: vào Điều hành, không lỗi khi kỳ tùy chọn còn trống', await E(`document.querySelector('#dTabs .on').dataset.t`) === 'work' && (await rows('dwTasks')).length === 4);
  T('không đưa lại khung đã bỏ', !/Cần để ý|Năm khách lớn nhất|Cách đêm/.test(await tx('#view')));

  console.log('4. Danh sách dài, ngưỡng');
  for (let i = 0; i < 6; i++) await A('taskSave', { rec: { title: 'Việc thêm ' + i, start_date: X.D(-3), end_date: X.D(1), type: 'Khác' } }); await home();
  T('10 việc: hiện 6 dòng và nút Xem đủ 10', (await rows('dwTasks')).length === 6 && await tx('#dwTasks .dall') === 'Xem đủ 10'); await E(`document.querySelector('#dwTasks .dall').click()`); T('bấm Xem đủ: hiện hết', (await rows('dwTasks')).length === 10);
  await E(`location.hash='#/config'`); await wait(`!!document.querySelector('#cfgDash')`); await sleep(500);
  const setI = (i, v) => E(`(()=>{const e=document.querySelectorAll('#cfgDash input')[${i}];e.focus();e.value='${v}';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()})()`);
  T('Cấu hình có 4 ngưỡng 3, 5, 15, 3', await E(`[...document.querySelectorAll('#cfgDash input')].map(e=>e.value).join()`) === '3,5,15,3'); await setI(1, 0); await E(`document.querySelector('#btnDashLim').click()`); await sleep(900);
  T('ngưỡng sai: báo rõ, không lưu', /Số ngày đơn không thay đổi phải là số từ 1 đến 90/.test(await tx('#toasts')) && (await A('dashReport', { part: 'work' })).data.lim.stuck_days === 5, await tx('#toasts'));
  await setI(1, 10); await E(`document.querySelector('#btnDashLim').click()`); await sleep(1200); await home(); T('đổi thành 10 ngày: danh sách tắc đổi theo ngay', /quá 10 ngày/.test(await tx('#dwStuck')) && (await rows('dwStuck')).length === 1, await rows('dwStuck'));

  console.log('5. Màn hình nhỏ');
  for (const [w, hh, m] of [[1024, 768, 0], [390, 844, 1], [320, 640, 1]]) { await dims(w, hh, m); await home(); T(w + ' px: không tràn ngang, bảng không phải kéo', await E(`document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.dwb .tw')].every(t=>t.scrollWidth<=t.clientWidth+1)`), await E(`[document.documentElement.scrollWidth,innerWidth].concat([...document.querySelectorAll('.dwb .tw')].map(t=>t.scrollWidth+'/'+t.clientWidth))`)); }
  T('không lỗi JavaScript', await E(`__e.join()`) === '', await E(`__e`));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e.stack || e); process.exit(1); });

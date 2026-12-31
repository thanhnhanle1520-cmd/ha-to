// Bản 124: ô ngày tạo trước rồi mới gắn vào trang (hàng thêm chi phí HĐ, lọc ngày Dashboard, nhập nhanh đợt giao…) phải hiện ô dd/mm/yyyy.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
  console.log('— ô ngày tạo rời rồi mới gắn');
  const g = await E(`(async()=>{const el=dateInput('2026-12-10');el.setAttribute('aria-label','Ngày thử');const box=h('div',{id:'tst124'});document.body.appendChild(box);box.appendChild(el);await new Promise(r=>setTimeout(r,50));const a=el._flatpickr&&el._flatpickr.altInput;const o={alt:!!(a&&a.isConnected),vis:a?a.offsetWidth>0:false,val:a?a.value:'',lab:a?a.getAttribute('aria-label'):''};box.remove();return o})()`);
  T('ô ngày gắn sau: hiện ô dd/mm/yyyy 10/12/2026, có nhãn', g.alt && g.vis && g.val === '10/12/2026' && g.lab === 'Ngày thử', g);
  const g2 = await E(`(async()=>{const box=h('div');document.body.appendChild(box);const el=dateInput('2026-12-11');box.appendChild(el);await new Promise(r=>setTimeout(r,50));const n=box.querySelectorAll('input').length;box.remove();return n})()`);
  T('mỗi ô ngày chỉ 1 ô hiển thị (không chèn trùng)', g2 === 2, g2);
  console.log('— hàng thêm chi phí của HĐ');
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Lake Side' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Lake Side', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01' }, items: [{ name: 'Bình bột 8kg', unit: 'Bình', qty: 10, price: 300000 }] })).data;
  const hid = (hd.doc || hd).id;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`location.hash='#/project/${pj.id}/money/${hid}'`); await sleep(3500);      // bản 207: chi phí của HĐ ở bước Tài chính
  await E(`(document.getElementById('btnCostOpen')||{click(){}}).click();1`); await sleep(300);      // bản 151: đang xem → dòng nhập chi phí gập
  const cc = await E(`(()=>{const r=document.querySelector('#docCosts .costadd');if(!r)return {row:false};const d=r.querySelector('td input'),a=d&&d._flatpickr&&d._flatpickr.altInput&&d._flatpickr.altInput.isConnected?d._flatpickr.altInput:null;return {row:true,alt:!!a,vis:a?a.offsetWidth>0:false,val:a?a.value:''}})()`);
  T('hàng thêm chi phí HĐ: ô ngày hiện, mặc định hôm nay', cc.row && cc.alt && cc.vis && /^\d\d\/\d\d\/\d{4}$/.test(cc.val), cc);
  await E(`(()=>{const r=document.querySelector('#docCosts .costadd');const d=r.querySelector('td input');d._flatpickr.setDate('2026-12-03',true);const a=[...r.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Số tiền');a.value='450000';const b=[...r.querySelectorAll('button')].find(x=>/Thêm/.test(x.textContent));b.click();return 1})()`); await sleep(2000);
  const L = (await A('list', { table: 'costs', project_id: pj.id })).data;
  T('thêm chi phí: lưu đúng ngày đã chọn 03/12/2026', L.length === 1 && L[0].date === '2026-12-03' && L[0].amount === 450000, L);
  await E(`document.querySelector('#docCosts').scrollIntoView({block:'center'});1`); await sleep(300);
  await pg.shot(SHOT + '/s124_1_o_ngay_chi_phi_hd.png');
  console.log('— lọc ngày Dashboard (Tùy chọn)');
  await E(`localStorage.setItem('hatoDashPeriod',JSON.stringify({v:3,mode:'year',tab:'growth'}));S.dash=null;location.hash='#/dashboard'`); await sleep(2500);
  const hasCustom = await E(`!!document.querySelector('.dseg button[data-p="custom"]')`);
  if (hasCustom) {
    await E(`document.querySelector('.dseg button[data-p="custom"]').click();1`); await sleep(1500);
    const dd = await E(`[...document.querySelectorAll('.dlab')].map(l=>{const a=[...l.querySelectorAll('input')].find(x=>x.type!=='hidden');return a?a.offsetWidth>0:false})`);
    T('Dashboard "Tùy chọn": 2 ô Từ / đến hiện', dd.length === 2 && dd.every(Boolean), dd);
  } else T('Dashboard có nút kỳ Tùy chọn', false);
  console.log('— quyết toán khối C: ô chọn dự án trong hàng thêm cuối bảng, tên dự án dài');
  const longName = 'Các công trình tọa lạc tại ô đất B5-CT02, ô đất B5-CXDV01 và ô đất GT2 thuộc dự án khu đô thị Gia Lâm, xã Gia Lâm, thành phố Hà Nội, Việt Nam';
  const pL = (await A('save', { table: 'projects', rec: { name: longName, customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const sid = (await A('settleOpen', {})).data.id;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`location.hash='#/settle/${sid}'`); await sleep(2000);
  await E(`(()=>{const i=document.querySelector('#stCosts tfoot .st-addrow .ss-in');i.scrollIntoView({block:'center'});i.focus();return 1})()`); await sleep(500);
  const lv = await E(`(()=>{const b=document.querySelector('#stCosts tfoot .st-addrow .cb-list');const it=b&&b.querySelector('.cb-it');if(!it)return {it:false};const r=it.getBoundingClientRect();const top=document.elementFromPoint(r.left+10,r.top+r.height/2);return {it:true,n:b.querySelectorAll('.cb-it').length,hit:!!(top&&it.contains(top)),pos:getComputedStyle(b).position}})()`);
  T('bấm ô chọn dự án: danh sách sổ ra nhìn thấy được (không bị bảng cắt)', lv.it && lv.hit && lv.n >= 2, lv);
  await pg.shot(SHOT + '/s124_2_chon_du_an_qt.png');
  await E(`(()=>{const it=[...document.querySelectorAll('#stCosts .cb-list .cb-it')].find(x=>/Gia Lâm/.test(x.textContent));it.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));return 1})()`); await sleep(300);
  await E(`(()=>{const t=document.querySelector('#stCosts tfoot .st-addrow');[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Diễn giải chi phí').value='Đợt 2. PO05';[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Số tiền chi phí').value='2300000';document.querySelector('#btnCostAddSt').click();return 1})()`); await sleep(2200);
  const cr = await E(`(()=>{const r=[...document.querySelectorAll('#stCosts tbody tr')].find(x=>/Gia Lâm/.test(x.textContent));if(!r)return {row:false};const n=r.querySelector('.st-pjn'),w=r.querySelector('td.wr'),tw=document.querySelector('#stCosts').closest('.tw');return {row:true,one:n.getBoundingClientRect().height<22,title:n.title===${JSON.stringify(longName)},wr:w.getBoundingClientRect().width,noScroll:tw.scrollWidth<=tw.clientWidth+1}})()`);
  T('chi phí lưu vào dự án đã chọn; tên dự án 1 dòng (rê chuột xem đủ), Diễn giải ≥ 200px, bảng không cuộn ngang', cr.row && cr.one && cr.title && cr.wr >= 200 && cr.noScroll, cr);
  await pg.shot(SHOT + '/s124_3_khoi_c_gon.png');
  console.log('— xóa quyết toán');
  await E(`[...document.querySelectorAll('#acts > button')].find(b=>b.textContent.trim()==='⋯').click();1`); await sleep(300);      // bản 182: nút xóa nằm trong ⋯
  await E(`document.querySelector('#btnSettleDel').click();1`); await sleep(500);
  const cf = await E(`(document.querySelector('#modals .ov .md')||{}).textContent||''`);
  T('hộp xác nhận xóa: nói rõ chi phí dự án vẫn giữ', /Xóa quyết toán QT\d{4}-\d{3}\?/.test(cf) && /1 chi phí dự án vẫn giữ ở dự án/.test(cf) && /Xóa 1 chi phí chờ gửi QT/.test(cf), cf);
  await pg.shot(SHOT + '/s124_4_xoa_quyet_toan.png');
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>/Xóa quyết toán/.test(b.textContent)).click();1`); await sleep(2000);
  T('đã xóa: về danh sách, chi phí còn ở dự án (bỏ liên kết)', /#\/settles/.test(await E('location.hash')) && (await A('settleList', {})).data.length === 0 && (await A('list', { table: 'costs', project_id: pL.id })).data.every(x => !x.settle_id));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

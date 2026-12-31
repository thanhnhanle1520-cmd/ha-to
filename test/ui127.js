// Bản 127 — mọi ô chọn Dự án gõ chữ để lọc (projSel / form() tự bật cho project_id)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2200); };
  const click = async (txt, root) => E(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify((root || '') + ' button')})].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(txt)}).pop();if(!b)return false;b.click();return true})()`);
  // gõ vào ô gõ lọc (root: bộ chọn chứa ô) → trả danh sách đang hiện
  const type = (root, txt) => E(`(()=>{const i=document.querySelector(${JSON.stringify(root)}+' .ss-in');if(!i)return null;i.focus();i.value=${JSON.stringify(txt)};i.dispatchEvent(new Event('input',{bubbles:true}));return [...i.parentNode.querySelectorAll('.cb-it:not(.mut):not(.cb-act)')].map(x=>x.firstChild.textContent)})()`);
  const enter = root => E(`(()=>{const i=document.querySelector(${JSON.stringify(root)}+' .ss-in');i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return i.value})()`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });

  const r1 = await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Hòa Bình' } }); if (!r1.data) console.log('save KH', JSON.stringify(r1));
  const k1 = r1.data;
  const k2 = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Unicons' } })).data;
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Đông Anh', customer_id: k1.id } })).data;
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Chung cư Gia Lâm', customer_id: k2.id } })).data;
  const p3 = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Long An', customer_id: k2.id } })).data;
  await A('taskSave', { rec: { title: 'Việc Đông Anh', project_id: p1.id, start_date: '2026-12-14', end_date: '2026-12-31', status: 'Chưa làm', priority: 'Thường', type: 'Khác' } });
  await A('taskSave', { rec: { title: 'Việc Gia Lâm', project_id: p2.id, start_date: '2026-12-14', end_date: '2026-12-31', status: 'Chưa làm', priority: 'Thường', type: 'Khác' } });
  await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Thêm công việc: ô Dự án gõ lọc');
  await go('#/tasks', 2800);
  await E(`taskModal(null)`); await sleep(600);
  const M = '#modals';
  T('ô Dự án trong hộp Thêm công việc là ô gõ lọc (select ẩn .ss-sel)', await E(`!!document.querySelector('#modals select.ss-sel') && !!document.querySelector('#modals .ss-in')`));
  T('ô trống hiện chữ "— không —"', await E(`document.querySelector('#modals .ss-in').placeholder`) === '— không —');
  let L = await type(M, 'dong anh');
  T('gõ "dong anh" (không dấu) → chỉ còn Nhà máy Đông Anh', L && L.length === 1 && /Đông Anh/.test(L[0]), L);
  L = await type(M, 'unicons');
  T('gõ tên khách "unicons" → 2 dự án của khách đó', L && L.length === 2 && L.every(x => /Gia Lâm|Long An/.test(x)), L);
  await pg.shot(SHOT + '/s127_1_them_cong_viec.png');
  L = await type(M, 'gia lam'); await enter(M);
  T('Enter chọn Chung cư Gia Lâm', await E(`document.querySelector('#modals select.ss-sel').value`) === p2.id);
  await E(`(()=>{const i=[...document.querySelectorAll('#modals label')].find(l=>l.textContent.startsWith('Nội dung')).querySelector('input');i.value='Việc mới 127';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await click('Lưu'); await sleep(1500);
  const tk = ((await A('taskList', {})).data.tasks || []).find(x => x.title === 'Việc mới 127');
  T('lưu công việc đúng dự án đã chọn', tk && tk.project_id === p2.id, tk);

  console.log('— 2. Bộ lọc "Mọi dự án" ở trang Công việc');
  await go('#/tasks', 2800);
  const F = '#view .pjsel';
  T('bộ lọc dự án là ô gõ lọc, chữ mờ "Mọi dự án"', await E(`(()=>{const i=document.querySelector('${F} .ss-in');return i&&i.placeholder})()`) === 'Mọi dự án');
  await type(F, 'dong'); await enter(F); await sleep(500);
  let rows = await E(`[...document.querySelectorAll('#view tbody tr')].map(r=>r.textContent).join('|')`);
  T('chọn Đông Anh → chỉ còn việc của Đông Anh', /Việc Đông Anh/.test(rows) && !/Việc Gia Lâm/.test(rows), rows);
  await pg.shot(SHOT + '/s127_2_loc_cong_viec.png');
  await E(`(()=>{const i=document.querySelector('${F} .ss-in');i.focus();i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur()})()`); await sleep(700);
  rows = await E(`[...document.querySelectorAll('#view tbody tr')].map(r=>r.textContent).join('|')`);
  T('xóa trắng ô → về Mọi dự án, hiện lại cả 2 việc', /Việc Đông Anh/.test(rows) && /Việc Gia Lâm/.test(rows), rows);

  console.log('— 3. Hộp chọn dự án (Thêm BG / chi phí / giao…)');
  await E(`window._pp=null;pickProject(function(x){window._pp=x})`); await sleep(500);
  T('hộp "Chọn dự án / khách hàng" có ô dự án gõ lọc', await E(`!!document.querySelector('#modals .pjsel .ss-in')`));
  L = await type('#modals .pjsel', 'long an'); await enter('#modals .pjsel');
  T('gõ "long an" → Kho lạnh Long An', L && L.length === 1 && /Long An/.test(L[0]), L);
  await pg.shot(SHOT + '/s127_3_hop_chon_du_an.png');
  await click('Tiếp tục'); await sleep(500);
  T('Tiếp tục → trả đúng dự án', await E(`window._pp`) === p3.id);

  console.log('— 4. Các chỗ khác');
  await E(`docCopyModal({id:'x',code:'HD-X',type:'PO',project_id:${JSON.stringify(p1.id)}},[])`); await sleep(500);
  T('Nhân bản HĐ/PO: ô dự án gõ lọc, giữ sẵn dự án gốc', await E(`(()=>{const i=document.querySelector('#modals .pjsel .ss-in');return i&&i.value})()`) === p1.code + ' · Nhà máy Đông Anh');
  await E(`closeAllModals()`); await sleep(300);
  await go('#/dashboard', 3000);
  T('Dashboard: bộ lọc dự án gõ lọc', await E(`(()=>{return [...document.querySelectorAll('#view .pjsel .ss-in')].map(i=>i.placeholder).join('|')})()`) === 'Tất cả khách hàng|Tất cả dự án');
  await E(`buyPicker([],function(){})`); await sleep(1200);
  T('Lấy hàng vào đơn mua: bộ lọc dự án gõ lọc', await E(`(()=>{const i=document.querySelector('#modals .pjsel .ss-in');return i&&i.placeholder})()`) === '— mọi dự án —');
  await E(`closeAllModals()`); await sleep(300);
  console.log('— 5. form(): trường project_id tự có gõ lọc, ô khóa vẫn khóa');
  const fr = await E(`(()=>{const f=form([{k:'project_id',label:'Dự án',type:'select',opts:projOpts(),blank:'—',disabled:true}],{project_id:${JSON.stringify(p2.id)}});return {ss:f.inputs.project_id.classList.contains('ss-sel'),dis:f.inputs.project_id._ssIn.disabled,txt:f.inputs.project_id._ssIn.value}})()`);
  T('form(): project_id → ô gõ lọc; khóa thì ô chữ cũng khóa, hiện tên dự án', fr.ss && fr.dis && /Gia Lâm/.test(fr.txt), fr);
  const fr2 = await E(`(()=>{const f=form([{k:'type',label:'Loại',type:'select',opts:[['a','A']]}],{});return f.inputs.type.classList.contains('ss-sel')})()`);
  T('ô chọn khác (không phải dự án) giữ nguyên ô chọn thường', fr2 === false);

  console.log('— 6. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/tasks', 2800); await E(`taskModal(null)`); await sleep(600); await type(M, 'an');
  const ov = await E(`(()=>{const b=document.querySelector('#modals .cb-list');const r=b.getBoundingClientRect();return {l:r.left,r:r.right,w:innerWidth}})()`);
  T('điện thoại: danh sách gợi ý không tràn màn hình', ov.l >= 0 && ov.r <= ov.w + 1, ov);
  await pg.shot(SHOT + '/s127_4_dien_thoai.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

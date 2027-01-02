// Bản 204 — giao diện: địa chỉ + điểm giao ở cửa sổ Dự án; tự điền BG, HĐ, phiếu giao, xuất xưởng; chọn điểm giao có nhãn
process.env.HATO_TEST_DATE = '2026-12-20';
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(500); if (await E(`!!document.querySelector('#leaveBox')`)) { await click('Bỏ thay đổi'); } await sleep(w || 2400); };
  const click = txt => E(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(txt)}).pop();if(!b)return false;b.click();return true})()`);
  const fld = lb => `[...document.querySelectorAll('label')].filter(l=>l.offsetParent&&l.textContent.startsWith(${JSON.stringify(lb)})).pop()`;
  const val = lb => E(`((${fld(lb)}||{querySelector(){}}).querySelector('input')||{}).value`), put = (lb, v) => E(`(()=>{const i=${fld(lb)}.querySelector('input');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  const B = await build(A, n => E(`addD(today(),${n})`)), AD = 'Khu CT-01, đường Số 1, phường Mẫu, TP. Hà Nội';
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: +process.env.DSF || 1, mobile: false });
  const d0 = (await A('list', { table: 'deliveries', project_id: B.pj.id })).data[0], g0 = (await A('get', { table: 'deliveries', id: d0.id })).data;
  await A('save', { table: 'deliveries', force: true, rec: Object.assign({}, g0.delivery, { place: AD, date: await E('today()') }), items: g0.items });
  await E('reloadLookups()'); await sleep(500);

  console.log('— 1. Cửa sổ Dự án');
  await go('#/project/' + B.pj.id, 2600); await click('Sửa dự án'); await sleep(900);
  T('dự án cũ: gợi ý địa chỉ phiếu giao gần nhất, ô vẫn trống', (await E(`(document.querySelector('#plcHint')||{}).textContent`) || '').includes(AD) && await val('Địa chỉ công trình') === '');
  await click('Dùng địa chỉ này'); T('bấm "Dùng địa chỉ này" → điền', await val('Địa chỉ công trình') === AD);
  const addP = async t => { await E(`document.querySelector('#btnPlc').click()`); await sleep(100); await E(`(()=>{const i=document.querySelector('.plc-in');i.value=${JSON.stringify(t)};i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})()`); await sleep(100); };
  await addP('Tháp A, tầng hầm B1'); await addP('Kho tạm cổng số 2'); await addP('Nhầm');
  T('Enter thêm điểm giao, không đóng cửa sổ', await E(`document.querySelectorAll('.plc-it').length`) === 3 && await E(`document.querySelectorAll('#modals .ov').length`) === 1);
  await E(`document.querySelector('[aria-label="Xóa điểm giao Nhầm"]').click()`); await sleep(150);
  T('bấm ✕ phải hỏi lại', await E(`!!document.querySelector('.pop.ask')&&document.querySelectorAll('.plc-it').length===3`)); await E(`document.querySelector('.pop.ask .pri').click()`); await sleep(200);
  await E(`document.querySelector('#btnPlc').click();document.querySelector('.plc-in').value='Tháp B, tầng 1'`); await pg.shot(SHOT + '/s204_1_du_an.png');
  await click('Lưu dự án'); await sleep(2200);
  const pj = async () => (await A('list', { table: 'projects' })).data.find(x => x.id === B.pj.id);
  T('lưu đủ, cả điểm giao đang gõ dở', await (async () => { const p = await pj(); return p.address === AD && p.places.join('|') === 'Tháp A, tầng hầm B1|Kho tạm cổng số 2|Tháp B, tầng 1'; })(), await pj());
  T('trang dự án hiện địa chỉ', (await E(`(document.querySelector('#pjInfo')||{}).textContent`) || '').includes(AD));

  console.log('— 2. Tự điền');
  await go('#/quote/new?project=' + B.pj.id, 3000); T('báo giá mới', await val('Địa điểm giao hàng') === AD, await val('Địa điểm giao hàng'));
  await go('#/quote/new', 2600); T('chưa chọn dự án → câu chung', await val('Địa điểm giao hàng') === 'Tại chân công trình');
  const setPj = id => E(`(()=>{const s=[...document.querySelectorAll('#view select')].find(s=>[...s.options].some(o=>o.value==='${B.pj.id}'));s.value='${id}';s.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await setPj(B.pj.id); await sleep(300); T('chọn dự án → điền địa chỉ', await val('Địa điểm giao hàng') === AD);
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Không địa chỉ', customer_id: B.pj.customer_id } })).data; await E('reloadLookups()'); await go('#/tasks', 900); await go('#/quote/new', 2600); await setPj(B.pj.id); await sleep(200); await setPj(p2.id); await sleep(300);
  T('đổi sang dự án chưa có địa chỉ → không giữ địa chỉ dự án trước', await val('Địa điểm giao hàng') === 'Tại chân công trình', await val('Địa điểm giao hàng'));
  await put('Địa điểm giao hàng', 'Gõ tay'); await setPj(B.pj.id); await sleep(300); T('đã gõ tay → đổi dự án không ghi đè', await val('Địa điểm giao hàng') === 'Gõ tay');
  await go('#/doc/new?type=HD&project=' + p2.id, 2800); T('HĐ mới của dự án chưa có địa chỉ: trống', await val('Địa điểm giao hàng') === '');
  await go('#/doc/new?type=HD&project=' + B.pj.id, 2800); T('HĐ mới', await val('Địa điểm giao hàng') === AD, await val('Địa điểm giao hàng'));

  console.log('— 3. Phiếu giao, xuất xưởng');
  await go('#/delivery/new?project=' + B.pj.id, 3000); T('phiếu giao mới', await val('Địa điểm giao') === AD, await val('Địa điểm giao'));
  await E(`${fld('Địa điểm giao')}.querySelector('.cb-btn').click()`); await sleep(250);
  const its = await E(`[...document.querySelectorAll('.cb-list')].filter(b=>b.style.display==='block')[0].innerText`);
  T('▾ mở đủ địa chỉ dự án (có nhãn) và 3 điểm giao', /địa chỉ dự án/.test(its) && its.includes('Tháp A, tầng hầm B1, ' + AD) && its.includes('Tháp B, tầng 1, ' + AD), its);
  await pg.shot(SHOT + '/s204_2_phieu_giao.png');
  await E(`[...document.querySelectorAll('.cb-it')].find(x=>x.offsetParent&&/^Tháp A/.test(x.textContent)).dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}))`); await sleep(200);
  T('chọn điểm giao → chữ sạch, không dính nhãn', await val('Địa điểm giao') === 'Tháp A, tầng hầm B1, ' + AD);
  await go('#/tasks', 900); await E(`entityModal('certs',${JSON.stringify(B.pj.id)},{},function(){})`); await sleep(1600);
  T('xuất xưởng mới có địa chỉ', await val('Địa chỉ công trình (in') === AD, await val('Địa chỉ công trình (in')); await pg.shot(SHOT + '/s204_3_xuat_xuong.png');
  await E('closeAllModals()');

  console.log('— 4. Đổi địa chỉ');
  const n = (await A('list', { table: 'deliveries', project_id: B.pj.id })).data.find(x => x.status === 'NHAP'), gn = (await A('get', { table: 'deliveries', id: n.id })).data; await A('save', { table: 'deliveries', force: true, rec: Object.assign({}, gn.delivery, { place: 'Tháp A, ' + AD }), items: gn.items });
  await go('#/project/' + B.pj.id, 2600); await click('Sửa dự án'); await sleep(700); await put('Địa chỉ công trình', 'Địa chỉ mới, TP. Hà Nội'); await click('Lưu dự án'); await sleep(1200);
  T('hiện hộp hỏi 1 lần', /Địa chỉ công trình đã đổi/.test(await E(`document.querySelector('#modals').textContent`))); await pg.shot(SHOT + '/s204_4_doi_dia_chi.png');
  await E(`document.querySelector('#askOpt0').click()`); await sleep(2000);
  T('phiếu nháp đổi theo, dự án đã lưu, cửa sổ đóng', (await A('get', { table: 'deliveries', id: n.id })).data.delivery.place === 'Tháp A, Địa chỉ mới, TP. Hà Nội' && (await pj()).address === 'Địa chỉ mới, TP. Hà Nội' && await E(`document.querySelectorAll('#modals .ov').length`) === 0);
  T('không có lỗi trên trang', !/error|exception/i.test(JSON.stringify(pg.logs)), pg.logs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });

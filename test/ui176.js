// Bản 176: phiếu giao — "+ Cột tháp", đổi tên, bỏ cột, SL giao tự cộng + khóa, dán Excel, hoàn tác, Chi tiết dòng, lưu / mở lại, bản nháp, khóa khi xem.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: +(process.env.DSF || 1), mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast,.pop').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash='#/docs'`); await sleep(800); await E(`location.hash=${JSON.stringify(hash)}`); await sleep(ms || 3200); await NOPOP(); };
  const btn = t => E(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&x.textContent.trim()===${JSON.stringify(t)});if(!b)return false;b.click();return true})()`);
  const Q = `document.querySelector('#dlLines table.le')`;
  const heads = () => E(`[...${Q}.querySelectorAll('thead th')].map(x=>x.textContent.trim())`);
  const cell = (k, i = 0) => E(`(()=>{const e=${Q}.querySelector('[data-k="${k}"][data-i="${i}"]');return e?{v:e.value,ro:e.readOnly}:null})()`);
  const type = (k, v, i = 0) => E(`(()=>{const e=${Q}.querySelector('[data-k="${k}"][data-i="${i}"]');e.focus();e.value='${v}';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  const rename = (i, v) => E(`(()=>{const e=document.querySelectorAll('.le-twc input')[${i}];e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Đầu tư Xây dựng Newtecons' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Các công trình tại ô đất ký hiệu HH-02', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: 'D.24.015-01/CC/293', sign_date: '2026-12-01', attached: [{ name: 'Phiếu Chứng Nhận Xuất Xưởng & Chất Lượng', qty: 8, form: 'Bản gốc' }] }, items: [
    { name: 'Tủ trong nhà lắp âm kích thước thân tủ 600*1500*350mm', spec: 'Tole dày 1.6mm sơn tĩnh điện đỏ, khóa bấm đỏ, kính dày 5mm', brand: 'Ha To', origin: 'Việt Nam', unit: 'Cái', qty: 80, price: 1000000 }, { name: 'Bình bột chữa cháy 4kg', brand: 'Dragon', origin: 'Việt Nam', unit: 'Bình', qty: 160, price: 200000 }] })).data.doc;
  await go('#/delivery/new?project=' + pj.id + '&doc=' + hd.id, 4000);
  T('chưa bấm: bảng như cũ, chỉ có nút "+ Cột tháp"', !(await heads()).some(x => /Tháp/.test(x)) && await E(`!!document.getElementById('btnTwAdd')&&!document.querySelector('.le-twc')`) && (await cell('qty')).v === '80' && !(await cell('qty')).ro);
  await E(`document.getElementById('btnTwAdd').click()`); await sleep(200); await rename(0, 'Tháp A2');
  await E(`document.getElementById('btnTwAdd').click()`); await sleep(200); await rename(1, 'Tháp B2'); await sleep(200);
  const h1 = await heads(); T('2 cột tháp nằm trước SL giao, đúng tên vừa gõ', h1.indexOf('Tháp A2') > 0 && h1.indexOf('Tháp B2') === h1.indexOf('Tháp A2') + 1 && h1.indexOf('SL giao') === h1.indexOf('Tháp B2') + 1, h1);
  T('chưa chia: SL vẫn 80, sửa được', (await cell('qty')).v === '80' && !(await cell('qty')).ro);
  await type('t0', 40); T('gõ A2 = 40 → SL 40, khóa ô', (await cell('qty')).v === '40' && (await cell('qty')).ro, await cell('qty'));
  await type('t1', 35); T('gõ B2 = 35 → SL 75', (await cell('qty')).v === '75');
  await type('t1', 40); await type('t0', 100, 1); await type('t1', 60, 1); T('SL 80 và 160', (await cell('qty')).v === '80' && (await cell('qty', 1)).v === '160');
  console.log('— Hoàn tác, bỏ cột, dán');
  await E(`document.querySelectorAll('.le-twc button')[0].click()`); await sleep(200);
  await E(`document.querySelector('.pop.ask button.del').click()`); await sleep(200);      // bản 181: xóa cột hỏi 1 bước
  T('bỏ cột A2 → còn B2, số dồn đúng cột, SL 40 / 60', (await heads()).includes('Tháp B2') && !(await heads()).includes('Tháp A2') && (await cell('t0')).v === '40' && (await cell('qty', 1)).v === '60', await heads());
  await E(`document.activeElement&&document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))`); await sleep(300);
  T('Ctrl+Z → lại đủ 2 cột, SL 80 / 160', (await heads()).includes('Tháp A2') && (await cell('t0')).v === '40' && (await cell('qty', 1)).v === '160' && await E(`document.querySelectorAll('.le-twc').length`) === 2, await heads());
  await E(`${Q}.querySelector('tbody')._pasteAt('t0',0,'10\\t20\\n30\\t')`); await sleep(300);
  T('dán Excel 2 cột: dòng 1 = 30; dòng 2 ô trống → 30', (await cell('qty')).v === '30' && (await cell('qty', 1)).v === '30' && (await cell('t1', 1)).v === '', [await cell('qty'), await cell('t1', 1)]);
  await E(`document.activeElement&&document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))`); await sleep(300);
  await E(`${Q}.querySelector('tbody .le-no').click()`); await sleep(400);
  T('Chi tiết dòng có ô Tháp A2, B2; SL giao khóa', await E(`!!document.getElementById('leln_t0')&&!!document.getElementById('leln_t1')&&document.getElementById('leln_qty').readOnly`));
  await E(`(()=>{const e=document.getElementById('leln_t0');e.focus();e.value='41';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  T('sửa A2 trong hộp = 41 → SL 81 ở hộp và bảng', await E(`document.getElementById('leln_qty').value`) === '81' && (await cell('qty')).v === '81');
  await E(`(()=>{const e=document.getElementById('leln_t0');e.value='40';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  await btn('Đóng'); await sleep(200); await NOPOP();
  console.log('— Lấy hàng, lưu, mở lại');
  await E(`(()=>{const s=document.querySelector('#dlPick select');s.value=${JSON.stringify(hd.id)};s.dispatchEvent(new Event('change'));document.querySelector('#dlPick .btnAddPart').click();return 1})()`); await sleep(300);
  T('bấm Thêm vào dòng đã chia → báo, không cộng lệch', (await cell('qty')).v === '80' && await E(`/đã chia theo tháp/.test(document.getElementById('toasts').textContent)`));
  await NOPOP(); await E(`document.getElementById('dlLines').scrollIntoView({block:'start'});window.scrollBy(0,-60)`); await sleep(300); await pg.shot(SHOT + '/s176_1_cot_thap.png');
  await btn('Lưu'); await sleep(1500); await E(`(()=>{const b=[...document.querySelectorAll('#modals button')].find(x=>/Vẫn lưu/.test(x.textContent));if(b)b.click();return 1})()`); await sleep(2500);
  const dl = (await A('list', { table: 'deliveries', project_id: pj.id })).data[0], g = (await A('get', { table: 'deliveries', id: dl.id })).data;
  T('lưu: tên cột + SL từng tháp + tổng', JSON.stringify(g.delivery.towers) === '["Tháp A2","Tháp B2"]' && JSON.stringify(g.items.map(x => [x.qty, x.tq])) === '[[80,[40,40]],[160,[100,60]]]', g.items);
  await NOPOP(); await go('#/delivery/' + dl.id, 4000);
  T('mở lại: đang xem → cột tháp có số, tên cột khóa, không có nút thêm', (await cell('t1', 1)).v === '60' && await E(`!document.getElementById('btnTwAdd')&&document.querySelector('.le-twc input').disabled`));
  await btn('Sửa'); await sleep(500);
  T('bấm Sửa → có lại nút + Cột tháp', await E(`!!document.getElementById('btnTwAdd')&&!document.querySelector('.le-twc input').disabled`));
  for (let i = 0; i < 6; i++) { await E(`document.getElementById('btnTwAdd').click()`); await sleep(60); }
  T('tối đa 6 cột', await E(`document.querySelectorAll('.le-twc').length`) === 6);
  T('nháp chưa lưu giữ cả cột tháp', await E(`(()=>{S.draftCtl.flush&&S.draftCtl.flush();return 1})()`) && await E(`Object.keys(localStorage).some(k=>/"towers":\\["Tháp A2","Tháp B2","Tháp A"/.test(localStorage.getItem(k)))`), await E(`Object.keys(localStorage)`));
  await E(`if(S.draftCtl){S.draftCtl.clear();S.draftCtl=null}1`);
  T('không có lỗi console', !pg.logs.length, pg.logs);
  await E(`doExport('bbgh',${JSON.stringify(dl.id)},'pdf')`); await sleep(1800); await pg.shot(SHOT + '/s176_2_bbgh.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

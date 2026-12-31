// Bản 105: giữ chế độ sửa khi đồng bộ vẽ lại; nút Cột ▾ ẩn / hiện Model, Quy cách; cột Model khi in; SĐT người nhận; chứng từ kèm theo mới; CNXX mỗi dòng 1 file.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2800); await NOPOP(); };
  const ST = () => E(`({locked:!!(S.viewLock&&S.viewLock.locked), save:[...document.querySelectorAll('#acts button')].filter(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).length, edit:!!document.getElementById('btnEdit')&&!document.getElementById('btnEdit').hidden})`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Cơ điện Đoàn Nhất', phone: '0909 911 004' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Mô hình chùa Quan Âm Nam Hải Cần Giờ', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'VTCCVCG00053', sign_date: '2026-12-01', vat_pct: 10 }, items: [{ name: 'Bảng nội quy PCCC, Kích thước 600x400 Mica trong dày 3mm', brand: 'Ha to - Việt Nam', unit: 'Cái', qty: 41, price: 150000 }, { name: 'Bảng tiêu lệnh PCCC, Kích thước 400x85mm Mica trong dày 3mm', brand: 'Ha to - Việt Nam', unit: 'Cái', qty: 41, price: 120000 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items;
  // phiếu cũ: ghi số máy vào ô Người nhận (lưu thẳng bảng, như dữ liệu trước bản 105)
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-12', status: 'DA_GIAO', deliverer: 'Mr. Toàn', place: 'Dự án Vinhome Green Paradise', receiver: 'x' }, items: its.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: 'Cái', qty: 41 })) })).data.delivery;
  await E(`(()=>{const t=readTable_('DELIVERIES').find(x=>x.id===${JSON.stringify(dl.id)});upsert_('DELIVERIES',Object.assign({},t,{receiver:'0777.725.416',receiver_phone:''}));bump_('DELIVERIES');return 1})()`);
  const ct = (await A('save', { table: 'certs', rec: { project_id: pj.id, doc_id: po.id, delivery_id: dl.id, issue_date: '2026-12-12', items: [{ name: 'Bảng nội quy PCCC', qty: 41, unit: 'Cái', params: [] }, { name: 'Bảng tiêu lệnh PCCC', qty: 41, unit: 'Cái', params: [] }] } })).data;
  const cid = (ct.cert || ct).id;

  console.log('— 1. Phiếu giao: bấm Sửa, đồng bộ vẽ lại trang → vẫn đang sửa');
  await go('#/delivery/' + dl.id);
  let s = await ST(); T('mở phiếu đã lưu: chế độ xem (có Sửa, ẩn Lưu)', s.locked && s.edit && !s.save, s);
  await E(`document.getElementById('btnEdit').click();1`); await sleep(400);
  await E(`MEMO={};route();1`); await sleep(2800); await NOPOP();
  s = await ST(); T('sau khi trang vẽ lại (đồng bộ): vẫn mở khóa, nút Lưu còn', !s.locked && s.save > 0 && !s.edit, s);
  const rv = await E(`({r:document.querySelector('#dlHead input[aria-label="Người nhận"], #view label input')&&[...document.querySelectorAll('#view .fg label')].map(l=>[(l.querySelector('.fl')||l).textContent.trim(),(l.querySelector('input')||{}).value]).filter(x=>/Người nhận|SĐT người nhận/.test(x[0]))})`);
  T('phiếu cũ ghi số vào ô Người nhận → hiện tách: Người nhận trống, SĐT người nhận 0777.725.416', JSON.stringify(rv.r).includes('"SĐT người nhận","0777.725.416"'), rv);
  await E(`(()=>{const l=[...document.querySelectorAll('#view .fg label')].find(l=>(l.querySelector('.fl')||l).textContent.trim().startsWith('Người nhận'));const i=l.querySelector('input');i.value='Anh Hải';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await E(`document.querySelector('#acts details,#dlPrint details')&&0;1`);
  await pg.shot(SHOT + '/s105_1_phieu_giao_sua.png');
  await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(1500);
  if (await E(`!!document.querySelector('#modals .ov')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>/Vẫn lưu/.test(b.textContent)).click();1`); await sleep(1500); }
  await sleep(1500); await NOPOP();
  await go('#/delivery/' + dl.id);
  s = await ST(); T('bấm Lưu xong, mở lại phiếu → chế độ xem (không giữ sửa)', s.locked && s.edit, s);
  const g = (await A('get', { table: 'deliveries', id: dl.id })).data; const gd = g.delivery || g;
  T('đã lưu: Người nhận Anh Hải, SĐT 0777.725.416', gd.receiver === 'Anh Hải' && gd.receiver_phone === '0777.725.416', { r: gd.receiver, p: gd.receiver_phone });

  console.log('— 2. Chứng từ kèm theo có "Phiếu chứng nhận xuất xưởng & chất lượng"');
  T('có trong danh sách chọn', await E(`ATT_NAMES.includes('Phiếu chứng nhận xuất xưởng & chất lượng')`));

  console.log('— 3. Nút Cột ▾: ẩn / hiện Model, Quy cách (nhớ trên máy)');
  const LE = `document.querySelector('#view table.le')`;
  const th = () => E(`[...${LE}.querySelectorAll('thead th')].map(t=>t.textContent.trim())`);
  T('phiếu giao (chế độ xem) vẫn có nút Cột và bấm được', await E(`!!document.getElementById('btnLeCols') && !document.getElementById('btnLeCols').disabled`));
  await E(`document.getElementById('btnLeCols').click();1`); await sleep(200);
  const mi = await E(`['model','spec'].map(k=>document.querySelector('.lf-r[data-k='+k+'] .on').textContent)`);
  T('ngăn trường hiển thị (bản 211): Model đang Luôn hiện, Quy cách trong mục Thêm (phiếu giao ẩn sẵn khi trống)', mi.join() === 'Luôn hiện,Trong mục Thêm', mi);
  await E(`document.querySelector('.lf-r[data-k=model] [data-v=h]').click();document.getElementById('lfCus').click();1`); await sleep(700);
  T('bỏ tick Model → cột Model ẩn', !(await th()).includes('Model'), await th());
  await go('#/delivery/' + dl.id);
  T('mở lại trang: vẫn ẩn Model (nhớ theo khách)', !(await th()).includes('Model'), await th());
  await E(`document.getElementById('btnLeCols').click();1`); await sleep(200); await E(`document.querySelector('.lf-r[data-k=model] [data-v=s]').click();document.getElementById('lfCus').click();1`); await sleep(700);
  T('tick lại Model → hiện lại', (await th()).includes('Model'), await th());

  console.log('— 4. Cột Model khi in (In / Xuất)');
  await E(`localStorage.setItem('hato_print_forms','["bbgh"]');document.getElementById('btnDlPrint').click();1`); await sleep(3000);
  const pmi = await E(`(()=>{const s=document.getElementById('pvModel');return s.closest('label').textContent+'|'+s.options[s.selectedIndex].text})()`);
  T('khung In / Xuất có ô "Cột Model khi in", đang Tự động', /Cột Model khi in/.test(pmi) && /\|Tự động/.test(pmi), pmi);
  let fr = await E(`(document.querySelector('#modals iframe')||{}).srcdoc||''`);
  T('BBGH: mọi dòng trống model → tự động không in cột Model; Hãng/Xuất xứ 2 dòng; Đại diện Anh Hải, ĐT 0777.725.416', !/>Model<\/th>/.test(fr) && /Ha to<br>Việt Nam/.test(fr) && /Đại diện: Anh Hải/.test(fr) && /Điện thoại: 0777\.725\.416/.test(fr), (fr.match(/Đại diện:[^<]*/) || [''])[0]);
  await E(`(()=>{const s=document.getElementById('pvModel');s.value='1';s.dispatchEvent(new Event('change'));return 1})()`); await sleep(2500);
  fr = await E(`document.querySelector('#modals iframe').srcdoc`);
  T('chọn "Luôn in" ngay trong xem trước → có cột Model', />Model<\/th>/.test(fr));
  await pg.shot(SHOT + '/s105_2_bbgh.png');
  await E(`(()=>{const s=document.getElementById('pvModel');s.value='';s.dispatchEvent(new Event('change'));return 1})()`); await sleep(1500);
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);

  console.log('— 5. Chứng nhận xuất xưởng: mỗi dòng 1 file');
  await E(`doExport('cnxx', ${JSON.stringify(cid)}, 'pdf');1`); await sleep(1500);
  const pk = await E(`(()=>{const m=document.getElementById('cnxxPick');return m?{rows:m.querySelectorAll('tbody tr').length,btn:[...document.querySelectorAll('#modals button')].map(b=>b.textContent.trim())}:null})()`);
  T('2 dòng → bảng chọn từng dòng (PDF / Word) + Word tất cả (zip)', pk && pk.rows === 2 && pk.btn.includes('Word tất cả (zip)'), pk);
  await NOPOP(); await pg.shot(SHOT + '/s105_3_cnxx.png');
  await E(`[...document.querySelectorAll('#cnxxPick button')].find(b=>b.textContent==='PDF').click();1`); await sleep(2500);
  fr = await E(`[...document.querySelectorAll('#modals iframe')].pop().srcdoc`);
  T('in dòng 1: chỉ có Bảng nội quy', /Bảng nội quy/.test(fr) && !/Bảng tiêu lệnh/.test(fr));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.kill && c.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

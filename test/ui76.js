// Bản 76: bảng nhỏ "Chi tiết dòng" trên trang tờ khai (học từ ECUS): ◀ i / n ▶, PageUp/PageDown, các bước của dòng,
// gán mã (gõ / + Bảng giá) và gắn dự án ngay trong bảng; tờ khai đã lưu ghi mã xong mở lại đúng dòng. Không có công thức tiền mới.
const { launch, open } = require('./cdp'); const fs = require('fs'), path = require('path'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.ev(`(()=>{const v=viewLock;viewLock=function(o){const c=v(o);if(c&&c.locked)c.unlock();return c};return 1})()`);      // bản 104: bài này kiểm chức năng sửa → chứng từ đã lưu mở sẵn chế độ sửa (như bấm Sửa)
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  const b64 = n => fs.readFileSync(path.join(__dirname, 'fixtures', n)).toString('base64');
  await E(`window.__file=function(b,n){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new File([u],n)};1`);
  const it = (name, model, qty, price) => ({ name, model, unit: 'Cái', qty, price, cost: '', disc_pct: 0 });
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tyco','Sprinkler','Đầu phun sprinkler hướng lên 74°C K5.6','TY7126','Cái',450000,600000,'Đang bán'],[2,'Walter','Lăng phun','Lăng phun chữa cháy cố định DN100','FFM-1/FFM32','Cái',9000000,12000000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Long', short_name: 'Minh Long' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Minh Long', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: 'HĐ-ML-01', sign_date: '2026-11-20', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [it('Đầu phun sprinkler hướng lên 74°C', 'TY7126', 1100, 600000), it('Lăng phun chữa cháy cố định DN100', 'FFM-1', 1, 12000000)] })).data.doc;
  await E('reloadLookups()');
  T('dữ liệu thử đã tạo', !!(pj && hd));
  const rowsTk = `[...document.querySelectorAll('table.tkitems tbody tr')]`;
  const md = `[...document.querySelectorAll('#modals .md.tkln-md')].pop()`;
  const pos = () => E(`(${md}||{}).querySelector ? ${md}.querySelector('#tklnPos').textContent : ''`);
  const nMd = () => E(`document.querySelectorAll('#modals .ov').length`);

  console.log('— 1. Tờ khai đang xem lại (chưa lưu): mở bảng chi tiết, chuyển dòng');
  await E(`MEMO={};location.hash='#/imports'`); await sleep(1200);
  await E(`tkImportFiles([__file(${JSON.stringify(b64('tk_ecus_mau.xlsx'))},'ToKhaiHQ7N_QDTQ_100000000001.xlsx')])`); await sleep(2000);
  T('màn xem lại có nút số dòng "Xem chi tiết dòng 1" (giữ nhãn cho trình đọc màn hình)', await E(`${rowsTk}[0].querySelector('button.tkln-open').getAttribute('aria-label')==='Xem chi tiết dòng 1'`));
  const before = await E(`${rowsTk}.map(tr=>tr.querySelector('td.tkcost').textContent)`);
  await E(`${rowsTk}[0].querySelector('button.tkln-open').click()`); await sleep(500);
  T('bấm số dòng → mở bảng "Chi tiết dòng hàng", hiện "Dòng 1 / 4"', (await pos()) === 'Dòng 1 / 4', await pos());
  T('nút ◀ bị khóa ở dòng đầu, ▶ bấm được', await E(`${md}.querySelector('#tklnPrev').disabled && !${md}.querySelector('#tklnNext').disabled`));
  const cost1 = await E(`${md}.querySelector('.tkln-cost b').textContent`);
  T('giá vốn/đvt trong bảng = giá vốn ở bảng dòng hàng (432.140, không tính lại)', cost1 === before[0] && cost1 === '432.140', [cost1, before[0]]);
  T('có ô hướng dẫn các bước; dòng có mã gợi ý → bước đang làm là "Gắn dự án"', await E(`(()=>{const li=[...${md}.querySelectorAll('.tkln-guide li')];return li.length===3 && li[2].classList.contains('now') && li[1].classList.contains('done')})()`));
  T('con trỏ vào ô mã hàng khi mở bảng', await E(`document.activeElement && document.activeElement.id==='tklnCode'`));
  await pg.shot(SHOT + '/s76_1_chi_tiet_dong.png');
  await E(`${md}.querySelector('#tklnNext').click()`); await sleep(200);
  T('▶ → "Dòng 2 / 4", không mở thêm hộp thoại', (await pos()) === 'Dòng 2 / 4' && (await nMd()) === 1, [await pos(), await nMd()]);
  T('dòng 2 chưa có mã → nhãn "Chưa có mã", bước đang làm là "Gán mã"', await E(`/Chưa có mã/.test(${md}.querySelector('.tkln-nav').textContent) && ${md}.querySelectorAll('.tkln-guide li')[1].classList.contains('now')`));
  await E(`${md}.querySelector('#tklnCode').dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}))`); await sleep(200);
  T('PageDown → dòng 3', (await pos()) === 'Dòng 3 / 4', await pos());
  await E(`${md}.querySelector('#tklnCode').dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}))`); await sleep(200);
  await E(`${md}.querySelector('#tklnCode').dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}))`); await sleep(200);
  T('PageDown ở dòng cuối thì đứng yên (4 / 4), ▶ bị khóa', (await pos()) === 'Dòng 4 / 4' && await E(`${md}.querySelector('#tklnNext').disabled`), await pos());
  await E(`${md}.querySelector('#tklnCode').dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',bubbles:true}))`); await sleep(200);
  T('PageUp → dòng 3', (await pos()) === 'Dòng 3 / 4', await pos());
  // gõ mã tay ở dòng 3 → bảng dòng hàng cập nhật, đánh dấu "chưa lưu"
  await E(`(()=>{const i=${md}.querySelector('#tklnCode');i.value='sp0002';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  T('gõ mã trong bảng nhỏ → ô mã dòng 3 ở bảng chính = SP0002, nhãn "chưa lưu"', await E(`${rowsTk}[2].querySelector('input[type=text]').value==='SP0002' && /chưa lưu/.test(${rowsTk}[2].textContent)`), await E(`${rowsTk}[2].querySelector('input[type=text]').value`));
  // gắn dự án từ bảng nhỏ (dòng 1)
  await E(`${md}.querySelector('#tklnPrev').click()`); await sleep(150); await E(`${md}.querySelector('#tklnPrev').click()`); await sleep(150);
  T('◀ hai lần → dòng 1', (await pos()) === 'Dòng 1 / 4', await pos());
  await E(`${md}.querySelector('#tklnAlloc').click()`); await sleep(900);
  T('"Gắn dự án" mở hộp chọn dòng HĐ chồng lên bảng nhỏ', (await nMd()) === 2 && await E(`/cùng model/.test(document.querySelectorAll('#modals .ov')[1].querySelector('tbody tr').textContent)`));
  await E(`(()=>{const tr=document.querySelectorAll('#modals .ov')[1].querySelector('tbody tr');tr.querySelector('input[type=checkbox]').click();const q=tr.querySelector('input[data-num]')||tr.querySelector('input[type=number]');q.value=1100;q.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await E(`[...document.querySelectorAll('#modals .ov')[1].querySelectorAll('.mf button')].find(b=>b.textContent==='Gắn các dòng đã chọn').click()`); await sleep(500);
  T('gắn xong quay về bảng nhỏ: hiện dòng gắn HĐ-ML-01… SL 1.100, nhãn "Đã gắn 1.100/1.100"', (await nMd()) === 1 && await E(`/1\\.100/.test(${md}.querySelector('.tkln-sec table').textContent) && /Đã gắn 1\\.100\\/1\\.100/.test(${md}.querySelector('.tkln-nav').textContent)`), await E(`${md}.querySelector('.tkln-nav').textContent`));
  T('dòng 1 đã đủ → báo "Dòng này đã xong"', await E(`/Dòng này đã xong/.test(${md}.querySelector('.tkln-guide').textContent)`));
  T('bảng "Gắn cho dự án" ở trang cũng cập nhật', await E(`/1\\.100/.test([...document.querySelectorAll('.card')].find(c=>/Gắn cho dự án/.test(c.querySelector('h3')?c.querySelector('h3').textContent:'')).textContent)`));
  await pg.shot(SHOT + '/s76_2_gan_du_an_trong_bang.png');
  // Lưu tờ khai từ bảng nhỏ (Ctrl+S → nút chính của hộp thoại)
  T('bảng nhỏ có nút chính "Lưu tờ khai"', await E(`${md}.querySelector('.mf button.pri').textContent==='Lưu tờ khai'`));
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,bubbles:true}))`); await sleep(2500);
  const saved = await E('location.hash');
  T('Ctrl+S trong bảng nhỏ → lưu tờ khai, chuyển sang tờ khai đã lưu', /^#\/import\/TK/.test(saved) && (await nMd()) === 0, saved);
  const tkId = saved.split('/')[2];
  let g = (await A('importGet', { id: tkId })).data;
  T('đã ghi: dòng 3 mã SP0002 (gõ trong bảng nhỏ), dòng 1 gắn 1.100', g.items[2].item_code === 'SP0002' && g.allocs.length === 1 && g.allocs[0].qty === 1100, [g.items.map(x => x.item_code), g.allocs.map(a => a.qty)]);
  let dh = (await A('get', { table: 'docs', id: hd.id })).data;
  T('giá vốn 432.140 tự điền vào dòng HĐ như cũ', dh.items.find(x => x.model === 'TY7126').cost === 432140, dh.items.map(x => x.cost));

  console.log('— 2. Tờ khai đã lưu: "+ Bảng giá" trong bảng nhỏ ghi mã ngay, mở lại đúng dòng');
  await E(`MEMO={};route()`); await sleep(1500);
  await E(`${rowsTk}[1].querySelector('td.tkd').click()`); await sleep(500);
  T('bấm vào ô mô tả cũng mở bảng nhỏ (dòng 2)', (await pos()) === 'Dòng 2 / 4', await pos());
  await E(`${md}.querySelector('#tklnCat').click()`); await sleep(1000);
  await E(`(()=>{const ov=[...document.querySelectorAll('#modals .ov')].pop();ov.querySelector('tbody tr').querySelectorAll('input[type=text]')[2].value='Phụ kiện';[...ov.querySelectorAll('.mf button')].find(b=>b.textContent==='Thêm vào Bảng giá').click()})()`); await sleep(3000);
  g = (await A('importGet', { id: tkId })).data;
  const code2 = g.items[1].item_code;
  T('mã mới ghi ngay vào tờ khai (dòng 2)', /^SP\d+/.test(code2), g.items.map(x => x.item_code));
  T('sau khi ghi, bảng nhỏ mở lại đúng dòng 2 với mã mới', (await pos()) === 'Dòng 2 / 4' && await E(`${md}.querySelector('#tklnCode').value`) === code2 && (await nMd()) === 1, [await pos(), await nMd()]);
  T('chỉ còn 1 hộp thoại, không nhân đôi', (await nMd()) === 1);
  // bỏ gắn trong bảng nhỏ
  await E(`${md}.querySelector('#tklnPrev').click()`); await sleep(200);
  await E(`${md}.querySelector('.tkln-sec table button.dng').click();document.querySelector('.pop.ask .pri').click()`); await sleep(300);
  T('✕ bỏ gắn trong bảng nhỏ → dòng 1 còn "Đã gắn 0/1.100", bảng trang cập nhật', await E(`/Đã gắn 0\\/1\\.100/.test(${md}.querySelector('.tkln-nav').textContent) && /Chưa gắn dòng nào/.test([...document.querySelectorAll('.card')].find(c=>/Gắn cho dự án/.test(c.querySelector('h3')?c.querySelector('h3').textContent:'')).textContent)`));
  // Esc đóng, trả con trỏ
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(300);
  T('Esc đóng bảng nhỏ', (await nMd()) === 0);
  T('chưa lưu thì chưa ghi việc bỏ gắn (vẫn 1 dòng gắn trên máy chủ)', (await A('importGet', { id: tkId })).data.allocs.length === 1);
  T('không đổi giá vốn bảng dòng hàng sau các thao tác', JSON.stringify(await E(`${rowsTk}.map(tr=>tr.querySelector('td.tkcost').textContent)`)) === JSON.stringify(before));

  console.log('— 3. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`MEMO={};route()`); await sleep(1500);
  await E(`${rowsTk}[0].querySelector('button.tkln-open').click()`); await sleep(500);
  const mob = await E(`(()=>{const m=${md};const r=m.getBoundingClientRect();const g=m.querySelector('.tkln-main');const mb=m.querySelector('.mb');const r2=m.querySelector('.tkln-right').getBoundingClientRect();return {w:r.width,cols:getComputedStyle(g).gridTemplateColumns.split(' ').length,over:document.documentElement.scrollWidth>window.innerWidth+1,inner:mb.scrollWidth>mb.clientWidth+1,right:Math.round(r2.right),mdr:Math.round(r.right)}})()`);
  T('điện thoại: bảng nhỏ vừa màn hình, 1 cột, không tràn ngang (cả trong hộp)', mob.w <= 390 && mob.cols === 1 && !mob.over && !mob.inner && mob.right <= mob.mdr, mob);
  await pg.shot(SHOT + '/s76_3_dien_thoai.png');
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

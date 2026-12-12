// Bản 108: xem tệp đính kèm ngay trong app — 👁 / bấm tên → khung xem (ảnh: phóng to, xoay; PDF: khung PDF), ◀ ▶ / phím ← →, Word/Excel qua Drive.
const { launch, open } = require('./cdp'); const fs = require('fs'), path = require('path'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', FX = n => fs.readFileSync(path.join(__dirname, 'fx', n), 'utf8').trim();
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách GT 108' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án GT 108', customer_id: cu.id } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-02', vat_pct: 10 }, items: [{ name: 'Bảng nội quy', unit: 'Cái', qty: 2, price: 100000 }] })).data.doc;
  const up = (name, mime, b64) => E(`raw('uploadFile',${JSON.stringify({ project_id: pj.id, doc_id: po.id, name, mime, base64: b64 })}).then(r=>r&&r.id)`);
  T('tải lên ảnh chụp BBGH', !!(await up('BBGH_anh_chup.png', 'image/png', FX('anh.png.b64'))));
  T('tải lên PDF', !!(await up('BBGH_GH2612-001.pdf', 'application/pdf', FX('bbgh.pdf.b64'))));
  T('tải lên Word', !!(await up('HopDong_ky.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'UEsDBAo=')));
  await E(`MEMO={};location.hash='#/doc/${po.id}/files'`); await sleep(3000);
  const nb = await E(`document.querySelectorAll('#docFiles button.fview').length`);
  T('Hồ sơ tệp: mỗi tệp có nút 👁 Xem', nb === 3, nb);
  // mở tệp ảnh
  await E(`[...document.querySelectorAll('#docFiles .fncell')].find(x=>/anh_chup/.test(x.textContent)).querySelector('button.fview').click();1`); await sleep(1500);
  let v = await E(`(()=>{const im=document.getElementById('fvImg');return {t:document.querySelector('#modals .ov:last-child .mh b').textContent,img:!!im&&im.naturalWidth,pos:document.getElementById('fvPos').textContent,info:document.getElementById('fvInfo').textContent,tools:document.querySelectorAll('#fvTools button').length}})()`);
  T('ảnh hiện ngay trong khung xem (đọc từ Drive), có tên tệp', v.img === 400 && /BBGH_anh_chup\.png/.test(v.t), v);
  T('có phóng to / thu nhỏ / xoay / vừa khung', v.tools === 4, v);
  await E(`document.querySelector('#fvTools button[aria-label="Phóng to"]').click();document.querySelector('#fvTools button[aria-label="Xoay 90°"]').click();1`); await sleep(300);
  T('bấm Phóng to + Xoay → ảnh to hơn, xoay 90°', /scale\(1\.25\) rotate\(90deg\)/.test(await E(`document.getElementById('fvImg').style.transform`)));
  await pg.shot(SHOT + '/s108_1_xem_anh.png');
  // chuyển tệp
  const order = await E(`[...document.querySelectorAll('#docFiles .fncell a')].map(a=>a.textContent)`), ip = order.indexOf('BBGH_GH2612-001.pdf'), ia = order.indexOf('BBGH_anh_chup.png');
  for (let k = 0; k < Math.abs(ip - ia); k++) { await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'${ip > ia ? 'ArrowRight' : 'ArrowLeft'}',bubbles:true}));1`); await sleep(1200); }
  v = await E(`({t:document.querySelector('#modals .ov:last-child .mh b').textContent,fr:(document.getElementById('fvFrame')||{}).src||'',pos:document.getElementById('fvPos').textContent})`);
  T('phím ← / → chuyển sang tệp PDF, hiện trong khung PDF', /BBGH_GH2612-001\.pdf/.test(v.t) && /^blob:/.test(v.fr), v);
  await pg.shot(SHOT + '/s108_2_xem_pdf.png');
  // Word
  const iw = order.indexOf('HopDong_ky.docx');
  await E(`document.querySelector('#modals .ov:last-child').remove();1`);
  await E(`[...document.querySelectorAll('#docFiles .fncell a')][${iw}].click();1`); await sleep(1000);
  v = await E(`document.getElementById('fvBody').textContent`);
  T('Word ở chế độ thử: báo chỉ xem được với Drive thật (bản thật mở trang xem trước Drive)', /Word \/ Excel chỉ xem được/.test(v), v);
  T('bấm tên tệp cũng mở khung xem (không mở tab mới)', await E(`!!document.getElementById('fileView')`));
  const nv = await E(`(()=>{const p=document.getElementById('fvPrev'),n=document.getElementById('fvNext');return [p.disabled,n.disabled,document.getElementById('fvPos').textContent]})()`);
  T('nút ◀ ▶ khóa đúng ở đầu / cuối danh sách', (iw === 0 ? nv[0] : !nv[0]) && (iw === 2 ? nv[1] : !nv[1]) && nv[2] === (iw + 1) + ' / 3', nv);
  console.log('— Hàm nhận diện tệp');
  const k = await E(`[fileKindOf({name:'a.PDF'}),fileKindOf({name:'b.jpeg'}),fileKindOf({name:'c.xlsx'}),fileKindOf({name:'d.zip'}),fileDriveId('https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=drivesdk'),fileDriveId('pending-abc')].join('|')`);
  T('nhận đúng PDF / ảnh / Office / khác; lấy mã tệp Drive từ đường dẫn', k === 'pdf|img|office|other|1AbCdEfGhIjKlMn|', k);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

// Bản 56 — điện thoại: chụp ảnh chứng từ (nén ~300 KB) gắn vào dự án / phiếu giao (BBGH) / HĐ / đơn mua
// Phần 1 ghi lại hành vi bản 55 cần giữ (PART1=1 chạy được trên bản 55): tải tệp qua ô chọn tệp ở phiếu giao và tab Tệp.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const add = n => E(`addD(today(),${n})`), go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2200); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  // Ảnh thử: vẽ trên canvas (w×h, nhiễu để khó nén) → File; gán vào ô tệp như người dùng chọn / chụp
  await E(`window.__mkImg=function(w,h,name,type,noise){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');const g=x.createImageData(w,h);for(let i=0;i<g.data.length;i+=4){const v=noise?Math.random()*255:((i/4)%w)*255/w;g.data[i]=v;g.data[i+1]=noise?Math.random()*255:128;g.data[i+2]=noise?Math.random()*255:200;g.data[i+3]=255;}x.putImageData(g,0,0);x.fillStyle='#000';x.font='60px sans-serif';x.fillText('BIEN BAN GIAO HANG',40,120);return new Promise(r=>cv.toBlob(b=>r(new File([b],name,{type:type||'image/png'})),type||'image/png',0.98));};
    window.__setFiles=async function(inp,files){const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));};1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây lắp An Phú Gia' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu nhà ở An Phú Gia block B', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: 'HĐ-APG-01', sign_date: await add(-10), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: 'Bình chữa cháy bột ABC 4kg', unit: 'Bình', qty: 10, price: 300000 }] })).data.doc;
  const hdI = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const dv = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-1), status: 'DA_GIAO', place: 'Block B' }, items: [{ doc_id: hd.id, doc_item_id: hdI.id, name: hdI.name, unit: 'Bình', qty: 4 }], force: true })).data.delivery;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  const files = async () => (await A('list', { table: 'files', project_id: pj.id })).data;

  console.log('— 1. Hành vi bản 55: tải tệp qua ô chọn tệp');
  await go('#/delivery/' + dv.id, 2600);
  await E(`(async()=>{const card=[...document.querySelectorAll('#view .card')].find(c=>/Tệp đính kèm/.test(c.textContent));const inp=card.querySelector('input[type=file]');await __setFiles(inp,[await __mkImg(400,300,'bbgh_scan.png')]);[...card.querySelectorAll('button')].find(b=>b.textContent==='Tải lên').click();})()`); await sleep(2500);
  let fs = await files();
  T('phiếu giao: tải ảnh → gắn đúng phiếu giao, loại BBGH, giữ tên', fs.length === 1 && fs[0].ref_type === 'delivery' && fs[0].ref_id === dv.id && fs[0].kind === 'BBGH' && fs[0].name === 'bbgh_scan.png', fs);
  await go('#/project/' + pj.id + '/files', 2600);
  await E(`(async()=>{const inp=document.querySelector('#view input[type=file]');await __setFiles(inp,[await __mkImg(200,200,'ban_ve.png')]);[...document.querySelectorAll('#view button')].find(b=>b.textContent==='Tải lên').click();})()`); await sleep(2500);
  fs = await files();
  T('tab Tệp: tải tệp chung của dự án', fs.length === 2 && fs.some(f => f.name === 'ban_ve.png' && !f.ref_id && !f.doc_id), fs);
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }

  console.log('— 2. Nén ảnh');
  const sh = await E(`(async()=>{const f=await __mkImg(3000,2200,'IMG_0001.jpg','image/jpeg',true);const r=await imgShrink(f);const bm=await createImageBitmap(r);return {in:f.size,out:r.size,type:r.type,name:r.name,w:bm.width,h:bm.height}})()`);
  T('ảnh 3000×2200 nhiễu (' + Math.round(sh.in / 1024) + ' KB) → JPEG ≤ 300 KB (' + Math.round(sh.out / 1024) + ' KB)', sh.out <= 300 * 1024 && sh.type === 'image/jpeg', sh);
  T('ảnh nhiễu (ca xấu nhất): thu nhỏ thêm cho vừa 300 KB, giữ tỷ lệ', sh.w <= 1600 && Math.abs(sh.h / sh.w - 2200 / 3000) < 0.01, sh);
  const sd = await E(`(async()=>{const f=await __mkImg(3000,2200,'IMG_0002.png','image/png');const r=await imgShrink(f);const bm=await createImageBitmap(r);return {out:r.size,w:bm.width,h:bm.height,name:r.name}})()`);
  T('ảnh chứng từ thường 3000×2200 → cạnh dài đúng 1600px, đuôi .jpg', sd.w === 1600 && Math.abs(sd.h - Math.round(2200 * 1600 / 3000)) <= 1 && sd.out <= 300 * 1024 && sd.name === 'IMG_0002.jpg', sd);
  const sm = await E(`(async()=>{const f=await __mkImg(300,200,'nho.jpg','image/jpeg');const r=await imgShrink(f);return {same:r===f,out:r.size}})()`);
  T('ảnh đã nhỏ (< 300 KB, ≤ 1600px) → giữ nguyên, không nén lại', sm.same, sm);
  const pdf = await E(`(async()=>{const f=new File(['%PDF-1.4'],'hd.pdf',{type:'application/pdf'});const r=await imgShrink(f);return r===f})()`);
  T('tệp không phải ảnh (PDF) → giữ nguyên', pdf);
  const broken = await E(`(async()=>{const f=new File(['khong phai anh'],'hong.jpg',{type:'image/jpeg'});try{await imgShrink(f);return 'no-error'}catch(e){return e.message}})()`);
  T('ảnh hỏng → báo lỗi tiếng Việt, không tải bản lỗi', /Không đọc được ảnh hong\.jpg/.test(broken), broken);
  const nm = await E(`photoName('BBGH','GH2612-001',new Date(2026,11,1,9,5),2)`);
  T('tên tệp: loại_mã_ngày_giờ_số.jpg', nm === 'BBGH_GH2612-001_20261201_0905_2.jpg', nm);

  console.log('— 3. Nút Chụp ảnh trên điện thoại');
  await E(`S.draftCtl&&S.draftCtl.clear()`);       // phần 1 có bấm Tải lên
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/delivery/' + dv.id, 2600);
  const pb = await E(`(()=>{const b=document.querySelector('#btnPhotoTop');const i=document.querySelector('#view input.photo-in');return {b:!!b,t:b&&b.textContent,acc:i&&i.accept,cap:i&&i.getAttribute('capture')}})()`);
  await E(`[...document.querySelectorAll('#view .card')].find(c=>/Tệp đính kèm/.test(c.textContent)).querySelector('.btnPhoto').click()`); await sleep(1500);
  T('mở phiếu giao rồi bấm Chụp ảnh (chưa sửa gì) → không sinh "bản nháp chưa lưu"', !(await E(`!!DR.all()['delivery/${dv.id}']`)));
  T('phiếu giao: nút "Chụp BBGH" trên thanh nút, ô ảnh mở camera sau', pb.b && /Chụp/.test(pb.t) && pb.acc === 'image/*' && pb.cap === 'environment', pb);
  await NOTOAST(); await pg.shot(SHOT + '/ui56_giao_dt.png');
  await E(`(async()=>{const i=document.querySelector('#view input.photo-in');await __setFiles(i,[await __mkImg(2400,3200,'image.jpg','image/jpeg',true),await __mkImg(2400,3200,'image.jpg','image/jpeg',true)]);})()`); await sleep(5000);
  fs = (await files()).filter(f => f.ref_id === dv.id);
  T('chụp 2 ảnh → 2 tệp gắn phiếu giao, loại BBGH, tên theo mã phiếu', fs.length === 3 && fs.filter(f => /^BBGH_GH\d{4}-\d{3}_\d{8}_\d{4}_[12]\.jpg$/.test(f.name)).length === 2 && fs.every(f => f.kind === 'BBGH'), fs.map(f => [f.name, f.kind]));
  T('mỗi ảnh ≤ 300 KB', fs.filter(f => /^BBGH_/.test(f.name)).every(f => f.size <= 300 * 1024), fs.map(f => f.size));
  T('danh sách tệp trên trang cập nhật ngay', await E(`[...document.querySelectorAll('#view .card')].find(c=>/Tệp đính kèm/.test(c.textContent)).querySelectorAll('tbody tr').length`) === 3);
  await E(`[...document.querySelectorAll('#view .card')].find(c=>/Tệp đính kèm/.test(c.textContent)).scrollIntoView()`); await sleep(300);
  await NOTOAST(); await pg.shot(SHOT + '/ui56_giao_dt_sau.png');
  await go('#/project/' + pj.id + '/files', 2600);
  T('tab Tệp: có nút Chụp ảnh, gắn theo ô "Gắn vào" đang chọn', await E(`!!document.querySelector('#view .btnPhoto')`));
  await E(`(()=>{const s=[...document.querySelectorAll('#view select')].find(s=>[...s.options].some(o=>o.value==='doc:${hd.id}'));s.value='doc:${hd.id}';s.dispatchEvent(new Event('change'))})()`);
  await E(`(async()=>{const i=document.querySelector('#view input.photo-in');await __setFiles(i,[await __mkImg(1200,900,'IMG_2001.jpg','image/jpeg')]);})()`); await sleep(3500);
  fs = await files();
  const hf = fs.find(f => f.doc_id === hd.id);
  T('ảnh gắn vào HĐ đã chọn, tên theo mã HĐ', hf && /^HD_HD\d{4}-\d{3}_/.test(hf.name), fs.map(f => [f.name, f.doc_id]));
  await NOTOAST(); await pg.shot(SHOT + '/ui56_tep_dt.png');
  await go('#/doc/' + hd.id, 2800);
  T('trang HĐ: thẻ tệp có nút Chụp ảnh', await E(`!!document.querySelector('#view .btnPhoto')`));
  await go('#/doc/new?project=' + pj.id + '&type=PO', 2800);
  await E(`(async()=>{const i=document.querySelector('#view input.photo-in');await __setFiles(i,[await __mkImg(2000,1500,'IMG_3001.jpg','image/jpeg',true)]);})()`); await sleep(2500);
  const pend = await E(`[...document.querySelectorAll('#view .card')].find(c=>/Tệp đính kèm/.test(c.textContent)).textContent`);
  T('văn bản chưa lưu: ảnh chụp nén xong đưa vào danh sách chờ (tải khi Lưu)', /PO_moi_\d{8}_\d{4}_1\.jpg/.test(pend) && /KB/.test(pend), pend.slice(0, 200));
  await E(`S.draftCtl&&S.draftCtl.clear()`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await go('#/delivery/' + dv.id, 2600);
  T('máy tính: vẫn có nút (chọn ảnh từ máy), không tràn hàng nút', await E(`!!document.querySelector('#btnPhotoTop')`));
  const errs = (pg.logs || []).filter(x => !/ERR_TUNNEL|favicon|fonts\.g/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

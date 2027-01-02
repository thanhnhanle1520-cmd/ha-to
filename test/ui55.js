// Bản 55 — giao diện: nút Nhân bản (HĐ / PO, đơn mua), Gắn theo mã ở tờ khai, Tin Zalo (giao hàng, đơn mua), tab Dòng thời gian
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const NOTOAST = pg => pg.ev(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const add = n => E(`addD(today(),${n})`), go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2200); };
  const btn = async (sel) => E(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b)return false;b.click();return true})()`);
  const FI = l => `(()=>{const x=[...document.querySelectorAll('#view label, #view .flab')].find(x=>x.querySelector('.fl')&&x.querySelector('.fl').textContent.trim()===${JSON.stringify(l)});if(!x)return {};return x.querySelector('select.ss-sel')||x.querySelector('input,select,textarea')})()`;
  const okBtn = async () => { await E(`document.querySelector('#modals .ov:last-child .mf button.pri').click()`); await sleep(1500); };
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],
    [1,'Tomoken','Bình','Bình chữa cháy bột ABC 4kg','MFZL4','Bình',250000,360000,'Đang bán'],[2,'Hochiki','Báo cháy','Đầu báo khói quang','SLR-24','Cái',400000,650000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cat = (await A('catalogList', { q: '', size: 50 })).data.rows, X = cat.find(x => x.model === 'MFZL4').code, Y = cat.find(x => x.model === 'SLR-24').code;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Cơ điện Lạc Hồng' } })).data;
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Trường tiểu học Lạc Hồng', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Bệnh viện Lạc Hồng cơ sở 2', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const L = (code, name, qty, price, unit) => ({ code, name, unit: unit || 'Cái', qty, price, cost: '', disc_pct: 0 });
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: p1.id, doc_no: 'HĐ-LH-01', sign_date: await add(-12), terms: [{ name: 'Tạm ứng', pct: 40, days: 0 }, { name: 'Còn lại', pct: 60, days: 30 }] },
    items: [L(X, 'Bình chữa cháy bột ABC 4kg', 12, 360000, 'Bình'), L(Y, 'Đầu báo khói quang', 8, 650000), L('', 'Chi phí lắp đặt', 1, 2000000, 'Gói')] })).data.doc;
  const hdIts = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Hưng Phát' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: await add(-9), eta: await add(3), vat_pct: 10, status: 'DA_DAT', note: 'Giao tại kho Thủ Đức' }, items: [{ project_id: p1.id, doc_id: hd.id, doc_item_id: hdIts[0].id, code: X, name: 'Bình chữa cháy bột ABC 4kg', model: 'MFZL4', brand: 'Tomoken', unit: 'Bình', qty: 12, price: 240000 }] })).data.purchase;
  const tk = (await A('importSave', { rec: { decl_no: '107700055901', reg_date: await add(-5), release_date: await add(-4), exporter_name: 'Hochiki Asia Pacific' }, items: [{ line_no: 1, description: 'Smoke detector SLR-24', model: 'SLR-24', qty: 20, unit: 'Cái', item_code: Y, tax_value: 7000000, nk_amount: 700000 }] })).data;
  const tkId = tk.id || tk.decl.id;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Nhân bản HĐ / PO');
  await go('#/doc/' + hd.id); await SUA();
  T('trang HĐ có nút "Nhân bản"', await E(`(()=>{const m=document.getElementById('btnDocMore');if(!m)return false;m.click();const r=!!document.getElementById('miDocCopy');m.click();return r})()`));
  await btn('#btnDocMore'); await sleep(200); await btn('#miDocCopy'); await sleep(400);
  const mc = await E(`(()=>{const o=document.querySelector('#modals .ov:last-child');const s=o.querySelectorAll('select');return {t:o.querySelector('h3,.mh')&&o.textContent.slice(0,40),p:s[0].value,ty:s[1].value,hint:o.querySelector('#copyHint').textContent}})()`);
  T('hộp nhân bản: mặc định cùng dự án, loại PO (dự án đã có HĐ)', mc.p === p1.id && mc.ty === 'PO', mc);
  await E(`(()=>{const s=document.querySelectorAll('#modals .ov:last-child select')[1];s.value='HD';s.dispatchEvent(new Event('change'))})()`);
  T('chọn HĐ cùng dự án → nhắc dự án đã có HĐ', /đã có Hợp đồng/.test(await E(`document.querySelector('#copyHint').textContent`)));
  await E(`(()=>{const s=document.querySelectorAll('#modals .ov:last-child select')[1];s.value='PO';s.dispatchEvent(new Event('change'))})()`);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_copy_modal.png');
  await okBtn(); await sleep(1500);
  const cp = await E(`({h:location.hash,title:document.querySelector('#title, h1, .ttl')?document.querySelector('#title, h1, .ttl').textContent:'',note:!!document.querySelector('#copyNote'),no:${FI('Số PO')}.value,sd:${FI('Ngày ký')}.value,rows:document.querySelectorAll('table.le tbody tr').length})`);
  T('mở màn tạo PO điền sẵn (chưa lưu) + ghi chú bản sao', /doc\/new\?.*copy=/.test(cp.h) && cp.note, cp);
  T('số PO, ngày ký để trống', cp.no === '' && cp.sd === '', cp);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_copy_po.png');
  await E(`(()=>{const i=${FI('Số PO')};i.value='PO-LH-02';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await E(`[...document.querySelectorAll('#acts button, .acts button, button')].find(b=>b.textContent==='Lưu').click()`); await sleep(2500);
  const docs = (await A('list', { table: 'docs', project_id: p1.id })).data;
  const po = docs.find(x => x.type === 'PO');
  T('bấm Lưu → PO mới, mã mới, số PO đã gõ', po && po.doc_no === 'PO-LH-02' && po.code !== hd.code, docs.map(x => [x.code, x.type, x.doc_no]));
  const poIts = (await A('get', { table: 'docs', id: po.id })).data.items;
  T('PO sao có 3 dòng, giá bán giữ, giá mua từ đơn mua không chép', poIts.length === 3 && poIts[0].price === 360000 && !poIts[0].cost_src, poIts.map(x => [x.name, x.price, x.cost, x.cost_src]));
  T('HĐ gốc vẫn giữ giá mua từ đơn mua', (await A('get', { table: 'docs', id: hd.id })).data.items[0].cost_src === pu.id);
  await go('#/doc/new?project=' + p2.id + '&type=HD&copy=' + hd.id, 2800);
  const h2 = await E(`({terms:document.querySelectorAll('#payCondTerms .pt-blk[data-term]:not([data-term=other])').length,cust:${FI('Khách hàng (bên mua)')}.value,rows:document.querySelectorAll('table.le tbody tr').length})`);
  T('nhân bản HĐ sang dự án khác: điều khoản 2 đợt, khách theo dự án mới', h2.terms === 2 && h2.cust === cu.id, h2);
  await E(`S.draftCtl&&S.draftCtl.clear()`);

  console.log('— 2. Đơn mua: nhân bản + tin gửi NCC');
  await go('#/purchase/' + pu.id, 2500); await SUA();
  T('trang đơn mua có "Nhân bản" và "Tin gửi NCC"', await E(`!!document.querySelector('#btnPuCopy')&&!!document.querySelector('#btnPuMsg')`));
  await btn('#btnPuMsg'); await sleep(500);
  const pm = await E(`document.querySelector('#msgText').value`);
  T('tin gửi NCC: tiêu đề, NCC, dòng hàng, tổng có VAT', /^ĐƠN ĐẶT HÀNG DM/.test(pm) && /Hưng Phát/.test(pm) && /Bình chữa cháy bột ABC 4kg – MFZL4 – Tomoken/.test(pm) && /12 Bình × 240\.000 = 2\.880\.000/.test(pm) && /TỔNG CỘNG: 3\.168\.000 đ/.test(pm) && /Giao tại kho Thủ Đức/.test(pm), pm);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_msg_ncc.png');
  await E(`document.querySelector('#modals .ov:last-child').remove()`);
  await btn('#btnPuCopy'); await sleep(400); await okBtn(); await sleep(1500);
  const np = await E(`({h:location.hash,st:(document.querySelector('#puHead .badge')||{}).textContent,rows:document.querySelectorAll('#view table.t tbody tr').length})`);
  T('nhân bản đơn mua → mở đơn mới, trạng thái Nháp', /purchase\/PU/.test(np.h) && np.h.indexOf(pu.id) < 0 && /Nháp/.test(np.st), np);

  console.log('— 3. Giao hàng: tin Zalo');
  const dv = (await A('save', { table: 'deliveries', rec: { project_id: p1.id, date: await add(2), status: 'NHAP', place: 'Cổng số 2, Trường tiểu học Lạc Hồng', receiver: 'Anh Tùng 0909 000 111', deliverer: 'Tài xế Minh' }, items: [{ doc_id: hd.id, doc_item_id: hdIts[0].id, name: 'Bình chữa cháy bột ABC 4kg', model: 'MFZL4', unit: 'Bình', qty: 6 }], force: true })).data.delivery;
  await go('#/delivery/' + dv.id, 2500); await SUA();
  await btn('#btnDlMsg'); await sleep(500);
  const dm = await E(`document.querySelector('#msgText').value`);
  T('tin giao hàng: tiêu đề, khách, công trình, ngày, địa điểm, người nhận, hàng', /^THÔNG BÁO LỊCH GIAO HÀNG/.test(dm) && /Kính gửi: Công ty TNHH Cơ điện Lạc Hồng/.test(dm) && /Công trình: Trường tiểu học Lạc Hồng/.test(dm) && /Cổng số 2/.test(dm) && /Anh Tùng/.test(dm) && /1\. Bình chữa cháy bột ABC 4kg – MFZL4: 6 Bình/.test(dm), dm);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_msg_giao.png');
  await E(`document.querySelector('#modals .ov:last-child').remove()`);

  console.log('— 4. Tờ khai: Gắn theo mã');
  await A('save', { table: 'docs', rec: { type: 'PO', project_id: p2.id, doc_no: 'PO-BV-01', sign_date: await add(-2) }, items: [L(Y, 'Đầu báo khói quang', 5, 650000)] });
  await go('#/import/' + tkId, 2500); await SUA();
  T('trang tờ khai có nút "Gắn theo mã"', await E(`!!document.querySelector('#btnTkAuto')`));
  await btn('#btnTkAuto'); await sleep(400); await okBtn(); await sleep(800);
  const ar = await E(`(()=>{const r=document.querySelector('#tkAutoRes');return r?{t:r.textContent,sel:r.querySelectorAll('select').length}:null})()`);
  T('SLR-24 có 2 dòng chờ (PO sao ở dự án 1 + PO dự án 2; HĐ có PO thay nên không tính) → hiện ô chọn', ar && ar.sel === 1 && /Cần anh chọn/.test(ar.t), ar);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_tk_auto.png');
  await E(`(()=>{const s=document.querySelector('#tkAutoRes select');s.value=s.options[1].value;s.dispatchEvent(new Event('change'))})()`);
  T('chọn dòng → SL tự điền = min(còn lại TK, còn chờ)', await E(`document.querySelector('#tkAutoRes input').value`) === '8');
  await okBtn(); await sleep(2500);
  const al = (await A('importGet', { id: tkId })).data.allocs;
  T('đã gắn 8 vào dòng đầu báo', al.length === 1 && al[0].qty === 8, al);
  T('bảng gắn dự án trên trang có 1 dòng', await E(`document.querySelectorAll('#view .card table.t tbody tr').length>0 && [...document.querySelectorAll('#view h3')].some(h=>/Gắn cho dự án/.test(h.textContent))`));

  console.log('— 5. Dự án: tab Dòng thời gian');
  await A('save', { table: 'payments', rec: { project_id: p1.id, doc_id: hd.id, date: await add(-3), amount: 5000000, note: 'Tạm ứng 40%' } });
  await go('#/project/' + p1.id + '/timeline', 3000);
  const tl = await E(`(()=>{const c=document.querySelector('#tlCard');return c?{rows:[...c.querySelectorAll(':scope table.t > tbody > tr')].map(t=>t.textContent),tab:document.querySelector('#pjSub a.on').textContent}:null})()`);
  T('tab "Dòng thời gian" đang chọn, có các mốc', tl && tl.tab === 'Dòng thời gian' && tl.rows.length >= 5, tl);
  T('có ký HĐ, đặt mua, thông quan, thu tiền, nhật ký gắn TK', ['Ký hợp đồng', 'Đặt mua', 'Thông quan TK 107700055901', 'Thu tiền', 'Gắn'].every(k => tl.rows.some(r => r.includes(k))), tl.rows);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_timeline.png');
  await E(`[...document.querySelectorAll('#tlCard tbody tr')].find(t=>/Ký hợp đồng/.test(t.textContent)).click()`); await sleep(1800);
  T('bấm mốc ký HĐ → mở HĐ', await E(`location.hash`) === '#/doc/' + hd.id);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/project/' + p1.id + '/timeline', 3000);
  T('điện thoại: không tràn ngang trang', await E(`document.documentElement.scrollWidth<=392`), await E(`document.documentElement.scrollWidth`));
  await NOTOAST(pg); await pg.shot(SHOT + '/ui55_timeline_dt.png');
  const errs = (pg.logs || []).filter(x => !/ERR_TUNNEL|favicon|fonts\.g/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

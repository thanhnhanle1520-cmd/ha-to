// Bản 126: danh sách Hợp đồng / PO / Phụ lục HĐ gom theo HĐ — cấp đầu chỉ HĐ, PLHĐ không thuộc HĐ trong danh sách, PO đứng riêng; ▸ xổ PO / phụ lục con
// (phụ lục trước, PO sau); nhãn "1 PL · 3 PO"; dòng con không lặp Dự án/Khách; KL nhóm ở dòng HĐ; tìm PO con → HĐ cha tự xổ; ô "Hiện tất cả" nhớ theo máy.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`MEMO={};api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`localStorage.removeItem('docFlat');1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN ĐẦU TƯ XÂY DỰNG SOL E&C' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Các công trình tọa lạc tại ô đất B5-CT02, ô đất B5-CXDV01 và ô đất GT2 thuộc dự án khu đô thị Gia Lâm, xã Gia Lâm, thành phố Hà Nội, Việt Nam', customer_id: cu.id } })).data;
  const it = (name, qty, price) => ({ name, unit: 'Cái', qty, price });
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: 'HĐ-SOL-B5-CT02', sign_date: '2026-12-10', vat_pct: 10 }, items: [it('Tủ chữa cháy', 484, 2500000)] })).data.doc;
  const hi = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const po = async (no, q, d, par) => (await A('save', { table: 'docs', rec: Object.assign({ type: 'PO', project_id: pj.id, customer_id: cu.id, parent_id: par || '', doc_no: no, sign_date: d, vat_pct: 10 }, par ? {} : { ext: { po_kind: 'own' } }), items: [it('Tủ chữa cháy', q, 2500000)] })).data.doc;
  const p3 = await po('PO-SOL-B5-CT02_TU CC_03', 132, '2026-12-13', hd.id), p4 = await po('PO-SOL-B5-CT02_TU CC_04', 105, '2026-12-13', hd.id), p6 = await po('PO-SOL-B5-CT02_TU CC_06', 107, '2026-12-13', hd.id);
  const lone = await po('PO-SOL-B5-CT02_TU CC_07', 60, '2026-12-11');
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, doc_no: 'PL01-HĐ-SOL', sign_date: '2026-12-12', vat_pct: 10, status: 'DA_KY' }, items: [Object.assign(it('Tủ chữa cháy', 484, 2400000), { ref_item_id: hi.id })] })).data.doc;
  const pl2 = (await A('save', { table: 'docs', rec: { type: 'PLHD', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, doc_no: 'PL02-HĐ-SOL', sign_date: '2026-12-13', vat_pct: 10, status: 'DA_KY' }, items: [it('Bình bột 8kg', 50, 300000)] })).data.doc;
  [hd, p3, p4, p6, lone, pl, pl2].forEach(d => { d.code = d.doc_no; });      // bản 193: danh sách hiện số của khách thay cho mã app
  for (const p of [p3, p4]) { const x = (await A('get', { table: 'docs', id: p.id })).data.items[0]; await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-13', status: 'DA_GIAO' }, items: [{ doc_id: p.id, doc_item_id: x.id, name: x.name, unit: 'Cái', qty: x.qty }] }); }
  await E(`MEMO={};reloadLookups().then(()=>{location.hash='#/docs'})`); await sleep(3200);
  const codes = () => E(`[...document.querySelectorAll('#view table.t tbody tr')].map(tr=>(tr.querySelector('td.code')||{textContent:''}).textContent.trim()).filter(Boolean)`);
  let cs = await codes();
  const mine = [hd.code, p3.code, p4.code, p6.code, lone.code, pl.code, pl2.code];
  T('cấp đầu: có HĐ và PO đứng riêng', cs.some(x => x.indexOf(hd.code) >= 0) && cs.some(x => x.indexOf(lone.code) >= 0), cs);
  T('thu gọn: PO / phụ lục thuộc HĐ không hiện', ![p3, p4, p6, pl, pl2].some(d => cs.some(x => x.indexOf(d.code) >= 0)), cs);
  const hdRow = `[...document.querySelectorAll('#view table.t tbody tr')].find(tr=>tr.textContent.indexOf('${hd.code}')>=0)`;
  T('nhãn số con "2 PL · 3 PO"', (await E(`${hdRow}.querySelector('.dcnt').textContent`)) === '2 PL · 3 PO');
  const kl = await E(`[...${hdRow}.querySelectorAll('td.r')].slice(-3).map(td=>td.textContent)`);
  T('dòng HĐ: KL / Đã giao / Còn lại = cộng 3 PO (344 / 237 / 107)', kl.join('|') === '344|237|107', kl);
  T('dòng HĐ có gợi ý nguồn tổng', (await E(`${hdRow}.querySelector('.gsum').title`)) === 'Cộng các PO thuộc HĐ');
  await E(`${hdRow}.querySelector('button.dtog').click();1`); await sleep(500);
  cs = await codes();
  const at = k => cs.findIndex(x => x.indexOf(k) >= 0);
  T('xổ: phụ lục ngay dưới HĐ, rồi PO', at(hd.code) >= 0 && at(pl.code) > at(hd.code) && at(pl2.code) > at(hd.code) && Math.max(at(pl.code), at(pl2.code)) < Math.min(at(p3.code), at(p4.code), at(p6.code)) && at(p6.code) <= at(hd.code) + 5, cs);
  T('dòng con có ↳ và lớp dkid-row', (await E(`[...document.querySelectorAll('#view tr.dkid-row')].length`)) === 5 && cs[at(p3.code)].indexOf('↳') === 0);
  T('dòng con không lặp Dự án/Khách', (await E(`[...document.querySelectorAll('#view tr.dkid-row td.pjw')].every(td=>!td.textContent.trim())`)) === true);
  const tags = await E(`[...document.querySelectorAll('#view .plk')].map(b=>b.textContent)`);
  T('nhãn phụ lục: Sửa đổi + Bổ sung hàng', tags.indexOf('Sửa đổi') >= 0 && tags.indexOf('Bổ sung hàng') >= 0, tags);
  T('cột Dự án/Khách 1 dòng, rê chuột thấy đủ', (await E(`(()=>{const d=${hdRow}.querySelector('td.pj1 .pjc-p');return getComputedStyle(d).whiteSpace==='nowrap'&&/Gia Lâm, xã Gia Lâm/.test(d.parentNode.title)})()`)) === true);
  const hRow = await E(`${hdRow}.getBoundingClientRect().height`);
  T('dòng HĐ gọn (≤ 60px)', hRow <= 60, hRow);
  T('gom: không có cột "Thuộc HĐ", bảng không tràn ngang', (await E(`![...document.querySelectorAll('#view th')].some(t=>t.textContent==='Thuộc HĐ')&&(()=>{const w=document.querySelector('#view .tw');return w.scrollWidth<=w.clientWidth+1})()`)) === true, await E(`(()=>{const w=document.querySelector('#view .tw');return [innerWidth,w.scrollWidth,w.clientWidth,[...w.querySelectorAll('thead th')].map(t=>t.textContent+Math.round(t.getBoundingClientRect().width)).join('|')]})()`));
  T('phụ lục sửa đổi: KL để trống', (await E(`[...document.querySelectorAll('#view tr.dkid-row')].find(tr=>tr.textContent.indexOf('${pl.code}')>=0).querySelectorAll('td.r')[2].textContent`)) === '');
  await E(`window.scrollTo(0,0);1`); await pg.shot(SHOT + '/s126_1_gom_po_xo.png');
  // bấm dòng con mở đúng văn bản
  await E(`[...document.querySelectorAll('#view tr.dkid-row')].find(tr=>tr.textContent.indexOf('${p6.code}')>=0).querySelector('td.code').click();1`); await sleep(1500);
  T('bấm PO con → mở PO', (await E(`location.hash`)).indexOf(p6.id) >= 0);
  await E(`location.hash='#/docs'`); await sleep(2500);
  cs = await codes();
  T('quay lại: thu gọn như cũ', !cs.some(x => x.indexOf(p3.code) >= 0), cs);
  await pg.shot(SHOT + '/s126_2_thu_gon.png');
  // tìm theo số PO con → HĐ cha + PO khớp
  await E(`(()=>{const q=document.querySelector('#view input[type=search]');q.value='CC_04';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(700);
  cs = await codes();
  T('tìm "CC_04": hiện HĐ cha + PO con khớp', cs.length === 2 && cs[0].indexOf(hd.code) >= 0 && cs[1].indexOf(p4.code) >= 0, cs);
  await pg.shot(SHOT + '/s126_3_tim_po_con.png');
  await E(`(()=>{const q=document.querySelector('#view input[type=search]');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(500);
  // lọc Loại = PO: PO con hiện dưới HĐ cha
  await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^PO/.test(b.textContent)).click();1`); await sleep(600);
  cs = await codes();
  T('lọc PO: PO con vẫn thấy (dưới HĐ cha), PO riêng ở cấp đầu', [p3, p4, p6, lone].every(d => cs.some(x => x.indexOf(d.code) >= 0)), cs);
  await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^Tất cả/.test(b.textContent)).click();1`); await sleep(500);
  // ô Hiện tất cả (không gom) — nhớ sau khi tải lại
  await E(`document.getElementById('docFlat').click();1`); await sleep(500);
  cs = await codes();
  T('không gom: mọi văn bản ở cấp đầu, không ↳', mine.every(k => cs.some(x => x === k)) && (await E(`document.querySelectorAll('#view tr.dkid-row').length`)) === 0, cs);
  const kl2 = await E(`[...${hdRow}.querySelectorAll('td.r')].slice(-3).map(td=>td.textContent)`);
  T('không gom: dòng HĐ hiện KL riêng của HĐ (484)', kl2[0] === '484', kl2);
  T('không gom: có cột "Thuộc HĐ"; khi gom thì bỏ cột này', (await E(`[...document.querySelectorAll('#view th')].some(t=>t.textContent==='Thuộc HĐ')`)) === true);
  await E(`location.reload()`); await sleep(4500); await E(`location.hash='#/docs'`); await sleep(2500);
  T('ô "Hiện tất cả" nhớ sau khi tải lại', (await E(`document.getElementById('docFlat').checked`)) === true);
  await E(`document.getElementById('docFlat').click();1`); await sleep(400);
  // trang dự án: tab Hợp đồng / PO cũng gom
  await E(`location.hash='#/project/${pj.id}/docs'`); await sleep(3000);
  cs = await codes();
  T('trang dự án: cũng gom PO dưới HĐ', cs.some(x => x.indexOf(hd.code) >= 0) && !cs.some(x => x.indexOf(p3.code) >= 0) && (await E(`!!document.querySelector('#view .dcnt')`)), cs);
  // điện thoại
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`location.hash='#/docs'`); await sleep(2500);
  await E(`${hdRow}.querySelector('button.dtog').click();1`); await sleep(500);
  T('điện thoại: không lỗi, nút xổ bấm được', (await E(`document.querySelectorAll('#view tr.dkid-row').length`)) === 5);
  await pg.shot(SHOT + '/s126_4_dien_thoai.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });

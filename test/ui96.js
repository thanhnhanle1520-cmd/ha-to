// Bản 96+97: HĐ 8 tab — Điều khoản gộp vào Thông tin chung (khối gập), tab "Điều khoản thanh toán" (đợt + hạn + nhắc + bảo lãnh + 📎), đợt giao có 📎,
// "Hồ sơ tệp" gom mọi tệp của HĐ, nhắc đến hạn / bảo lãnh ở Cần xử lý hôm nay. ĐỔI CẤU TRÚC: bảng GUARANTEES, DOCS.terms thêm tid/base/due/remind.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const tabs = () => E(`[...document.querySelectorAll('#docTabs .dtab')].map(b=>({k:b.dataset.k,t:b.querySelector('.dt-t').textContent,on:b.classList.contains('on'),st:['ok','need','off'].find(c=>b.classList.contains(c))||'',n:b.querySelector('.dt-n').textContent,tip:b.title||''}))`);
  const K = (t, k) => t.find(x => x.k === k) || {};
  const closeModals = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);
  const lab = (re) => `[...document.querySelectorAll('#modals .ov label')].find(l=>${re}.test(l.textContent))`;

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Thử 96' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch thử 96', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const sign = addD(-3);
  const hdR = await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: sign, doc_no: 'CN24-24/CC/26/96', terms: [{ name: 'Tạm ứng', pct: 30, days: 7, base: 'sign', remind: 5 }, { name: 'Thanh toán theo giao hàng', pct: 65, days: 30, base: 'deliv', remind: 7 }, { name: 'Quyết toán', pct: 5, base: 'date', due: addD(120), remind: 7 }] },
    items: [{ name: 'Tủ chữa cháy vách tường 500x1400x200', unit: 'Cái', qty: 20, price: 1300000, vat_line: 10 }, { name: 'Hộp đựng bình chữa cháy', unit: 'Cái', qty: 2, price: 350000, vat_line: 10 }] });
  const hd = hdR.data.doc, tids = hd.terms.map(t => t.tid);
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-1), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 10 }] })).data.delivery;
  const g1 = (await A('save', { table: 'guarantees', rec: { project_id: pj.id, doc_id: hd.id, term_id: tids[0], kind: 'TU', no: 'BL-TU/26/0815', bank: 'Vietcombank', amount: 8657000, issue_date: addD(-2), start_date: addD(-2), days: 90 } })).data;
  const g2 = (await A('save', { table: 'guarantees', rec: { project_id: pj.id, doc_id: hd.id, kind: 'THHD', no: 'BL-TH/26/0102', bank: 'BIDV', amount: 2885000, start_date: addD(-60), end_date: addD(10) } })).data;
  const up = o => A('uploadFile', Object.assign({ project_id: pj.id, mime: 'application/pdf', base64: 'JVBERi0xLjQK' }, o));
  await up({ name: 'BL_tam_ung.pdf', doc_id: hd.id, ref_type: 'guarantee', ref_id: g1.id });
  await up({ name: 'De_nghi_tam_ung.pdf', doc_id: hd.id, ref_type: 'term', ref_id: hd.id + '#' + tids[0] });
  await up({ name: 'BBGH_ky.pdf', ref_type: 'delivery', ref_id: dl.id, kind: 'BBGH' });
  await up({ name: 'HD_ky.pdf', doc_id: hd.id, kind: 'HD' });

  console.log('— 1. HĐ còn 2 tab (bản 207); Điều khoản gộp vào Thông tin chung');
  await go('#/doc/' + hd.id); await SUA();
  let t = await tabs();
  T('2 tab: Thông tin chung · Dòng hàng', t.map(x => x.t).join('|') === 'Thông tin chung|Dòng hàng', t.map(x => x.t));
  T('Thông tin chung có nội dung HĐ; Bên A/B và văn bản HĐ là khối gập (đang đóng)', await E(`(()=>{const p=document.getElementById('pane-info');return p.contains(document.getElementById('hdText'))&&!document.getElementById('hdParties').open&&!document.getElementById('hdText2').open&&p.contains(document.getElementById('docHead'))})()`));
  T('ô ngắn (địa điểm, thời gian giao, bảo hành) hiện sẵn, không phải mở khối', await E(`(()=>{const l=[...document.querySelectorAll('#hdText label')].find(x=>/Địa điểm giao hàng/.test(x.textContent));return !!l&&l.offsetParent!==null&&!l.closest('details')})()`));
  T('bản 159: ô mẫu Điều kiện thanh toán nằm ở Thông tin chung (khối #payCond)', await E(`!!document.querySelector('#pane-info #payCond #paySel')`));
  await NOTOAST(); await pg.shot(SHOT + '/s96_1_thong_tin_chung.png');

  console.log('— 2. Tab Điều khoản thanh toán');
  await go('#/doc/' + hd.id + '/money'); await SUA();
  const B = n => `document.querySelector('#hubTerms .pt-blk[data-term="${n}"]')`;      // bản 147: mỗi đợt là 1 khối
  T('3 khối đợt (HĐ cũ không có loại đợt → "Đợt 1/2/3" + tên)', await E(`document.querySelectorAll('#hubTerms .pt-blk[data-term]').length`) === 3 && /Đợt 1/.test(await E(`${B(1)}.querySelector('.pt-t').textContent`)));
  const H = (await A('docHub', { id: hd.id })).data;
  const r1 = await E(`(()=>{const r=${B(1)};return {due:r.querySelector('.pt-a').textContent,att:r.querySelector('.att-b').textContent}})()`);
  T('đợt 1 tạm ứng: hạn = ngày ký + 7 (còn 4 ngày, tô đỏ vì ≤ 5), có 📎 1', r1.due.includes(H.money.terms[0].due_date.split('-').reverse().join('/')) && /còn 4 ngày/.test(r1.due) && r1.att.trim() === '1', r1);
  T('đợt 2 theo giao hàng: chưa giao đủ → "chờ giao đủ"', /chờ giao đủ/.test(await E(`${B(2)}.textContent`)));
  const gr = await E(`[...document.querySelectorAll('#hubTerms .guar-r')].map(r=>({id:r.dataset.guar,t:r.textContent,c:r.className,blk:(r.closest('.pt-blk')||{}).dataset.term||'',loose:!!r.closest('.pt-loose')}))`);
  T('bảo lãnh tạm ứng nằm trong khối đợt 1 (lớp con Bảo lãnh), ghi số BL, ngân hàng, "Đang hiệu lực", 📎 1', gr[0].id === g1.id && gr[0].blk === '1' && /BL-TU\/26\/0815/.test(gr[0].t) && /Vietcombank/.test(gr[0].t) && /Đang hiệu lực/.test(gr[0].t) && /hiệu lực\s+1Sửa/.test(gr[0].t), gr);
  T('nút lớp con đợt 1 ghi "Bảo lãnh: 1 BL"', /Bảo lãnh: 1 BL/.test(await E(`${B(1)}.querySelector('.pt-tg[data-tg="guar"]').textContent`)));
  T('bảo lãnh thực hiện HĐ (không theo đợt): còn 10 ngày → vàng "Sắp hết hạn · còn 10 ngày"', gr[1].id === g2.id && /hub-miss/.test(gr[1].c) && /Sắp hết hạn · còn 10 ngày/.test(gr[1].t) && gr[1].loose, gr[1]);
  const ss = await E(`(()=>{const e=document.getElementById('scpState');return e?{st:e.classList.contains('need')?'need':'',n:e.textContent,tip:e.title}:null})()`);
  T('nhãn vàng ở bước Tài chính vì bảo lãnh sắp hết hạn', ss.st === 'need' && /BL-TH\/26\/0102/.test(ss.tip), ss);
  await NOTOAST(); await pg.shot(SHOT + '/s96_2_dieu_khoan_thanh_toan.png');
  // + Bảo lãnh đợt 2 qua giao diện (mở lớp con Bảo lãnh)
  await E(`${B(2)}.querySelector('.pt-tg[data-tg="guar"]').click();[...${B(2)}.querySelectorAll('button')].find(b=>/^\\+ Thêm bảo lãnh/.test(b.textContent)).click()`); await sleep(1500);
  const mf = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();const s=[...o.querySelectorAll('select')];return {title:o.textContent.slice(0,30),kind:s[0].value,term:s[1].value,issuer:s[2].value}})()`);
  T('"+ Thêm bảo lãnh" ở đợt 2 → hộp Bảo lãnh, loại "Bảo lãnh thanh toán", gắn đợt 2, bên mở = khách', /Bảo lãnh/.test(mf.title) && mf.kind === 'TT' && mf.term === tids[1] && mf.issuer === 'KHACH', mf);
  await E(`(()=>{const set=(re,v)=>{const i=${lab('re')}.querySelector('input');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))};set(/Số bảo lãnh/,'BL-TT/26/77');set(/Ngân hàng/,'Techcombank');set(/Hiệu lực từ/,'${addD(0)}');set(/Số ngày hiệu lực/,'60')})()`.replace(/\$\{lab\('re'\)\}/, lab('re'))); await sleep(300);
  const endV = await E(`${lab('/Hết hạn ngày/')}.querySelector('input').value`);
  T('nhập hiệu lực từ hôm nay + 60 ngày → hết hạn tự điền (tính cả ngày đầu)', endV === addD(59), [endV, addD(59)]);
  await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>/^Lưu bảo lãnh/.test(b.textContent)).click()`); await sleep(2500);
  T('lưu xong: dòng bảo lãnh thanh toán hiện trong khối đợt 2', await E(`(()=>{const r=[...document.querySelectorAll('#hubTerms .pt-blk[data-term="2"] .guar-r')].pop();return !!r&&/Bảo lãnh thanh toán/.test(r.textContent)&&/BL-TT\\/26\\/77/.test(r.textContent)&&/khách mở/.test(r.textContent)})()`));
  // 📎 đợt 1 → hộp tệp
  await E(`document.querySelector('#hubTerms .pt-blk[data-term="1"] .att-b').click()`); await sleep(1500);
  T('📎 đợt 1 → hộp "Tệp đính kèm · Đợt 1", thấy tệp đề nghị tạm ứng', await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();return /Tệp đính kèm · Đợt 1/.test(o.textContent)&&/De_nghi_tam_ung\\.pdf/.test(o.textContent)})()`));
  await closeModals();
  // thêm đợt + mẫu: ở trang HĐ, Thông tin chung
  await go('#/doc/' + hd.id, 3200); await SUA();
  T('đợt 1 mốc Ký HĐ', await E(`document.querySelector('#payCondTerms .pt-blk[data-term="1"] select[aria-label^="Mốc tính hạn"]').value`) === 'sign');
  T('đợt 3 nghiệm thu / ngày cụ thể: ô nhập ngày, không có ô số ngày', await E(`(()=>{const r=document.querySelector('#payCondTerms .pt-blk[data-term="3"]');return !!r.querySelector('[aria-label^="Hạn thanh toán"]')&&!r.querySelector('input[aria-label^="Số ngày đợt"]')})()`));
  T('bản 159: mẫu điều kiện thanh toán nằm ở Thông tin chung', await E(`document.getElementById('pane-info').contains(document.getElementById('paySel'))`));
  await E(`document.getElementById('paySel').click();1`); await sleep(250); await E(`document.querySelector('.spf.qp .qp-i[data-v="4"]').click();1`); await sleep(400);
  const rows4 = await E(`[...document.querySelectorAll('#payCondTerms .pt-blk[data-term]')].map(r=>({n:r.querySelector('.pt-name').value,p:r.querySelector('input[aria-label^="Tỷ lệ %"]').value,b:(r.querySelector('select[aria-label^="Mốc tính hạn"]')||{}).value,rm:(r.querySelector('input[aria-label^="Nhắc trước"]')||{}).value}))`);
  T('chọn mẫu "Tạm ứng 30% — 60% — 10%" → 3 đợt, tạm ứng mốc Ký HĐ (bản 150: bỏ ô Nhắc)', rows4.length === 3 && rows4[0].b === 'sign' && rows4[1].b === 'deliv' && rows4[2].b === 'date' && rows4.every(r => r.rm == null), rows4);
  T('đợt mới chưa lưu: nhắc "Lưu HĐ để đính kèm tệp / thêm bảo lãnh"', /Lưu HĐ để đính kèm/.test(await E(`document.querySelector('#payCond .pt-sum').textContent`)));
  await go('#/doc/' + hd.id); await sleep(300); await SUA();

  console.log('— 2b. Chứng từ thanh toán: danh sách chọn + số bản');
  T('bản 159: khối "Chứng từ thanh toán" nằm ở Thông tin chung (khối Chứng từ), ô tên có danh sách gợi ý (Giấy đề nghị thanh toán, Hóa đơn GTGT…)', await E(`(()=>{const c=document.getElementById('payDocs');if(!c||!document.getElementById('pane-info').contains(c))return false;const v=[...c.querySelectorAll('datalist option')].map(o=>o.value);return v.includes('Giấy đề nghị thanh toán')&&v.includes('Hóa đơn GTGT')})()`));
  T('ô chữ "Ghi chú chứng từ thanh toán (cũ)" ẩn khi HĐ chưa ghi', await E(`!document.querySelector('#pane-info label') || ![...document.querySelectorAll('#pane-info label')].some(l=>/Ghi chú chứng từ thanh toán \\(cũ\\)/.test(l.textContent)&&l.offsetParent!==null)`));
  await E(`document.getElementById('btnPayTpl').click()`); await sleep(400);
  const pr = await E(`[...document.querySelectorAll('#payDocs tbody tr')].map(r=>[...r.querySelectorAll('input')].map(i=>i.value)).filter(v=>v[0])`);
  T('"Lấy theo mẫu HĐ" → 5 dòng theo Hồ sơ thanh toán, mỗi dòng có số bản 1', pr.length === 5 && /Giấy đề nghị thanh toán/.test(pr[0][0]) && pr.every(v => v[1] === '1'), pr);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()==='Lưu').click()`); await sleep(2800);
  const sv = (await A('get', { table: 'docs', id: hd.id })).data.doc.ext.pay_list || [];
  T('Lưu HĐ → giữ 5 chứng từ thanh toán', sv.length === 5, sv);
  await go('#/doc/' + hd.id, 3200); await SUA();
  await E(`document.getElementById('payDocs').scrollIntoView()`); await NOTOAST(); await pg.shot(SHOT + '/s96_6_chung_tu_thanh_toan.png');
  console.log('— 3. Giao hàng: 📎 từng đợt + nút thêm đợt');
  await go('#/doc/' + hd.id + '/giao'); await SUA();
  T('đợt giao có 📎 1 (BBGH đã ký) và nút "+ Thêm đợt giao"', await E(`/ 1/.test(document.querySelector('#docDeliv th.hub-dot').textContent)&&!!document.getElementById('btnDlAdd')`));

  console.log('— 4. Hồ sơ tệp');
  await go('#/doc/' + hd.id + '/files', 3500); await SUA();
  const fr = await E(`[...document.querySelectorAll('#docFiles tbody tr')].map(r=>r.textContent)`);
  T('Hồ sơ tệp gom 4 tệp: HĐ ký, bảo lãnh, đề nghị tạm ứng (đợt 1), BBGH của đợt giao', fr.length === 4 && ['HD_ky', 'BL_tam_ung', 'De_nghi_tam_ung', 'BBGH_ky'].every(n => fr.some(x => x.includes(n))), fr);
  T('có cột Loại: Bảo lãnh, Đề nghị TT / hóa đơn, BBGH, Hợp đồng', await E(`(()=>{const v=[...document.querySelectorAll('#docFiles tbody select')].map(s=>s.options[s.selectedIndex].text);return ['Bảo lãnh','Đề nghị TT / hóa đơn','BBGH','Hợp đồng'].every(k=>v.includes(k))})()`));
  T('đường dẫn cũ …/files mở Thông tin chung, có khối tệp đính kèm', await E(`document.getElementById('pane-info').contains(document.getElementById('docFiles'))&&document.getElementById('docFiles').offsetParent!==null`));
  T('ô chọn loại khi tải lên có PLHĐ, PO, BBGN chứng từ, Bảo lãnh, CO / CQ', await E(`(()=>{const s=document.querySelector('#docFiles .bar2 select');const v=[...s.options].map(o=>o.text);return s.value==='HD'&&['Phụ lục HĐ','PO / Đơn đặt hàng','BBGN chứng từ','Bảo lãnh','CO / CQ','Khác'].every(k=>v.includes(k))})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s96_3_ho_so_tep.png');

  console.log('— 5. Cần xử lý hôm nay');
  await go('#/tasks', 3500);
  const td = await E(`[...document.querySelectorAll('.todaybox tr.today-it')].map(r=>({k:r.dataset.kind,t:r.textContent}))`);
  T('bản 150: không nhắc đợt thu trong Công việc; vẫn nhắc bảo lãnh thực hiện HĐ hết hạn sau 10 ngày', !td.some(x => x.k === 'pay') && td.some(x => x.k === 'guar' && /BL-TH\/26\/0102/.test(x.t) && /gia hạn hoặc xin giải tỏa/.test(x.t)), td);
  T('bảo lãnh tạm ứng còn 87 ngày → chưa nhắc', !td.some(x => /BL-TU\/26\/0815/.test(x.t)));
  await NOTOAST(); await pg.shot(SHOT + '/s96_4_can_xu_ly.png');

  console.log('— 6. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/money', 3200); await SUA();
  const ph = await E(`({pageW:document.documentElement.scrollWidth,tw:document.querySelector('#hubTerms').scrollWidth<=document.querySelector('#hubTerms').clientWidth+2})`);
  T('điện thoại: trang không tràn ngang, các khối đợt không tràn', ph.pageW <= 392 && ph.tw, ph);
  await NOTOAST(); await pg.shot(SHOT + '/s96_5_dien_thoai.png');
  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

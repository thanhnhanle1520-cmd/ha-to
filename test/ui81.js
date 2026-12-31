// Bản 81: danh sách hiện đủ tên dự án + khách hàng (1 cột 2 dòng, xuống dòng), Excel vẫn tách 2 cột
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const CN = 'CÔNG TY CỔ PHẦN KỸ THUẬT VÀ XÂY DỰNG SEAREFICO CHI NHÁNH KHÁNH HÒA', PN = 'Khu du lịch Sonasea Premier Nha Trang (Novotel Cam Ranh) giai đoạn 2';
  const cu = (await A('save', { table: 'customers', rec: { name: CN } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: PN, customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E('reloadLookups()'); await sleep(300);
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [{ name: 'Bình ABC 4kg', unit: 'Bình', qty: 2, price: 400000 }] })).data;
  await A('convertQuote', { quote_id: (q.quote || q).id, type: 'PO', doc_no: '196/PO/SNS/SRF-ENC/HT/2026' });
  const chk = async (page, nm) => {
    await E(`MEMO={};location.hash='#/${page}'`); await sleep(1800);
    const r = await E(`(()=>{const th=[...document.querySelectorAll('#view table.t th')].map(t=>t.textContent.trim());const td=[...document.querySelectorAll('#view td.pjw')].find(t=>t.textContent.includes(${JSON.stringify(PN)}));
      if(!td) return {th}; const p=td.querySelector('.pjc-p'),k=td.querySelector('.pjc-k');
      return {th, p:p&&p.textContent, k:k&&k.textContent, ell:!!td.closest('td.ell')||!!td.querySelector('.ellx'), cut:p.scrollWidth>p.clientWidth+1||k.scrollWidth>k.clientWidth+1, w:td.querySelector('.pjc').offsetWidth,title:td.querySelector('.pjc').title}})()`);
    T(nm + ': cột "Dự án / Khách hàng", không còn 2 cột riêng', r.th.includes('Dự án / Khách hàng') && !r.th.includes('Khách hàng') && !r.th.includes('Dự án'), r.th);
    // bản 126: riêng danh sách HĐ/PO gọn 1 dòng dự án + 1 dòng khách (cắt "…", rê chuột thấy đủ); trang khác giữ như bản 81
    if (page === 'docs') T(nm + ': dự án (dòng trên) + khách (dòng dưới), mỗi dòng 1 hàng, rê chuột thấy đủ', r.p && r.p.endsWith(PN) && r.k === CN && !r.ell && r.title && r.title.indexOf(PN) >= 0 && r.title.indexOf(CN) >= 0, r);
    else T(nm + ': hiện đủ tên dự án (dòng trên) và khách hàng (dòng dưới), không cắt "…"', r.p && r.p.endsWith(PN) && r.k === CN && !r.ell && !r.cut, r);
    T(nm + ': chữ không giãn quá 620px (bản 216: một dòng)', r.w <= 622, r.w);
  };
  await chk('docs', 'HĐ/PO'); await pg.shot('/tmp/s81_docs.png');
  await chk('quotes', 'Báo giá'); await pg.shot('/tmp/s81_quotes.png');
  // Excel: vẫn tách 2 cột Dự án / Khách hàng
  await E(`MEMO={};location.hash='#/docs'`); await sleep(1800);
  const xl = await E(`(()=>{let got=null;const o=XlsxWrite.download;XlsxWrite.download=(n,s)=>{got=s[0].rows};const b=[...document.querySelectorAll('#view button')].find(b=>/Xuất Excel/.test(b.title||''));b.click();XlsxWrite.download=o;return got&&{h:got[0],r:got.find(x=>x.includes(${JSON.stringify(CN)}))}})()`);
  T('Excel danh sách HĐ/PO: 2 cột "Dự án", "Khách hàng" như cũ', xl && xl.h.includes('Dự án') && xl.h.includes('Khách hàng') && !xl.h.includes('Dự án / Khách hàng') && xl.r && xl.r[xl.h.indexOf('Dự án')].endsWith(PN), xl);
  // Danh sách dự án: tên công trình + khách hàng xuống dòng, không cắt
  await E(`MEMO={};location.hash='#/projects'`); await sleep(1800);
  const pr = await E(`(()=>{const tds=[...document.querySelectorAll('#view td.pjw')];const a=tds.find(t=>t.textContent===${JSON.stringify(PN)}),b=tds.find(t=>t.textContent.startsWith(${JSON.stringify(CN)}));return {a:!!a,b:!!b,ell:tds.some(t=>t.querySelector('.ellx'))}})()`);
  T('Danh sách dự án: tên công trình và khách hàng hiện đủ', pr.a && pr.b && !pr.ell, pr);
  // Điện thoại
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`MEMO={};location.hash='#/docs'`); await sleep(1800);
  T('điện thoại: vẫn hiện 2 dòng dự án + khách', await E(`(()=>{const k=[...document.querySelectorAll('#view .pjc-k')].find(x=>x.textContent===${JSON.stringify(CN)});return !!k&&k.offsetHeight>0})()`));
  await pg.shot('/tmp/s81_phone.png');
  const errs = await E('window.__errs || []');
  T('không lỗi console', !errs.length, errs);
  console.log(`\n${ok} đạt, ${bad} lỗi`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

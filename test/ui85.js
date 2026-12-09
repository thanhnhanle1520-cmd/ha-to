// Bản 85: trang khách hàng luôn hiện khối thông tin; phiếu giao báo nguồn hàng từng dòng (đơn mua / tờ khai / tồn kho), dòng chưa có nguồn báo vàng
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Phú Mỹ', tax_code: '0309876543', address: '25 Lê Văn Việt, TP. Thủ Đức', contact: 'Anh Tùng', phone: '0903 123 456' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Phú Mỹ', customer_id: cu.id } })).data;
  await E('reloadLookups()'); await sleep(300);
  console.log('— 1. Trang khách hàng');
  await E(`MEMO={};location.hash='#/customer/${cu.id}'`); await sleep(2200);
  const ci = await E(`(()=>{const b=document.querySelector('#cuInfo');return b?{t:b.textContent,miss:[...b.querySelectorAll('.kv.miss')].map(x=>x.firstChild.textContent),vis:b.offsetParent!==null,before:!!(b.compareDocumentPosition(document.querySelector('#view .tabs'))&4)}:null})()`);
  T('khối thông tin khách luôn hiện ở đầu trang (trên các tab)', ci && ci.vis && ci.before, ci);
  T('hiện MST, địa chỉ, người liên hệ, điện thoại', ci && /0309876543/.test(ci.t) && /25 Lê Văn Việt/.test(ci.t) && /Anh Tùng/.test(ci.t) && /0903 123 456/.test(ci.t), ci && ci.t);
  T('thiếu Người đại diện → ghi "chưa có" màu vàng', ci && ci.miss.join() === 'Người đại diện' && /chưa có/.test(ci.t), ci && ci.miss);
  T('bỏ tab "Thông tin" (trùng khối trên)', !(await E(`[...document.querySelectorAll('#view .tabs a')].some(a=>/^Thông tin/.test(a.textContent))`)));
  await E(`MEMO={};location.hash='#/customer/${cu.id}/info'`); await sleep(1800);
  T('link cũ …/info vẫn mở được (về tab Dự án)', await E(`!!document.querySelector('#cuInfo') && /Dự án/.test(document.querySelector('#view .tabs a.on').textContent)`));
  await pg.shot('/tmp/s85_kh.png');
  console.log('— 2. Phiếu giao: nguồn hàng từng dòng');
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [
    { name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 10, price: 415000 }, { name: 'Tủ chữa cháy trong nhà', unit: 'Cái', qty: 2, price: 1500000 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items.sort((a, b) => a.line_no - b.line_no);
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty Bình Minh' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-02', vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 10, price: 300000 }] })).data;
  const pid = (pu.purchase || pu).id, pit = (await A('purchaseGet', { id: pid })).data.items[0];
  await A('receiptSave', { rec: { purchase_id: pid, date: '2026-12-03' }, items: [{ purchase_item_id: pit.id, qty: 6 }] });
  const sup = (await A('deliveryBasis', { items: [{ doc_id: hd.id, doc_item_id: its[0].id }, { doc_id: hd.id, doc_item_id: its[1].id }] })).data.supply;
  T('Code.gs: dòng 1 có đơn mua (NCC, đã về 6/10); dòng 2 chưa có nguồn', sup[its[0].id].refs.length === 1 && /Bình Minh/.test(sup[its[0].id].refs[0]) && sup[its[0].id].ordered === 10 && sup[its[0].id].received === 6 && !sup[its[1].id].refs.length, sup);
  const d = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-05', status: 'NHAP' }, items: [
    { doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 5 }, { doc_id: hd.id, doc_item_id: its[1].id, name: its[1].name, unit: 'Cái', qty: 2 }, { name: 'Vận chuyển', unit: 'Chuyến', qty: 1 }], force: true })).data;
  await E(`MEMO={};location.hash='#/delivery/${(d.delivery || d).id}'`); await sleep(2800);
  const sb = await E(`(()=>{const b=document.querySelector('#dlSupply');return b&&!b.hidden?{h:b.querySelector('.dlsup-h').textContent,bad:b.querySelector('.dlsup-h').classList.contains('bad'),rows:[...b.querySelectorAll('tbody tr')].map(r=>[r.className,r.children[2].textContent,r.children[3].textContent])}:null})()`);
  T('khối Nguồn hàng hiện dưới bảng Hàng giao, báo 1 dòng chưa có nguồn', sb && sb.bad && /1 dòng chưa có nguồn/.test(sb.h), sb);
  T('dòng 1: mua từ đâu (đơn mua · NCC, đã về 6/10), giao 5 ≤ 6 → có nguồn', sb && /Bình Minh/.test(sb.rows[0][1]) && /đã về 6\/10/.test(sb.rows[0][1]) && sb.rows[0][0] === '' && /Có nguồn/.test(sb.rows[0][2]), sb && sb.rows[0]);
  T('dòng 2: chưa có đơn mua / tờ khai → tô vàng', sb && sb.rows[1][0] === 'sup-bad' && /Chưa có đơn mua \/ tờ khai/.test(sb.rows[1][2]), sb && sb.rows[1]);
  T('dòng ngoài HĐ/PO: ghi rõ, không báo lỗi', sb && /Hàng ngoài HĐ\/PO/.test(sb.rows[2][1]) && sb.rows[2][0] === '', sb && sb.rows[2]);
  T('phiếu giao không còn chữ "null" thừa trên bảng', !/(^|\n)null(\n|$)/.test(await E(`document.querySelector('#dlLines').innerText`)));
  await pg.shot('/tmp/s85_giao.png');
  // đổi SL dòng 1 lên 8 > đã về 6 → báo chưa về đủ
  await E(`(()=>{const i=document.querySelector('#dlLines table.le tbody [data-k="qty"][data-i="0"]');i.value='8';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(1200);
  const sb2 = await E(`[...document.querySelectorAll('#dlSupply tbody tr')].map(r=>r.className+'|'+r.children[3].textContent)`);
  T('đổi SL 8 > đã về 6 → "Hàng chưa về đủ (6/8)"', sb2[0] === 'sup-bad|Hàng chưa về đủ (6/8)', sb2);
  T('chỉ nhắc, vẫn lưu được phiếu (nút Lưu còn)', await E(`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Lưu')`));
  const errs = await E('window.__errs || []');
  T('không lỗi console', !errs.length, errs);
  console.log(`\n${ok} đạt, ${bad} lỗi`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

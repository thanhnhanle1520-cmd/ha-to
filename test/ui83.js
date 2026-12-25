// Bản 83: bảng dòng hàng gọn — Tên/Quy cách/Ghi chú nhiều dòng (Alt+Enter), cột "Thương hiệu - Xuất xứ" gợi ý khi gõ,
// phím mũi tên sang ô tương ứng, bỏ ô VAT chung phía trên (VAT từng dòng; dòng mới lấy VAT dòng trên)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  // Hàm gộp / tách Thương hiệu - Xuất xứ (Code.gs)
  const bo = await E(`[boText_('Tyco','Mỹ'),boText_('Tyco',''),boText_('','Mỹ'),boText_('Tyco - Mỹ','Mỹ'),JSON.stringify(boParse_('Tyco - Mỹ')),JSON.stringify(boParse_('Tyco')),JSON.stringify(boParse_('A - B - Ý')),JSON.stringify(boParse_(' - Mỹ'))]`);
  T('boText_ gộp "Thương hiệu - Xuất xứ", bỏ trùng khi hãng đã kèm xuất xứ', bo[0] === 'Tyco - Mỹ' && bo[1] === 'Tyco' && bo[2] === ' - Mỹ' && bo[3] === 'Tyco - Mỹ', bo);
  T('boParse_ tách theo " - " cuối cùng', bo[4] === '{"brand":"Tyco","origin":"Mỹ"}' && bo[5] === '{"brand":"Tyco","origin":""}' && bo[6] === '{"brand":"A - B","origin":"Ý"}' && bo[7] === '{"brand":"","origin":"Mỹ"}', bo);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thử 83' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án bảng dòng 83', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E('reloadLookups()'); await sleep(300);
  // Báo giá cũ: VAT chung 8%, dòng 1 để trống VAT, dòng 2 = 10%
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [
    { name: 'Bình chữa cháy ABC 4kg', brand: 'Tomoken', origin: 'Việt Nam', unit: 'Bình', qty: 10, price: 415000, cost: 315000 },
    { name: 'Kệ đựng bình', spec: '400x500', brand: 'Ha To', unit: 'Cái', qty: 2, price: 370000, cost: 250000, vat_line: 10 }] })).data;
  const qq = q.quote || q;
  const bl = (await A('brandOrigins', {})).data;
  T('gợi ý Thương hiệu - Xuất xứ lấy từ dòng đã có', Array.isArray(bl) && bl.includes('Tomoken - Việt Nam') && bl.includes('Ha To'), bl);
  await E(`MEMO={};location.hash='#/quote/${qq.id}'`); await sleep(2200); await SUA();
  const LE = `document.querySelector('#view table.le')`;
  const hd = await E(`(()=>{const ths=[...${LE}.querySelectorAll('thead th')];const w=n=>{const t=ths.find(x=>x.textContent.trim()===n);return t?Math.round(t.getBoundingClientRect().width):-1};return {th:ths.map(t=>t.textContent.trim()),name:w('Tên hàng'),spec:w('Quy cách / kích thước'),sl:w('SL'),dvt:w('ĐVT'),hs:w('Hệ số')}})()`);
  T('bản 103: Thương hiệu, Xuất xứ là 2 cột riêng (bỏ cột gộp)', hd.th.includes('Thương hiệu') && hd.th.includes('Xuất xứ') && !hd.th.includes('Thương hiệu - Xuất xứ') && !hd.th.includes('Hãng'), hd.th);
  T('cột Tên rộng, Quy cách rộng; SL / ĐVT / Hệ số hẹp', hd.name >= 158 &&      /* bản 183: hẹp lại để bảng vừa màn 1366 */  hd.spec >= 150 && hd.sl > 0 && hd.sl <= 64 && hd.dvt > 0 && hd.dvt <= 72 && hd.hs > 0 && hd.hs <= 60, hd);
  T('ô VAT chung phía trên đã ẩn', await E(`(()=>{const l=[...document.querySelectorAll('#view .fg label')].find(x=>/Thuế GTGT/.test(x.textContent));return !l||l.offsetParent===null})()`));
  const v = await E(`[...${LE}.querySelectorAll('tbody input[data-k="vat_line"]')].map(x=>x.value)`);
  T('dòng cũ để trống VAT điền đúng VAT chung cũ (8), dòng có VAT giữ (10)', JSON.stringify(v) === '["8","10"]', v);
  const boV = await E(`['brand','origin','unit'].map(k=>[...${LE}.querySelectorAll('tbody input[data-k="'+k+'"]')].map(x=>x.value+'|'+x.getAttribute('list')).join(','))`);
  T('bản 103: ô Thương hiệu / Xuất xứ / ĐVT riêng, mỗi ô có danh sách gợi ý', boV[0] === 'Tomoken|brandList,Ha To|brandList' && boV[1] === 'Việt Nam|originList,|originList' && boV[2] === 'Bình|unitList,Cái|unitList', boV);
  await sleep(500);
  T('danh sách gợi ý đã nạp (thương hiệu, xuất xứ, ĐVT)', await E(`[...document.querySelectorAll('#brandList option')].map(o=>o.value).includes('Tomoken') && [...document.querySelectorAll('#originList option')].map(o=>o.value).includes('Việt Nam') && [...document.querySelectorAll('#unitList option')].map(o=>o.value).includes('Bình')`));
  // Ô tên nhiều dòng: Alt+Enter xuống dòng, ô cao lên
  const ta = `${LE}.querySelector('tbody textarea[data-k="name"][data-i="0"]')`;
  T('ô Tên / Quy cách / Ghi chú là ô nhiều dòng', await E(`!!${ta} && !!${LE}.querySelector('tbody textarea[data-k="spec"]') && !!${LE}.querySelector('tbody textarea[data-k="note"]')`));
  const h0 = await E(`Math.round(${ta}.getBoundingClientRect().height)`);
  await E(`(()=>{const t=${ta};t.focus();t.setSelectionRange(t.value.length,t.value.length);t.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',altKey:true,bubbles:true,cancelable:true}));t.setRangeText('- Bột ABC 4kg',t.selectionStart,t.selectionEnd,'end');t.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  const h1 = await E(`Math.round(${ta}.getBoundingClientRect().height)`);
  T('Alt+Enter xuống dòng trong ô Tên, ô tự cao lên', await E(`${ta}.value`) === 'Bình chữa cháy ABC 4kg\n- Bột ABC 4kg' && h1 > h0 + 8, [h0, h1]);
  T('ô một dòng vẫn thấp (≤ 30px)', h0 <= 30, h0);
  // Enter (không Alt) sang ô cùng cột dòng dưới
  await E(`${ta}.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))`); await sleep(100);
  T('Enter trong ô Tên → ô Tên dòng dưới', await E(`document.activeElement.getAttribute('data-k')+'/'+document.activeElement.getAttribute('data-i')`) === 'name/1');
  // Phím mũi tên
  const key = (k, sel) => E(`(()=>{const t=document.activeElement;${sel || ''}t.dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',bubbles:true,cancelable:true}));return document.activeElement.getAttribute('data-k')+'/'+document.activeElement.getAttribute('data-i')})()`);
  await E(`${LE}.querySelector('tbody input[data-k="qty"][data-i="0"]').focus()`);
  T('↓ ở ô SL → ô SL dòng dưới', await key('ArrowDown') === 'qty/1');
  T('↑ → ô SL dòng trên', await key('ArrowUp') === 'qty/0');
  T('→ khi cả ô đang chọn → sang ô bên phải', await key('ArrowRight', 't.select();') !== 'qty/0');
  await E(`${LE}.querySelector('tbody input[data-k="qty"][data-i="0"]').focus()`);
  T('← khi con trỏ giữa chữ → vẫn ở ô (sửa chữ)', await key('ArrowLeft', 't.value="10";t.setSelectionRange(1,1);') === 'qty/0');
  T('← khi con trỏ ở đầu chữ → ô bên trái (ĐVT)', await key('ArrowLeft', 't.setSelectionRange(0,0);') === 'unit/0');
  await E(`(()=>{const t=${ta};t.focus();t.setSelectionRange(0,0)})()`);
  T('↓ trong ô Tên nhiều dòng khi con trỏ ở dòng đầu → vẫn ở ô', await key('ArrowDown') === 'name/0');
  // Gõ Thương hiệu - Xuất xứ → lưu tách brand / origin
  await E(`(()=>{const i=${LE}.querySelector('tbody input[data-k="origin"][data-i="1"]');i.value='Việt Nam';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  // Thêm dòng: lấy VAT dòng trên (10)
  await E(`[...document.querySelectorAll('#view button')].find(b=>/^\\+ ?(Thêm )?dòng/i.test(b.textContent.trim())).click()`); await sleep(300);
  await E(`(()=>{const t=${LE}.querySelector('tbody textarea[data-k="name"][data-i="2"]');t.value='Đầu phun';t.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const v2 = await E(`[...${LE}.querySelectorAll('tbody input[data-k="vat_line"]')].map(x=>x.value)`);
  T('dòng mới lấy VAT của dòng trên', JSON.stringify(v2) === '["8","10","10"]', v2);
  await pg.shot('/tmp/s83_bg.png');
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Lưu'||/^Lưu( báo giá)?$/.test(b.textContent.trim())).click()`); await sleep(1800);
  const qid2 = await E(`(location.hash.match(/quote\\/([^?]+)/)||[])[1]`); 
  const g = (await A('get', { table: 'quotes', id: qid2 || qq.id })).data, it = g.items.sort((a, b) => a.line_no - b.line_no);
  T('lưu: tên có xuống dòng, brand / origin tách riêng, VAT dòng cũ = 8', it[0].name === 'Bình chữa cháy ABC 4kg\n- Bột ABC 4kg' && it[1].brand === 'Ha To' && it[1].origin === 'Việt Nam' && +it[0].vat_line === 8 && it[0].brand === 'Tomoken', it.map(x => [x.name, x.brand, x.origin, x.vat_line]));
  T('tổng tiền không đổi khi điền VAT dòng cũ', +g.quote.vat_pct === 8, g.quote.vat_pct);
  // HĐ/PO: cột gộp, ẩn ô VAT
  const po = (await A('convertQuote', { quote_id: qq.id, type: 'PO', doc_no: 'PO-83' })).data.doc;
  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2200); await SUA();
  const dth = await E(`[...document.querySelector('#docLines table.le thead').querySelectorAll('th')].map(t=>t.textContent.trim())`);
  T('bản 103 HĐ/PO: cột Thương hiệu, Xuất xứ riêng (bỏ cột gộp)', dth.includes('Thương hiệu') && dth.includes('Xuất xứ') && !dth.includes('Thương hiệu - Xuất xứ'), dth);
  T('HĐ/PO: ô VAT chung đã ẩn', await E(`(()=>{const l=[...document.querySelectorAll('#view .fg label')].find(x=>/^VAT/.test(x.textContent.trim()));return !l||l.offsetParent===null})()`));
  T('HĐ/PO: tên nhiều dòng hiện đủ', await E(`document.querySelector('#view table.le tbody textarea[data-k="name"]').value`) === 'Bình chữa cháy ABC 4kg\n- Bột ABC 4kg');
  await pg.shot('/tmp/s83_po.png');
  // Chi tiết dòng vẫn tách Thương hiệu / Xuất xứ
  await E(`document.querySelector('#view table.le tbody .le-no').click()`); await sleep(600);
  T('hộp Chi tiết dòng: ô Thương hiệu và Xuất xứ riêng', await E(`(()=>{const t=document.querySelector('.leln').textContent;return /Thương hiệu/.test(t)&&/Xuất xứ/.test(t)})()`));
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(300);
  // Đơn mua: ẩn VAT mặc định, dòng cũ trống điền VAT chung
  const ncc = (await A('supplierSave', { rec: { name: 'NCC 83' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-01', vat_pct: 8, status: 'DA_DAT' }, items: [{ project_id: pj.id, name: 'Bình', unit: 'Bình', qty: 1, price: 100000 }] })).data;
  const puId = (pu.purchase || pu).id;
  await E(`MEMO={};location.hash='#/purchase/${puId}'`); await sleep(2800); await SUA();
  const pv = await E(`(()=>{const l=[...document.querySelectorAll('#view .fg label')].find(x=>/VAT mặc định/.test(x.textContent));const s=document.querySelector('#view select.puvat');return {hid:!l||l.offsetParent===null,btn:!!document.getElementById('btnPuVatAll'),v:s&&s.value}})()`);
  T('đơn mua: ẩn "VAT mặc định", bỏ nút áp tất cả, dòng cũ trống hiện 8%', pv.hid && !pv.btn && pv.v === '8', pv);
  // Phiếu giao: cột Tên / Quy cách rộng
  await E(`MEMO={};location.hash='#/delivery/new?project=${pj.id}'`); await sleep(2000);
  const errs = await E('window.__errs || []');
  T('không lỗi console', !errs.length, errs);
  console.log(`\n${ok} đạt, ${bad} lỗi`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

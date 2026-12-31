// Bản 217: câu chữ giao diện. Tên gọi thống nhất, nút lọc nhiều nhóm không lặp "Tất cả", hộp Xóa dữ liệu tách ý, không còn gạch ngang dài giữa câu.
const { launch, open } = require('./cdp'); const fs = require('fs'), path = require('path'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = process.env.SHOT217 || ''; let ok = 0, bad = 0;
const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  console.log('1. Rà mã nguồn');
  const S = path.join(__dirname, '../src'), hits = [];
  // chữ in ra giấy / tệp gửi đi giữ nguyên: Gói đối chiếu, Tóm tắt, Giá trị ký, nhật ký tốc độ, "— chọn … —"
  const KEEP = /Gói đối chiếu — |Tóm tắt — |Giá trị ký \(chưa VAT\) — theo |NHẬT KÝ TỐC ĐỘ HA TO — /;
  fs.readdirSync(S).filter(f => /^Js_/.test(f)).forEach(f => fs.readFileSync(path.join(S, f), 'utf8').split('\n').forEach((l, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
    for (const m of l.replace(/\s\/\/\s.*$/, '').matchAll(/'((?:[^'\\]|\\.)*)'/g)) { const s = m[1]; if (KEEP.test(s) || !/[à-ỹđ]/i.test(s)) continue; if (/\S — \S/.test(s) || /^ — [a-zà-ỹđ]/i.test(s) || /\b[Tt]ick\b/.test(s) || /\bCopy\b/.test(s) || /PLHĐ/.test(s)) hits.push(f + ':' + (i + 1) + ' ' + s.slice(0, 60)); }
  }));
  T('không còn gạch ngang dài giữa câu, "tick", "Copy", "PLHĐ" trong chữ giao diện', hits.length === 0, hits);

  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), G = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: SHOT ? 2 : 1, mobile: !!m }); await dims(1366, 860);
  const shot = async n => { if (SHOT) { await E(`document.querySelectorAll('#toasts>*').forEach(x=>x.remove());1`); await pg.shot(SHOT + '/' + n + '.png'); } };
  await E(`window.__e=[];window.addEventListener('error',e=>{if(!/ResizeObserver loop/.test(e.message))__e.push(e.message)});window.addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))`);
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Mẫu','Vòi','Cuộn vòi chữa cháy D50','VD50','Cuộn',400000,520000,'Đang bán'],[2,'Ha To','Tủ','Tủ chữa cháy trong nhà','TCC-01','Cái',1500000,2500000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const go = async (h, w) => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());if(S.draftCtl)S.draftCtl.clear();location.hash='#/projects'`); await sleep(500); await E(`location.hash=${JSON.stringify(h)}`); await sleep(w || 2400); };
  const cu = await G('save', { table: 'customers', rec: { name: 'Khách Mẫu' } }), pj = await G('save', { table: 'projects', rec: { name: 'Dự án Mẫu', customer_id: cu.id, status: 'Đang thực hiện' } });
  const it = (code, name, model, unit, qty, price) => ({ code, name, model, unit, qty, price });
  const hd = (await G('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: '01/HĐ-MẪU', sign_date: await E('today()'), vat_pct: 10 }, items: [it('SP0001', 'Cuộn vòi chữa cháy D50', 'VD50', 'Cuộn', 50, 520000), it('SP0002', 'Tủ chữa cháy trong nhà', 'TCC-01', 'Cái', 10, 2500000)] })).doc;
  await G('stockVoucherSave', { rec: { kind: 'DAU_KY', date: await E('today()') }, items: [{ item_code: 'SP0001', qty: 80, price: 400000 }] }).catch(e => console.log('  (tồn đầu kỳ)', e.message));
  const qt = (await G('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [it('SP0001', 'Cuộn vòi chữa cháy D50', 'VD50', 'Cuộn', 50, 520000)] })).quote;
  await E('MEMO={};reloadLookups()'); await sleep(400);

  console.log('2. Tồn kho'); await go('#/stock');
  const chips = () => E(`[...document.querySelectorAll('#view .fchip')].map(b=>b.textContent.trim().replace(/\\s+/g,' ')+(b.classList.contains('on')?'*':''))`), rows = () => E(`document.querySelectorAll('#view table.t tbody tr.rw,#view table.t tbody tr[tabindex]').length||[...document.querySelectorAll('#view table.t tbody tr')].filter(r=>/SP0/.test(r.textContent)).length`);
  const press = async s => { await E(`[...document.querySelectorAll('#view .fchip')].find(b=>b.textContent.trim().startsWith(${JSON.stringify(s)})).click()`); await sleep(300); };
  let cs = await chips(); T('nút đầu mỗi nhóm ghi tên nhóm, không còn "Tất cả" lặp', !cs.some(x => /^Tất cả/.test(x)) && cs.some(x => /^Mọi tình trạng/.test(x)) && cs.some(x => /^Mọi mã/.test(x)) && !cs.some(x => /^Mọi khả dụng/.test(x)), cs);
  const n0 = await rows(); await press('Thiếu hàng'); const n1 = await rows(); cs = await chips();
  T('bấm "Thiếu hàng": chỉ còn mã thiếu', n0 === 2 && n1 === 1 && cs.some(x => /^Thiếu hàng.*\*$/.test(x)), [n0, n1, cs]); await press('Thiếu hàng'); T('bấm lại: bỏ lọc, hiện đủ', await rows() === n0 && !(await chips()).some(x => /^Thiếu hàng.*\*$/.test(x)), await chips());
  T('công thức dùng đúng tên cột', await E(`/Tồn thực \\+ Nhập dự kiến − Xuất dự kiến/.test(document.getElementById('view').textContent)&&[...document.querySelectorAll('#view th')].some(x=>x.textContent.trim()==='Nhập dự kiến')&&!/Đang về/.test(document.getElementById('view').textContent)`));
  T('phần giải thích gập sẵn', await E(`!document.getElementById('stkHow').open`)); await shot('1_kho'); await E(`document.querySelector('#stkHow summary').click()`); await sleep(200);
  T('bấm "Cách tính": hiện đủ hai định nghĩa', await E(`(()=>{const d=document.getElementById('stkHow');return d.open&&/Đã đặt/.test(d.textContent)&&/chưa hoàn thành/.test(d.textContent)&&d.offsetHeight>30})()`));
  await dims(390, 844, true); await go('#/stock'); T('điện thoại: trang Kho không tràn ngang', await E(`document.documentElement.scrollWidth<=391`), await E('document.documentElement.scrollWidth')); await shot('m1_kho'); await dims(1366, 860);
  await go('#/docs'); cs = await chips(); T('bảng chỉ có một nhóm nút lọc vẫn ghi "Tất cả"', /^Tất cả/.test(cs[0] || ''), cs);

  console.log('3. Hợp đồng, phiếu giao'); await go('#/doc/' + hd.id);
  T('mục gập trong HĐ: không còn gạch ngang', await E(`document.querySelector('#hdText2 summary').textContent==='Nội dung văn bản HĐ Căn cứ, Điều 1–8, hồ sơ thanh toán'&&!/—/.test(document.querySelector('#hdParties summary').textContent)`), await E(`document.querySelector('#hdText2 summary').textContent`)); await shot('2_hd');
  await go(`#/delivery/new?project=${pj.id}&doc=${hd.id}`, 3000);
  T('phiếu giao: ô in tờ riêng ghi rõ tên biên bản', await E(`/In biên bản giao nhận chứng từ thành tờ riêng/.test(document.querySelector('.dl-att-b').textContent)`)); await E(`document.querySelector('.dl-att-b').scrollIntoView({block:'center'})`); await sleep(200); await shot('3_phieu_giao');
  console.log('4. Nhân bản'); await go('#/quote/' + qt.id); await E(`document.getElementById('btnQNew').click()`); await sleep(300);
  T('menu báo giá: Nhân bản, vẫn đủ mục', await E(`document.getElementById('miCopy')&&document.getElementById('miCopy').textContent==='Nhân bản'||[...document.querySelectorAll('[role=menuitem]')].some(b=>b.textContent==='Nhân bản')`), await E(`[...document.querySelectorAll('[role=menuitem]')].map(b=>b.textContent)`));
  await E(`document.querySelectorAll('.pop').forEach(p=>p._close?p._close():p.remove());1`);
  console.log('5. Xóa dữ liệu'); await go('#/config'); await E(`resetDataModal();1`); await sleep(1200); const dx = await E(`document.querySelector('#modals').textContent`);
  T('đủ ý: xóa vĩnh viễn, sao lưu, 001, chứng từ con, không cấp lại, Khôi phục', ['Xóa vĩnh viễn trên Drive', 'HA TO / Sao lưu', 'bắt đầu lại từ 001', 'mọi chứng từ con', 'không cấp lại', 'Khôi phục'].every(s => dx.includes(s)), dx.slice(0, 600));
  T('vẫn phải gõ XOA để xác nhận', await E(`!!document.querySelector('#modals input[placeholder*="XOA"]')`)); await shot('4_xoa_du_lieu');
  const er = await E('__e'); T('không có lỗi console', !er.length && !pg.logs.length, [er, pg.logs]);
  console.log(`\nui217: ${ok} đạt, ${bad} lỗi`); pg.close(); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

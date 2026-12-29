// Bản 198 (giao diện): Cấu hình → Danh mục dùng chung; hộp "Đã đổi n thông số so với HĐ / PO" sau khi lưu phiếu xuất xưởng; ghép chữ Quy cách.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = async (a, p) => { const r = await E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`); return r && r.ok ? r.data : { ERR: r }; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && !r0.ERR) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: !!m }); await size(1366, 900);
  const click = q => E(`document.querySelector(${JSON.stringify(q)}).click()`), txtOf = q => E(`(document.querySelector(${JSON.stringify(q)})||{}).innerText`), shot = async n => { await E(`document.querySelectorAll('.toast').forEach(x=>x.remove())`); await pg.shot(SHOT + '/' + n + '.png'); };
  const btn = t => E(`(()=>{const b=[...document.querySelectorAll('#modals button')].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(t)}).pop();if(!b)return 0;b.click();return 1})()`);
  const go = async h => { await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());MEMO={};location.hash='${h}x'`); await sleep(300); await E(`location.hash='${h}'`); await sleep(2200); };
  const cu = await A('save', { table: 'customers', rec: { name: 'Khách 198' } }), pj = await A('save', { table: 'projects', rec: { name: 'Chung cư 198', customer_id: cu.id } });
  const q = await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, status: 'Đã gửi' }, items: [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 10, price: 1000000, spec: 'H1200 x W700 x D220 (mm), Lắp nổi' }] }), qid = (q.quote || q).id;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO.01', sign_date: '2026-12-01', vat_pct: 10, source_quote_id: qid, ext: { po_kind: 'own' } }, items: [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 10, price: 1000000, spec: 'H1200 x W700 x D220 (mm), Lắp nổi' }, { name: 'Bình CO2 MT5', unit: 'Bình', qty: 5, price: 500000 }] })).doc;
  const items = async () => (await A('get', { table: 'docs', id: po.id })).items, it = await items();
  const gh = async (st, n) => (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-2' + n, status: st }, items: it.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 1 })) })).delivery;
  const g1 = await gh('DA_GIAO', 0), g2 = await gh('NHAP', 4); await E(`MEMO={};reloadLookups()`); await sleep(400);
  console.log('— 1. Danh mục dùng chung');
  await go('#/config');
  T('5 dòng danh mục, bỏ ô Loại chi phí cũ', await E(`document.querySelectorAll('#cfgLists tbody tr').length`) === 5 && !/mỗi dòng một loại/.test(await txtOf('#view')), await txtOf('#cfgLists'));
  await E(`document.querySelector('#cfgLists').scrollIntoView({block:'center'})`); await shot('s198_1_danh_muc');
  await click('#cfgLists tr[data-l="mount"] button'); await sleep(300);
  await E(`(()=>{const i=[...document.querySelectorAll('.ls-c[data-k="mount"] input')].find(x=>x.value==='Lắp nổi');i.value='Lắp nổi trên tường';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await btn('Lưu danh mục'); await sleep(700); const a1 = await txtOf('#lsAsk');
  T('đổi tên: hỏi rõ số dòng đổi, số dòng giữ', /Đổi tên “Lắp nổi” thành “Lắp nổi trên tường”/.test(a1 || '') && /giữ nguyên/.test(a1), a1); await shot('s198_2_doi_ten');
  await click('#btnLsOnly'); await sleep(900);
  T('ô chọn ở quy cách và xuất xưởng có tên mới ngay', await E(`SPF_LISTS.mount.includes('Lắp nổi trên tường')&&specParse('Lắp nổi').mount==='Lắp nổi'&&spfNew('mount','nổi')==='Lắp nổi trên tường'`));
  const back = await A('listSave', { lists: { mount: ['Lắp âm tường', 'Lắp nổi', 'Treo tường', 'Ngoài nhà'].map(x => ({ name: x })) } }); await E(`listsApply(${JSON.stringify(back.lists)})`);
  await go('#/config'); await click('#cfgLists tr[data-l="task_type"] button'); await sleep(300);
  await E(`[...document.querySelectorAll('.ls-c button')].pop().click()`); await sleep(100); await E(`(()=>{const i=document.activeElement;i.value='Đi hải quan';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await btn('Lưu danh mục'); await sleep(900);
  T('thêm loại công việc: lưu thẳng, không hỏi', await E(`TASK_TYPES.includes('Đi hải quan')&&!document.querySelector('#lsBox')`)); await go('#/tasks'); T('trang Công việc có loại mới', await E(`[...document.querySelectorAll('select option')].some(o=>o.value==='Đi hải quan')`));
  await go('#/config'); await click('#cfgLists tr[data-l="unit"] button'); await sleep(300); await click('.ls-c .ls-r button'); await sleep(200);
  T('bỏ tên phải xác nhận', await E(`!!document.querySelector('.pop')&&document.querySelectorAll('.ls-c .ls-r').length===LE_UNITS.length`)); await E(`document.querySelectorAll('#modals .ov,.pop').forEach(x=>x.remove())`);
  console.log('— 2. Ghép chữ Quy cách');
  const sp = (s, a, r) => E(`specPut(${JSON.stringify(s)},${JSON.stringify(a)},${JSON.stringify(r)})`);
  const cs = [['', { mat: 'Thép', t: '1.2 mm' }, {}, 'dày 1.2 mm, Thép'], ['KT 600x1500x350mm; có khóa', { mount: 'Lắp nổi' }, {}, 'KT 600x1500x350mm; có khóa, Lắp nổi'], ['H1200 x W700 x D220 (mm), Lắp nổi', { mat: 'Thép tráng kẽm' }, { mount: 'Lắp âm tường' }, 'H1200 x W700 x D220 (mm), Lắp âm tường, Thép tráng kẽm'],
    ['600 x 1500 x 350 (mm), Lắp nổi, có khóa', {}, { mount: 'Treo tường' }, '600 x 1500 x 350 (mm), Treo tường, có khóa'], ['600 x 1500 x 350 (mm), Lắp nổi', {}, { dim: '700 x 1500 x 350 (mm)' }, '700 x 1500 x 350 (mm), Lắp nổi'], ['tôn dày 1.6mm sơn tĩnh điện đỏ kèm kính', {}, { t: '2 mm' }, 'dày 2 mm, Tôn, Sơn tĩnh điện đỏ, kèm kính'], ['tôn 1.0, âm tường', {}, { t: '1.2 mm' }, 'dày 1.2 mm, Tôn, âm tường']];
  for (const x of cs) { const g = await sp(x[0], x[1], x[2]); T(`"${x[0]}" → "${x[3]}"`, g === x[3], g); }
  console.log('— 3. Lưu phiếu xuất xưởng');
  const openCert = async rec => { await go('#/project/' + pj.id); await E(`entityModal('certs','${pj.id}',${JSON.stringify(rec)},route)`); await sleep(1800); };
  const setP = (k, v) => E(`(()=>{if(!document.querySelector('#certListMd'))document.querySelector('#certList tr[data-i]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));const tr=[...document.querySelectorAll('#modals .cert-tw tbody tr')].find(r=>new RegExp(${JSON.stringify(k)},'i').test(r.querySelector('input').value));const i=tr.querySelectorAll('input')[1];i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));[...document.querySelectorAll('#modals .ov')].pop()._close();return 1})()`);      // bản 205: sửa trong bảng điền 1 thiết bị
  await openCert({ delivery_id: g2.id }); await setP('kiểu lắp', 'Lắp âm tường'); await setP('vật liệu', 'Thép tráng kẽm'); await btn('Lưu xuất xưởng'); await sleep(1800);
  const m = await txtOf('#modals .ov:last-child'); T('hiện hộp Đã đổi 2 thông số, ghi rõ PO.01 / báo giá', /Đã đổi 2 thông số/.test(m || '') && /PO\.01/.test(m), m);
  T('ô trống chọn sẵn; ô khác số phải chọn, chưa tự chọn', await E(`document.querySelectorAll('#certSync tbody input[type=radio]').length`) === 2 && await E(`document.querySelectorAll('#certSync tbody input:checked').length`) === 0 && await txtOf('#btnCsyOk') === 'Cập nhật 3 nơi', await txtOf('#btnCsyOk'));
  await click('#certSync input[type=radio][value="1"]'); await sleep(100); T('liệt kê PO, báo giá nội bộ, phiếu nháp, phiếu đã giao giữ nguyên', new RegExp('PO\\.01, cột Quy cách[\\s\\S]*Báo giá[\\s\\S]*nội bộ[\\s\\S]*nháp ' + g2.code + '[\\s\\S]*' + g1.code + ' đã giao, đã in: giữ nguyên').test(await txtOf('#csyPl')), await txtOf('#csyPl')); await shot('s198_3_dong_bo_nguoc');
  await click('#btnCsyOk'); await sleep(1500); const want = 'H1200 x W700 x D220 (mm), Lắp âm tường, Thép tráng kẽm';
  T('PO và báo giá ghi theo phiếu xuất xưởng', (await items())[0].spec === want && (await A('get', { table: 'quotes', id: qid })).items[0].spec === want, (await items())[0].spec);
  const ce = (await A('list', { table: 'certs', project_id: pj.id }))[0]; await openCert(ce); await btn('Lưu xuất xưởng'); await sleep(1500); T('lưu lại khi đã khớp: không hỏi', !(await E(`!!document.querySelector('#certSync')`)));
  await openCert(ce); await setP('độ dày', '1.5 mm'); await btn('Lưu xuất xưởng'); await sleep(1700); T('thêm độ dày: hỏi 1 thông số, chọn sẵn', /Đã đổi 1 thông số/.test(await txtOf('#modals .ov:last-child') || '') && !(await E(`document.querySelector('#btnCsyOk').disabled`)));
  await size(390, 844, true); await sleep(400); await shot('s198_4_dien_thoai'); T('điện thoại: hộp không tràn ngang', await E(`document.documentElement.scrollWidth<=391`)); await size(1366, 900);
  await btn('Chỉ sửa phiếu này'); await sleep(300); T('Chỉ sửa phiếu này: PO giữ nguyên', (await items())[0].spec === want);
  const ce2 = (await A('list', { table: 'certs', project_id: pj.id }))[0]; await openCert(ce2); await btn('Lưu xuất xưởng'); await sleep(1500); T('đã chọn Chỉ sửa phiếu này thì lần lưu sau không hỏi lại', !(await E(`!!document.querySelector('#certSync')`)));
  T('không có lỗi console', pg.logs.length === 0, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });

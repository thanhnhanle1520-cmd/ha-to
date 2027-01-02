// Bản 218: phiếu giao trên màn hình — ngày lập / ngày giao / chưa hẹn, căn cứ nhiều văn bản có nút bỏ, Lưu = nháp, nút Giao hàng + xác nhận, Hoàn tác, chuyển lại chưa giao.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = n => iso(new Date(Date.now() + n * 864e5)), dmy = s => s.split('-').reverse().join('/');
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const dims = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await dims(1536, 730);
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)};1`); await sleep(w || 2600); };
  const click = async (s, w) => { await E(`document.querySelector(${JSON.stringify(s)}).click();1`); await sleep(w || 300); }, txt = s => E(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`);
  const acts = () => E(`[...document.querySelectorAll('#acts button')].filter(b=>!b.hidden&&b.offsetWidth).map(b=>b.textContent.trim()+(b.classList.contains('pri')?'*':''))`);
  const seen = s => E(`(()=>{const e=document.querySelector(${JSON.stringify(s)});return !!e&&e.offsetHeight>0})()`), bs = () => E(`[...document.querySelectorAll('#basisBox .bs-c>span')].map(x=>x.textContent).join('|')`);
  const addBs = async v => { await E(`(()=>{const i=document.getElementById('basisAdd');i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})();1`); await sleep(200); };
  const setD = async (l, v) => { await E(`(()=>{const e=[...document.querySelectorAll('#dlHead label')].find(x=>x.querySelector('.fl').textContent===${JSON.stringify(l)}).querySelector('input');e._flatpickr?e._flatpickr.setDate(${JSON.stringify(v)},true):(e.value=${JSON.stringify(v)},e.dispatchEvent(new Event('change')))})();1`); await sleep(200); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 218' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 218', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const mkDoc = async (type, no, x) => { const d = (await A('save', { table: 'docs', rec: Object.assign({ type, project_id: pj.id, customer_id: cu.id, sign_date: addD(-5), doc_no: no }, x), items: [{ name: 'Bình bột ' + no, spec: 'VL: Đồng thau | Mạ Chrome', unit: 'Bình', qty: 10, price: 100000, vat_line: 8 }] })).data.doc; d.it = (await A('get', { table: 'docs', id: d.id })).data.items[0]; return d; };
  const hd = await mkDoc('HD', 'HD-218'), po = await mkDoc('PO', 'PO-218', { ext: { po_kind: 'own' } });
  const old = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: addD(2), status: 'NHAP', note: 'ghi chú cũ' }, items: [{ doc_id: hd.id, doc_item_id: hd.it.id, name: hd.it.name, unit: 'Bình', qty: 1 }] })).data.delivery;
  const huy = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: addD(1), status: 'HUY' }, items: [{ doc_id: hd.id, doc_item_id: hd.it.id, name: hd.it.name, unit: 'Bình', qty: 1 }] })).data.delivery;
  await E('reloadLookups()');

  console.log('— 1. Phiếu mới');
  await go('#/delivery/new?project=' + pj.id + '&doc=' + po.id, 3000);
  T('không còn thanh trạng thái, ô Ghi chú chung, mục gập "Thông tin in biên bản"', await E(`!document.querySelector('#dlHead [data-v=DA_GIAO]')&&![...document.querySelectorAll('#dlHead .fl')].some(x=>x.textContent==='Ghi chú')&&!document.querySelector('#dlPrint')`));
  T('"Giao hàng" là nút phụ, "Lưu" là nút chính', (await acts()).slice(-2).join() === 'Giao hàng,Lưu*', await acts());
  T('ngày lập và ngày giao tự điền hôm nay, xem trước câu in', (await txt('#etaHint')).includes('Thời gian giao dự kiến: Ngày ' + dmy(addD(0)) + '", thông báo lập ngày ' + dmy(addD(0))), await txt('#etaHint'));
  await setD('Ngày giao hàng', addD(3)); T('đổi ngày giao → câu in đổi theo, ngày lập giữ nguyên', (await txt('#etaHint')).includes('Ngày ' + dmy(addD(3)) + '", thông báo lập ngày ' + dmy(addD(0))), await txt('#etaHint'));
  T('ô ghi cách khác đang ẩn', !await seen('.dl-eta')); await click('#btnEtaText'); T('bấm "Ghi cách khác" → hiện ô chữ, con trỏ ở đó', await seen('.dl-eta') && await E(`document.activeElement.closest('.dl-eta')!==null`));
  await E(`document.activeElement.blur();1`); await click('#btnEtaDate'); T('"Lấy theo ngày giao" → trở lại theo ngày', !await seen('.dl-eta') && (await txt('#etaHint')).includes(dmy(addD(3))));
  T('căn cứ tự chọn theo hàng', await bs() === 'PO PO-218', await bs());
  await addBs('HĐ HD-218'); await addBs('phụ lục hđ số 05/PL'); await addBs('7788');
  T('chọn thêm HĐ, gõ tay phụ lục và số trơn (coi là PO)', await bs() === 'PO PO-218|HĐ HD-218|Phụ lục HĐ 05/PL|PO 7788', await bs());
  T('câu in ghép đúng thứ tự', /Căn cứ theo Hợp đồng số: HD-218, Phụ lục hợp đồng số: 05\/PL và PO số: PO-218, 7788"/.test(await txt('#basisHint')), await txt('#basisHint'));
  await addBs('HĐ HD-218'); T('chọn trùng thì không thêm', (await bs()).split('|').length === 4);
  const hit = await E(`(()=>{const b=document.querySelector('.bs-c button').getBoundingClientRect();return Math.min(b.width,b.height)})()`); T('nút bỏ ≥ 24px, có tên đọc được', hit >= 24 && /^Bỏ căn cứ PO PO-218$/.test(await E(`document.querySelector('.bs-c button').getAttribute('aria-label')`)), hit);
  await click('.bs-c:nth-of-type(4) button'); await click('.bs-c:nth-of-type(3) button'); T('bỏ được từng cái', await bs() === 'PO PO-218|HĐ HD-218', await bs());
  await E(`document.activeElement.blur();document.querySelector('#dlLines table.le [data-k=qty]').value='4';document.querySelector('#dlLines table.le [data-k=qty]').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#dlHead [data-v=TRONG]').click();1`); await sleep(600);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()==='Lưu').click();1`); await sleep(2800);
  const code = (await E('location.hash')).split('/')[2], G = async id => (await A('get', { table: 'deliveries', id: id || code })).data;
  let g = await G(); T('Lưu → nháp, ghi đủ ngày lập, ngày giao, căn cứ, để trống biên bản', g.delivery.status === 'NHAP' && g.delivery.notice_date === addD(0) && g.delivery.date === addD(3) && g.delivery.print_date === 'TRONG' && g.delivery.basis_refs.length === 2 && g.items[0].qty == 4, g.delivery);
  T('đang xem: nhãn Nháp, "Sửa" phụ, "Giao hàng" chính', await txt('#dlState') === 'Nháp' && (await acts()).slice(-2).join() === 'Sửa,Giao hàng*', await acts());
  T('chế độ xem: không nhắc nhầm "Chưa nhập: Ngày trên biên bản", hiện "Để trống ghi tay"', !/Chưa nhập:[^.]*Ngày trên biên bản/.test(await txt('#dlHead .vl-miss')) && /Để trống ghi tay/.test(await txt('#dlHead')));
  T('chế độ xem: căn cứ còn hiện, ô thêm ẩn', await bs() === 'PO PO-218|HĐ HD-218' && !await seen('#basisAdd'));
  T('không tràn ngang ở 1536', await E(`document.documentElement.scrollWidth<=innerWidth`)); await click('#btnEdit'); T('bấm Sửa: "Giao hàng" phụ đứng trước "Lưu" chính', (await acts()).slice(-2).join() === 'Giao hàng,Lưu*', await acts());

  console.log('— 2. Giao hàng');
  await E(`document.querySelector('#dlLines table.le [data-k=qty]').value='12';document.querySelector('#dlLines table.le [data-k=qty]').dispatchEvent(new Event('input',{bubbles:true}));1`); await sleep(700); await click('#btnGiao', 1200);
  const q = await txt('#giaoAsk'), ti = await txt('#modals .mh b'); T('hộp xác nhận: mã, số dòng, tổng SL, khách, cảnh báo vượt', /^Xác nhận đã giao GH\d{4}-\d{3}\?$/.test(ti) && /1 dòng hàng, tổng SL 12, cho Khách 218/.test(q) && /giao 12 > còn lại 10/.test(q), [ti, q]);
  T('ngày hẹn còn ở tương lai → ngày thực tế điền hôm nay', await E(`document.getElementById('giaoDate').value`) === addD(0));
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>b.textContent==='Chưa giao').click();1`); await sleep(300); T('"Chưa giao" → không đổi gì', (await G()).delivery.status === 'NHAP' && (await G()).items[0].qty == 4);
  await E(`document.querySelector('#dlLines table.le [data-k=qty]').value='5';document.querySelector('#dlLines table.le [data-k=qty]').dispatchEvent(new Event('input',{bubbles:true}));1`); await sleep(700); await click('#btnGiao', 1200); T('trong khối lượng → không có khung cảnh báo', !await seen('#giaoAsk .gh-w')); await click('#btnGiaoOk', 2800);
  g = await G(); T('xác nhận → Đã giao, ngày thực tế hôm nay, lưu luôn SL vừa sửa', g.delivery.status === 'DA_GIAO' && g.delivery.date === addD(0) && g.items[0].qty == 5, g.delivery);
  T('thông báo giao hàng giữ ngày dự kiến đã hẹn', g.delivery.eta_text === 'Ngày ' + dmy(addD(3)), g.delivery.eta_text); T('nhãn "Đã giao", hết nút Giao hàng', await txt('#dlState') === 'Đã giao ' + dmy(addD(0)) && !(await acts()).some(x => /^Giao hàng/.test(x)), await acts());
  await E(`[...document.querySelectorAll('#toasts .ta')].find(b=>b.textContent==='Hoàn tác').click();1`); await sleep(2600);
  g = await G(); T('Hoàn tác → Nháp, trả ngày hẹn cũ, nút Giao hàng hiện lại', g.delivery.status === 'NHAP' && g.delivery.date === addD(3) && await seen('#btnGiao'), g.delivery);
  await click('#btnGiao', 1200); await click('#btnGiaoOk', 2800); await click('#btnActMore'); await E(`[...document.querySelectorAll('.pop button')].find(b=>/Chuyển lại chưa giao/.test(b.textContent)).click();1`); await sleep(400);
  T('⋯ → Chuyển lại chưa giao: hỏi một bước', /Số đã giao, kho và tiền phải thu tính lại/.test(await txt('#modals .mb'))); await E(`document.querySelector('#modals .mf .pri').click();1`); await sleep(2600); T('xác nhận → Nháp', (await G()).delivery.status === 'NHAP');
  await click('#btnEdit'); await click('#btnEtaNone'); T('"Chưa hẹn" → ngày giao trống, in chỗ chấm', /dự kiến: ……"/.test(await txt('#etaHint')), await txt('#etaHint')); await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()==='Lưu').click();1`); await sleep(2600); T('lưu được phiếu chưa hẹn', (await G()).delivery.date === '' && (await G()).delivery.eta_text === '', (await G()).delivery);

  console.log('— 2b. In: quy cách');
  const pv = () => E(`document.querySelector('.pd-fr').srcdoc||''`), tick = async k => { await E(`document.querySelector('#pvSpec_${k}').click();1`); await sleep(1500); };
  await go('#/delivery/' + code, 2800); await click('#btnDlPrint', 2200);
  T('hai ô tích riêng: quy cách tủ bật, quy cách kỹ thuật tắt', await E(`document.querySelector('#pvSpec_q').checked&&!document.querySelector('#pvSpec_t').checked`)); T('xem trước không có quy cách kỹ thuật', (await pv()).length > 200 && !(await pv()).includes('Đồng thau'));
  await tick('t'); T('bật quy cách kỹ thuật → xem trước có, máy nhớ', (await pv()).includes('Đồng thau') && await E(`localStorage.getItem('hato_print_spec2')`) === 'qt'); await tick('t');
  await E(`localStorage.removeItem('hato_print_spec2');1`);

  console.log('— 3. Phiếu cũ');
  await go('#/delivery/' + old.id, 2800); T('phiếu cũ có ghi chú vẫn hiện ghi chú', /ghi chú cũ/.test(await txt('#dlHead')) || await E(`[...document.querySelectorAll('#dlHead textarea')].some(x=>x.value==='ghi chú cũ')`)); await click('#btnEdit'); await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()==='Lưu').click();1`); await sleep(2600);
  g = (await G(old.id)).delivery; T('lưu lại phiếu cũ không tự thêm ngày lập, căn cứ', !g.notice_date && !(g.basis_refs || []).length && g.note === 'ghi chú cũ' && g.date === addD(2) && !g.eta_text, g);
  await go('#/delivery/' + huy.id, 2800); T('phiếu Hủy cũ vẫn mở được, ghi "Đã hủy", không có Giao hàng', await txt('#dlState') === 'Đã hủy' && !await seen('#btnGiao'));

  console.log('— 4. Thêm đợt giao trong PO, điện thoại');
  await go('#/project/' + pj.id + '/deliveries/' + po.id, 3200); if (!await seen('#quickDeliv')) await click('#btnDlAdd');
  T('ô nhập đợt giao: không còn chọn trạng thái', await E(`!document.querySelector('#quickDeliv .qd-f select')`)); await click('#btnQdAll'); await click('#btnQdSave', 2800);
  let ls = (await A('list', { table: 'deliveries', project_id: pj.id })).data.filter(x => x.id !== code && x.id !== old.id && x.id !== huy.id); g = (await G(ls[0].id)).delivery; T('Lưu đợt giao → nháp, có ngày lập, căn cứ PO', ls.length === 1 && g.status === 'NHAP' && g.notice_date === addD(0) && g.basis_refs.length === 1 && g.eta_text === 'Ngày ' + dmy(addD(0)), g);
  await dims(390, 844, true); await go('#/delivery/' + code, 2800); await click('#btnEdit'); T('điện thoại: không tràn ngang, nút bỏ căn cứ ≥ 36px', await E(`document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.bs-c button').offsetHeight>=36`), await E(`[document.documentElement.scrollWidth,innerWidth]`));
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

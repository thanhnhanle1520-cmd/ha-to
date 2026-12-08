// Bản 73: báo giá đã chốt theo MÃ — sau khi chốt có bản sửa mới vẫn hiện "Đã chốt" + HĐ/PO bấm mở; nút lọc trạng thái có số + tổng tiền
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`Object.keys(localStorage).filter(k=>k.indexOf('hatoTbl:')===0).forEach(k=>localStorage.removeItem(k));localStorage.removeItem('qAllVer');1`);

  console.log('— 1. Hàm Code.gs (quoteBucket_, quoteSum_)');
  T('nhóm: won/lost/old/open', await E(`JSON.stringify(['won','lost','old','draft','sent','stale','soon','expired'].map(s=>quoteBucket_({s})))`) === JSON.stringify(['won', 'lost', 'old', 'open', 'open', 'open', 'open', 'open']));
  T('nhóm: không có tình trạng → open', await E(`quoteBucket_(null)`) === 'open');
  T('tổng: rỗng = 0', await E(`quoteSum_([])`) === 0);
  T('tổng: mã đã chốt lấy tổng bản chốt, làm tròn', await E(`quoteSum_([{total:1000.4},{total:999,won:{total:500.4}},{total:0},{total:''}])`) === 1501);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Hòa Bình 73' } })).data;
  const cu2r = await A('save', { table: 'customers', rec: { name: 'Công ty CP Coteccons 73' } }); if (!cu2r.data) console.log(JSON.stringify(cu2r)); const cu2 = cu2r.data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Bình Dương 73', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Chung cư Thủ Đức 73', customer_id: cu2.id, status: 'Đang chào giá' } })).data;
  const it = (name, qty, price) => ({ name, unit: 'Bình', qty, price, cost: '', disc_pct: 0 });
  const mk = async (pid, status, items, vat) => (await A('save', { table: 'quotes', rec: { project_id: pid, vat_pct: vat == null ? 8 : vat, status, date: await E('today()'), valid_days: 30 }, items })).data.quote;
  // A: chốt v1 → PO, sau đó sửa ra bản mới (Nháp)
  const qa = await mk(pj.id, 'Đã gửi', [it('Bình chữa cháy bột ABC 4kg', 10, 100000)]);
  const po = (await A('convertQuote', { quote_id: qa.id, type: 'PO' })).data.doc;
  const ra = (await A('reviseQuote', { id: qa.id })).data;
  const g = (await A('get', { table: 'quotes', id: ra.id })).data;
  const sv = await A('save', { table: 'quotes', rec: Object.assign({}, g.quote, { status: 'Nháp' }), items: [it('Bình chữa cháy bột ABC 4kg', 12, 100000)] });
  T('lưu bản sửa sau khi chốt được', sv.ok, sv);
  // B: chốt ngay bản mới nhất (không có bản sửa sau)
  const qb = await mk(pj.id, 'Đã gửi', [it('Đầu báo khói', 5, 200000)], 10);
  const hd = (await A('convertQuote', { quote_id: qb.id, type: 'HD' })).data.doc;
  // C: đang chào, D: không chốt (khách khác), E: nháp, 0 đồng
  const qc = await mk(pj.id, 'Đã gửi', [it('Lăng phun', 2, 300000)]);
  const qd = await mk(pj2.id, 'Không chốt', [it('Tủ chữa cháy', 1, 1500000)]);
  const qe = await mk(pj2.id, 'Nháp', [it('Hàng tặng', 1, 0)]);

  console.log('— 2. Máy chủ: danh sách báo giá');
  const L = (await A('list', { table: 'quotes' })).data;
  const head = L.find(x => x.id === ra.id), v1 = L.find(x => x.id === qa.id), hb = L.find(x => x.id === qb.id);
  T('A bản mới nhất (Nháp): tình trạng "Đã chốt", đang sửa', head && head.qstate.s === 'won' && head.qstate.label === 'Đã chốt' && head.qstate.editing === true, head && head.qstate);
  T('A: won ghi HĐ/PO đã chuyển (mã + id + loại)', head && head.won.docs.length === 1 && head.won.docs[0].code === po.code && head.won.docs[0].id === po.id && head.won.docs[0].type === 'PO', head && head.won);
  T('A: won.total = tổng bản đã chốt (v1), không phải bản sửa', head && head.won.total === v1.total && head.total !== v1.total && head.won.version === qa.version, [head && head.won, v1 && v1.total]);
  T('A v1 (bản cũ): vẫn là bản cũ, dữ liệu không đổi', v1 && v1.qstate.s === 'old' && !v1.won && v1.converted_to === po.code);
  T('A bản sửa: không ghi converted_to (không đổi dữ liệu)', head && !head.converted_to);
  T('B chốt bản mới nhất: editing = false, HĐ có id', hb && hb.qstate.s === 'won' && hb.won.editing === false && hb.won.docs[0].id === hd.id);
  T('C, D, E: không có won, giữ tình trạng cũ', ['sent', 'lost', 'draft'].join() === [qc, qd, qe].map(q => L.find(x => x.id === q.id)).map(x => !x.won && x.qstate.s).join());
  const Lp = (await A('list', { table: 'quotes', project_id: pj.id })).data;
  T('danh sách theo dự án cũng đánh dấu', (Lp.find(x => x.id === ra.id) || {}).won != null);

  console.log('— 3. Danh sách Báo giá');
  await E(`HatoStore.syncNow()`); await sleep(1200); await E(`MEMO={};location.hash='#/quotes'`); await sleep(2200);
  const rowOf = code => E(`(()=>{const r=[...document.querySelectorAll('#view table.t tbody tr')].find(r=>(r.querySelector('td b')||{}).textContent===${JSON.stringify(code)});return r?r.textContent:''})()`);
  const ta = await rowOf(qa.code);
  T('A hiện 1 dòng chính "Đã chốt · đang sửa R1"', /Đã chốt\s*đang sửa (R1|v2)/.test(ta), ta);
  T('A dòng chính có số PO', ta.indexOf(po.code) >= 0, ta);
  T('B hiện "Đã chốt" không có "đang sửa"', /Đã chốt/.test(await rowOf(qb.code)) && !/đang sửa/.test(await rowOf(qb.code)));
  const chips = await E(`[...document.querySelectorAll('#view .fchips .fchip')].map(b=>b.textContent)`);
  T('có 4 nút lọc trạng thái', chips.length === 4 && /^Tất cả/.test(chips[0]) && /^Đang chào/.test(chips[1]) && /^Đã chốt/.test(chips[2]) && /^Không chốt/.test(chips[3]), chips);
  const sumWon = await E(`M(quoteSum_([${JSON.stringify({ total: 0, won: { total: head.won.total } })},${JSON.stringify({ total: hb.total })}]))`);
  T('nút "Đã chốt": 2 báo giá · tổng tiền bản đã chốt', chips[2] === 'Đã chốt 2 · ' + sumWon + ' đ', [chips[2], sumWon]);
  T('nút "Không chốt": 1 · 1.620.000 đ', chips[3] === 'Không chốt 1 · 1.620.000 đ', chips[3]);
  T('nút đếm theo mã (A có 2 bản vẫn đếm 1)', /^Tất cả 5 · /.test(chips[0]), chips[0]);
  await NOPOP(); await pg.shot(SHOT + '/s73_1_danh_sach.png');
  await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^Đã chốt/.test(b.textContent)).click()`); await sleep(400);
  const won = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>(r.querySelector('td b')||{}).textContent).filter(Boolean)`);
  T('bấm "Đã chốt": chỉ còn A, B', won.length === 2 && won.indexOf(qa.code) >= 0 && won.indexOf(qb.code) >= 0, won);
  T('nút "Đã chốt" aria-pressed=true + dòng "Đang lọc: Trạng thái: Đã chốt"', await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^Đã chốt/.test(b.textContent)).getAttribute('aria-pressed')==='true'`) && /Trạng thái: Đã chốt/.test(await E(`document.querySelector('#view .tfnote').textContent`)));
  await E(`document.querySelector('#qAllVer').click()`); await sleep(400);
  const allv = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>r.textContent)`);
  T('"Hiện tất cả các bản": hiện cả bản v1 đã chốt của A (không bị lọc mất)', allv.length === 3 && allv.some(x => /↳/.test(x) && /Đã chốt/.test(x) && x.indexOf(po.code) >= 0), allv);
  await pg.shot(SHOT + '/s73_2_loc_da_chot.png');
  await E(`document.querySelector('#qAllVer').click()`); await sleep(300);
  await E(`MEMO={};location.reload()`); await sleep(4500); await E(`location.hash='#/quotes'`); await sleep(2000);
  T('tải lại: vẫn nhớ lọc "Đã chốt"', (await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>(r.querySelector('td b')||{}).textContent).filter(Boolean).length`)) === 2);
  await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^Đang chào/.test(b.textContent)).click()`); await sleep(300);
  const op = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>(r.querySelector('td b')||{}).textContent).filter(Boolean)`);
  T('bấm "Đang chào": C, E (không có A dù A có bản Nháp)', op.length === 2 && op.indexOf(qc.code) >= 0 && op.indexOf(qe.code) >= 0, op);
  await E(`[...document.querySelectorAll('#view .fchip')].find(b=>/^Tất cả/.test(b.textContent)).click()`); await sleep(300);
  await E(`(()=>{const r=[...document.querySelectorAll('#view table.t tbody tr')].find(r=>(r.querySelector('td b')||{}).textContent===${JSON.stringify(qa.code)});r.querySelector('a.badge').click()})()`); await sleep(1500);
  T('bấm số PO: mở PO (không mở báo giá)', await E(`location.hash`) === '#/doc/' + po.id, await E('location.hash'));

  console.log('— 4. Dữ liệu cũ: bộ lọc khách đã nhớ (bản 53) vẫn đúng');
const key = await E(`Object.keys(localStorage).find(k=>/^hatoTbl:#[/]quotes#/.test(k))`);
  await E(`localStorage.setItem(${JSON.stringify(key || 'hatoTbl:#/quotes#0')},JSON.stringify({f:{0:${JSON.stringify(cu2.id)}}}))`);
  await E(`MEMO={};TSTATE={};location.reload()`); await sleep(4500); await E(`location.hash='#/quotes'`); await sleep(2000);
  const k2 = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>(r.querySelector('td b')||{}).textContent).filter(Boolean)`);
  T('lọc khách cũ (vị trí 0) vẫn áp dụng: chỉ D, E', k2.length === 2 && k2.indexOf(qd.code) >= 0 && k2.indexOf(qe.code) >= 0, [key, k2]);
  await E(`localStorage.removeItem(${JSON.stringify(key || 'hatoTbl:#/quotes#0')})`);

  console.log('— 5. Tab báo giá trong dự án');
  await E(`MEMO={};TSTATE={};location.hash='#/project/${pj.id}/quotes'`); await sleep(2200);
  const pc = await E(`[...document.querySelectorAll('#view .fchips .fchip')].map(b=>b.textContent)`);
  T('tab dự án có nút lọc: Tất cả 3, Đã chốt 2', /^Tất cả 3 · /.test(pc[0] || '') && /^Đã chốt 2 · /.test(pc[2] || ''), pc);
  T('tab dự án: A "Đã chốt · đang sửa"', /Đã chốt\s*đang sửa/.test(await rowOf(qa.code)));
  await NOPOP(); await pg.shot(SHOT + '/s73_3_tab_du_an.png');

  console.log('— 6. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`MEMO={};TSTATE={};location.hash='#/quotes'`); await sleep(2200);
  T('Báo giá: không tràn ngang', await E(`document.documentElement.scrollWidth<=innerWidth+1`));
  T('điện thoại: nút lọc chỉ hiện số, ẩn tổng tiền', await E(`[...document.querySelectorAll('#view .fchip .fsum')].every(x=>getComputedStyle(x).display==='none')&&document.querySelectorAll('#view .fchip .fsum').length===4`));
  await NOPOP(); await pg.shot(SHOT + '/s73_4_dien_thoai.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

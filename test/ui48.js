// Bản 48: giao diện "Cần xử lý hôm nay" (trang Công việc) + tô màu danh sách Báo giá + nút "Cần theo dõi"
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 400)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const add = n => E(`addD(today(),${n})`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật và Xây dựng Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'GRAND MERCURE HỘI AN', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const it = (name, qty, unit) => ({ name, unit: unit || 'Cái', qty, price: 360000, cost: '', disc_pct: 0 });
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, doc_no: 'HĐ-48', sign_date: await add(-4), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [it('Bình chữa cháy bột ABC 4kg', 20, 'Bình'), it('Đầu báo khói quang Hochiki SLR-24', 12)] })).data.doc;
  await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-2) }, items: [{ doc_id: hd.id, name: 'Bình chữa cháy bột ABC 4kg', unit: 'Bình', qty: 5 }], force: true });
  const mk = async (days, extra) => (await A('save', { table: 'quotes', rec: Object.assign({ project_id: pj.id, vat_pct: 8, status: 'Đã gửi', date: await add(-days), valid_days: 30 }, extra || {}), items: [it('Bình chữa cháy bột ABC 4kg', 10, 'Bình')] })).data.quote;
  const q = { sent: await mk(2), stale: await mk(12), soon: await mk(28), exp: await mk(45), draft: await mk(1, { status: 'Nháp' }), lost: await mk(60, { status: 'Không chốt' }) };
  const qw = await mk(5); await A('convertQuote', { quote_id: qw.id, type: 'PO' });
  await E(`HatoStore.syncNow()`); await sleep(1200); await E(`MEMO={};location.reload()`); await sleep(5000);

  console.log('— 1. Trang Công việc: khu "Cần xử lý hôm nay"');
  await E(`location.hash='#/tasks'`); await sleep(2200);
  T('có khu "Cần xử lý hôm nay" nằm trên bảng công việc', await E(`(()=>{const a=document.querySelector('#view .todaybox'),b=document.querySelector('#view .taskbox');return !!a&&!!b&&!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)})()`));
  const rows = await E(`[...document.querySelectorAll('.todaybox tr.today-it')].map(r=>r.dataset.kind+'|'+r.textContent)`);
  T('có dòng giao trễ (nhãn "Giao trễ", "Trễ 2 ngày")', rows.some(x => /^delivery\|Giao trễ.*Trễ 2 ngày/.test(x)), rows);
  T('có dòng HĐ chưa đặt mua', rows.some(x => /^buy\|Chưa đặt mua.*dòng chưa đặt mua/.test(x)), rows);
  T('không có dòng báo giá', !rows.some(x => /Báo giá/.test(x)), rows);
  T('tiêu đề đếm số việc', /Cần xử lý hôm nay\s*\d+ việc/.test(await E(`document.querySelector('#todayH').textContent`)));
  T('mỗi dòng có link mở chứng từ', await E(`[...document.querySelectorAll('.todaybox tr.today-it')].every(r=>r.querySelector('a[href^="#/"]'))`));
  await NOPOP(); await pg.shot(SHOT + '/s48_1_can_xu_ly.png');
  await E(`[...document.querySelectorAll('.todaybox tr.today-it[data-kind="delivery"] button')].find(b=>b.textContent==='Bỏ qua').click()`); await sleep(1500);
  T('Bỏ qua: dòng giao trễ biến mất', !(await E(`!!document.querySelector('.todaybox tr.today-it[data-kind="delivery"]')`)));
  await E(`[...document.querySelectorAll('.todaybox tr.today-it[data-kind="buy"] button')].find(b=>b.textContent==='Tạo việc').click()`); await sleep(700);
  T('Tạo việc: mở form việc điền sẵn nội dung + loại Mua hàng', await E(`(()=>{const m=document.querySelector('#modals .md');if(!m)return false;const t=[...m.querySelectorAll('input')].find(i=>/chưa đặt mua/.test(i.value));const s=[...m.querySelectorAll('select')].some(x=>x.value==='Mua hàng');return !!t&&s})()`));
  await NOPOP();
  await E(`location.hash='#/project/${pj.id}'`); await sleep(1800);
  T('trang dự án không có khu "Cần xử lý hôm nay"', !(await E(`!!document.querySelector('#view .todaybox')`)));

  console.log('— 2. Danh sách Báo giá tô màu');
  await E(`MEMO={};location.hash='#/quotes'`); await sleep(2000);
  const st = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>r.className+'|'+(r.querySelector('.badge')||{}).textContent+'|'+(r.querySelector('td b')||{}).textContent)`);
  const by = code => st.find(x => x.endsWith('|' + code)) || '';
  T('gửi 2 ngày: "Đã gửi", không tô', /\|Đã gửi\|/.test(by(q.sent.code)) && !/q-(warn|bad)/.test(by(q.sent.code)), by(q.sent.code));
  T('gửi 12 ngày: nhãn vàng, "Gửi 12 ngày"', /q-warn.*\|Gửi 12 ngày\|/.test(by(q.stale.code)), by(q.stale.code));
  T('còn 2 ngày hết hạn: nhãn vàng, "Còn 2 ngày"', /q-warn.*\|Còn 2 ngày\|/.test(by(q.soon.code)), by(q.soon.code));
  T('hết hạn: nhãn đỏ, "Hết hạn 15 ngày"', /q-bad.*\|Hết hạn 15 ngày\|/.test(by(q.exp.code)), by(q.exp.code));
  T('Nháp, Không chốt, Đã chốt: không tô', [q.draft, q.lost, qw].every(x => !/q-(warn|bad)/.test(by(x.code))) && /\|Đã chốt\|/.test(by(qw.code)) && /\|Không chốt\|/.test(by(q.lost.code)), [by(q.draft.code), by(q.lost.code), by(qw.code)]);
  T('bản 216: chỉ tô nhãn vàng/đỏ, dòng nền trắng', await E(`(()=>{const w=document.querySelector('tr.q-warn .badge'),b=document.querySelector('tr.q-bad .badge'),cs=getComputedStyle(document.documentElement);const toRgb=v=>{const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);const r=getComputedStyle(d).color;d.remove();return r};return [w,b].every(x=>/, 0\\)$/.test(getComputedStyle(x.closest('td')).backgroundColor))&&getComputedStyle(w).backgroundColor===toRgb(cs.getPropertyValue('--warn-bg').trim())&&getComputedStyle(b).backgroundColor===toRgb(cs.getPropertyValue('--bad-bg').trim())})()`));
  T('nút "Cần theo dõi (3)"', /Cần theo dõi \(3\)/.test(await E(`(document.querySelector('#qWatch')||{}).textContent||''`)));
  await NOPOP(); await pg.shot(SHOT + '/s48_2_bao_gia_mau.png');
  await E(`document.querySelector('#qWatch').click()`); await sleep(400);
  const n2 = await E(`[...document.querySelectorAll('#view table.t tbody tr')].filter(r=>r.querySelector('td b')).map(r=>r.className)`);
  T('bấm "Cần theo dõi": chỉ còn 3 dòng vàng/đỏ', n2.length === 3 && n2.every(x => /q-(warn|bad)/.test(x)), n2);
  T('nút có aria-pressed=true', await E(`document.querySelector('#qWatch').getAttribute('aria-pressed')==='true'`));
  await pg.shot(SHOT + '/s48_3_can_theo_doi.png');
  await E(`document.querySelector('#qWatch').click()`); await sleep(300);
  T('bấm lại: hiện đủ', (await E(`document.querySelectorAll('#view table.t tbody tr').length`)) >= 7);

  console.log('— 3. Tab báo giá trong dự án cũng tô màu');
  await E(`MEMO={};location.hash='#/project/${pj.id}/quotes'`); await sleep(2000);
  T('tab báo giá dự án có dòng vàng và đỏ', await E(`!!document.querySelector('#view tr.q-warn')&&!!document.querySelector('#view tr.q-bad')`));

  console.log('— 4. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`location.hash='#/tasks'`); await sleep(2000);
  T('Công việc: không tràn ngang', await E(`document.documentElement.scrollWidth<=window.innerWidth+2`), await E(`[document.documentElement.scrollWidth,window.innerWidth]`));
  await NOPOP(); await pg.shot(SHOT + '/s48_4_dien_thoai_cong_viec.png');
  await E(`location.hash='#/quotes'`); await sleep(1800);
  T('Báo giá: không tràn ngang', await E(`document.documentElement.scrollWidth<=window.innerWidth+2`), await E(`[document.documentElement.scrollWidth,window.innerWidth]`));
  await NOPOP(); await pg.shot(SHOT + '/s48_5_dien_thoai_bao_gia.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

// Bản 50: giao diện Dashboard mới (chọn kỳ, ô số so kỳ trước, biểu đồ 12 tháng, tiến độ giao, thanh ngang lãi, mở danh sách theo kỳ)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', fs = require('fs');
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const FULL = async (f, sel) => { if (sel) { await E(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView();1`); await sleep(300); } await pg.shot(f); };
  await E(`try{localStorage.removeItem('hatoDashPeriod')}catch(e){};1`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const td = await E('today()'), thisM = td.slice(0, 7), pm = await E(`(()=>{const d=new Date(${JSON.stringify(td)}+'T00:00:00');d.setDate(1);d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})()`);
  const add = n => E(`addD(today(),${n})`);
  const L = (name, unit, qty, price, cost) => ({ name, unit, qty, price, cost, cost_list: cost, disc_pct: 0 });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật và Xây dựng Searefico' } })).data;
  const PJ = async name => (await A('save', { table: 'projects', rec: { name, customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const DOC = async (pid, sd, items) => { const d = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pid, sign_date: sd, terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items })).data.doc; return { d, its: (await A('get', { table: 'docs', id: d.id })).data.items }; };
  const DEL = (pid, date, D, i, q, st) => A('save', { table: 'deliveries', rec: { project_id: pid, date, status: st || 'DA_GIAO' }, items: [{ doc_id: D.d.id, doc_item_id: D.its[i].id, name: D.its[i].name, unit: D.its[i].unit, qty: q }], force: true });
  const p1 = await PJ('GRAND MERCURE HỘI AN'), h1 = await DOC(p1.id, thisM + '-01', [L('Bình chữa cháy bột ABC 4kg', 'Bình', 100, 360000, 250000), L('Tủ chữa cháy âm tường 600×900', 'Cái', 10, 1850000, 1300000)]);
  await DEL(p1.id, pm + '-15', h1, 0, 40); await DEL(p1.id, td, h1, 0, 50); await DEL(p1.id, td, h1, 1, 4);
  const p2 = await PJ('Nhà xưởng Bình Dương mở rộng giai đoạn 2'), h2 = await DOC(p2.id, pm + '-10', [L('Đầu báo khói quang Hochiki SLR-24', 'Cái', 60, 520000, 610000)]);
  await DEL(p2.id, td, h2, 0, 20); const nd = await add(4); await DEL(p2.id, nd, h2, 0, 10, 'NHAP');
  await A('save', { table: 'costs', rec: { project_id: p2.id, date: td, type: 'Vận chuyển', amount: 800000, payer: 'HATO' } });
  for (let i = 1; i <= 11; i++) { const p = await PJ('Công trình mẫu số ' + i), hh = await DOC(p.id, pm + '-05', [L('Van góc D50', 'Cái', 10, 100000 + i * 5000, 70000)]); await DEL(p.id, pm + '-20', hh, 0, 5); }
  const Q = async (date, st) => (await A('save', { table: 'quotes', rec: { project_id: p1.id, vat_pct: 8, status: st, date, valid_days: 30 }, items: [L('Bình ABC 4kg', 'Bình', 10, 360000, 250000)] })).data.quote;
  await Q(td, 'Đã gửi'); await Q(td, 'Nháp'); await Q(pm + '-03', 'Đã gửi');
  await E(`HatoStore.syncNow()`); await sleep(1200); await E(`MEMO={};location.reload()`); await sleep(5000);

  console.log('— 1. Mặc định "Tháng này", ô số so tháng trước');
  await E(`location.hash='#/dashboard'`); await sleep(2500);
  T('nút "Tháng này" đang chọn (aria-pressed)', await E(`(document.querySelector('.dseg button[aria-pressed="true"]')||{}).textContent`) === 'Tháng này');
  const tiles = await E(`[...document.querySelectorAll('.dkpis .kpi')].map(x=>x.textContent)`);
  T('6 ô số: Giá trị ký, Doanh thu, Lợi nhuận gộp, Báo giá, Tỷ lệ chốt, Dự án đang thực hiện', tiles.length === 6 && /^Giá trị ký/.test(tiles[0]) && /^Doanh thu/.test(tiles[1]) && /^Lợi nhuận gộp/.test(tiles[2]) && /^Báo giá/.test(tiles[3]) && /^Tỷ lệ chốt/.test(tiles[4]) && /^Dự án đang thực hiện/.test(tiles[5]), tiles);
  T('doanh thu tháng này = 50 × 360.000 + 4 × 1.850.000 + 20 × 520.000', tiles[1].includes((50 * 360000 + 4 * 1850000 + 20 * 520000).toLocaleString('vi-VN')), tiles[1]);
  T('dòng so sánh có mũi tên và chữ "so với tháng trước"', /[▲▼] \d+% \([+−].*\) so với tháng trước/.test(tiles[1]), tiles[1]);
  T('ô Báo giá: 2 (tháng trước 1) → ▲ 100%', /▲ 100% \(\+1\) so với tháng trước/.test(tiles[3]), tiles[3]);
  T('ô số không còn vạch đỏ cạnh trái', await E(`getComputedStyle(document.querySelector('.dkpis .kpi')).borderLeftWidth`) === '1px');
  T('dòng "Kỳ đang xem … so với …"', /Kỳ đang xem: 01\/.* – .* · so với 01\//.test(await E(`document.querySelector('.dper').textContent`)));

  console.log('— 2. Biểu đồ 12 tháng');
  T('12 vùng tháng, chú thích 3 mục', await E(`document.querySelectorAll('.dchart rect.hit').length`) === 12 && await E(`document.querySelectorAll('.dchart').length&&document.querySelector('.dchart').closest('.card').querySelectorAll('.dleg span').length`) === 3);
  T('có cột cho tháng này và tháng trước', await E(`document.querySelectorAll('.dchart path.s2').length`) >= 2);
  await E(`document.querySelectorAll('.dchart rect.hit')[11].dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(200);
  T('chạm tháng: hiện số chính xác', new RegExp('^Tháng ' + thisM.slice(5) + '/' + thisM.slice(0, 4) + ': giá trị ký').test(await E(`document.querySelector('.dinfo').textContent`)), await E(`document.querySelector('.dinfo').textContent`));
  T('"Xem dạng bảng": 12 dòng tháng', await E(`document.querySelectorAll('.dtab tbody tr').length`) === 12);

  console.log('— 3. Tiến độ giao, lãi theo dự án, bảng chi tiết');
  const pr = await E(`[...document.querySelectorAll('.dtwo .card:first-child a.drow')].map(a=>a.getAttribute('href')+'|'+a.textContent)`);
  T('tiến độ: mỗi dòng mở dự án, có "Giao tiếp: ngày" khi có phiếu hẹn', pr.length === 8 && pr.every(x => x.startsWith('#/project/')) && pr.some(x => x.includes('Giao tiếp: ' + nd.slice(8) + '/' + nd.slice(5, 7) + '/' + nd.slice(0, 4))), pr);
  await NOPOP(); await FULL(SHOT + '/s50_1_dashboard.png');
  const pm1 = await E(`[...document.querySelectorAll('a.drow.dpr')].map(a=>a.textContent)`);
  T('"Tháng này": lãi theo dự án chỉ gồm 2 dự án có giao hàng / chi phí trong tháng', pm1.length === 2 && /Trong kỳ đang xem/.test(await E(`document.querySelector('.dtwo').textContent`)), pm1);
  await E(`document.querySelector('.dseg button[data-p="year"]').click()`); await sleep(2000);
  const pf = await E(`[...document.querySelectorAll('a.drow.dpr')].map(a=>a.textContent)`);
  T('lãi theo dự án: 10 dòng, tên đầy đủ', pf.length === 10 && pf.some(x => /Nhà xưởng Bình Dương mở rộng giai đoạn 2/.test(x)), pf);
  T('dự án lỗ ghi chữ "Lỗ"', pf.some(x => /Bình Dương.*Lỗ /.test(x)), pf);
  T('dự án lỗ luôn hiện (cuối danh sách); ghi chú "… và 1 dự án lỗ. Xem đủ 13"', /Lỗ /.test(pf[9]) && /và 1 dự án lỗ\. Xem đủ 13 dự án/.test(await E(`document.querySelector('.dtwo').textContent`)));
  await NOPOP(); await FULL(SHOT + '/s50_3_tien_do_lai.png', '.dtwo');
  T('bảng tài chính thu gọn, đủ cột cũ', await E(`(()=>{const d=document.querySelector('details.dtbl');return !!d&&!d.open&&/Giá vốn/.test(d.textContent)&&/Chi phí phát sinh/.test(d.textContent)&&/Lợi nhuận gộp/.test(d.textContent)})()`));
  await E(`document.querySelector('.dseg button[data-p="month"]').click()`); await sleep(2000);

  console.log('— 4. Bấm số mở danh sách theo kỳ');
  const qh = await E(`[...document.querySelectorAll('.dkpis a.kpi')].map(a=>a.getAttribute('href'))`);
  T('ô Giá trị ký, Báo giá, Dự án là link', qh.length === 3 && /^#\/docs\?from=/.test(qh[0]) && /^#\/quotes\?from=/.test(qh[1]) && qh[2] === '#/projects', qh);
  await E(`document.querySelectorAll('.dkpis a.kpi')[1].click()`); await sleep(2000);
  T('Báo giá: dòng "Đang lọc theo kỳ", chỉ 2 BG tháng này', /Đang lọc theo kỳ .*: 2 dòng/.test(await E(`(document.querySelector('.pfnote')||{}).textContent||''`)), await E(`(document.querySelector('.pfnote')||{}).textContent||''`));
  await E(`document.querySelector('.pfnote a').click()`); await sleep(1800);
  T('Bỏ lọc kỳ: hiện đủ', !(await E(`!!document.querySelector('.pfnote')`)));

  console.log('— 5. Đổi kỳ, nhớ lựa chọn, tùy chọn');
  await E(`location.hash='#/dashboard'`); await sleep(2200);
  await E(`document.querySelector('.dseg button[data-p="quarter"]').click()`); await sleep(1800);
  T('chọn "Quý này": so với quý trước', /quý trước/i.test(await E(`document.querySelector('.dkpis').textContent`)));
  await E(`location.reload()`); await sleep(5000); await E(`location.hash='#/dashboard'`); await sleep(2500);
  T('tải lại trang: vẫn "Quý này"', await E(`(document.querySelector('.dseg button[aria-pressed="true"]')||{}).textContent`) === 'Quý này');
  await E(`document.querySelector('.dseg button[data-p="all"]').click()`); await sleep(1800);
  T('"Tất cả": không có dòng so sánh', await E(`document.querySelectorAll('.dkpis .dd').length`) === 0 && /tất cả thời gian/.test(await E(`document.querySelector('.dper').textContent`)));
  await E(`document.querySelector('.dseg button[data-p="custom"]').click()`); await sleep(500);
  T('"Tùy chọn": hiện ô từ ngày, đến ngày, nút Xem', await E(`!!document.querySelector('#dGo')`) && /Chọn từ ngày, đến ngày/.test(await E(`document.querySelector('#view').textContent`)));
  await E(`(()=>{const ins=[...document.querySelectorAll('.dlab input')].filter(i=>!i.classList.contains('form-control')||true);const set=(el,v)=>{if(el._flatpickr)el._flatpickr.setDate(v,true);else el.value=v};const a=document.querySelectorAll('.dlab');set(a[0].querySelector('input'),'${pm}-01');set(a[1].querySelector('input'),'${pm}-10');return 1})()`); await sleep(200);
  await E(`document.querySelector('#dGo').click()`); await sleep(1800);
  T('Xem khoảng tùy chọn: so với 10 ngày liền trước', new RegExp('Kỳ đang xem: 01/' + pm.slice(5) + '/' + pm.slice(0, 4) + ' – 10/' + pm.slice(5) + '/' + pm.slice(0, 4) + ' · so với 22/').test(await E(`document.querySelector('.dper').textContent`)), await E(`document.querySelector('.dper').textContent`));
  T('kỳ trước không có số: "Kỳ trước chưa có"', /Kỳ trước chưa có/.test(await E(`document.querySelector('.dkpis').textContent`)), await E(`document.querySelector('.dkpis').textContent`));
  await E(`document.querySelector('.dseg button[data-p="month"]').click()`); await sleep(1800);

  console.log('— 6. Điện thoại');
  for (const w of [320, 390]) {
    await pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 2, mobile: true });
    await E(`location.hash='#/tasks'`); await sleep(800); await E(`location.hash='#/dashboard'`); await sleep(2200);
    T('màn ' + w + 'px: không tràn ngang', await E(`document.documentElement.scrollWidth<=window.innerWidth+2`), await E(`[document.documentElement.scrollWidth,window.innerWidth]`));
  }
  await NOPOP(); await FULL(SHOT + '/s50_2_dien_thoai.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

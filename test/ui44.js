// Bản 44: màn hình nhập báo giá, văn bản Zalo, máy chủ cùng một công thức tiền (Code.gs)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = process.env.SHOT_DIR || '/tmp';
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const V = s => Number(String(s).replace(/[^\d−-]/g, '').replace('−', '-'));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40 && !(await E(`!!(window.S&&S.user)`)); i++) await sleep(250);
  const r0 = await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật Searefico' } }); if (!r0.ok) console.log('save lỗi', JSON.stringify(r0)); const cu = r0.data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'NHÀ XƯỞNG KCN ĐỒNG AN 2', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const li = (name, qty, price, cost, vat_line, disc_pct) => ({ name, unit: 'Bộ', qty, price, cost, vat_line: vat_line == null ? '' : vat_line, disc_pct: disc_pct || 0 });
  const items = [li('Bình chữa cháy bột ABC 4kg', 3, 123457, 100000, '', 7.5), li('Tủ chữa cháy trong nhà 1200x700x220', 12, 2345678, 1800000, 8), li('Ống thép mạ kẽm DN150', 2.5, 33333, 25000, 10), li('Van góc DN50', 7, 19999, 15000, 5, 2)];
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, disc_mode: 'pct', disc_value: 3.7, contact_name: 'Ms. Hương', contact_phone: '0903 000 000', valid_text: '30 ngày', deliver_place: 'KCN Đồng An 2', pay_method: 'Chuyển khoản' }, items })).data;
  const S = q.totals;
  await E(`reloadLookups()`); await sleep(400);
  await E(`MEMO={};location.hash='#/quote/${q.quote.id}'`); await sleep(2000);
  const foot = await E(`[...document.querySelectorAll('table.le tfoot tr')].map(r=>[r.cells[0].textContent.trim(),r.cells[1]?r.cells[1].textContent.trim():''])`);
  const get = re => { const r = foot.find(x => re.test(x[0])); return r ? V(r[1]) : null; };
  console.log('— 1. Màn hình nhập = máy chủ');
  T('Cộng tiền hàng ' + S.gross, get(/^Cộng tiền hàng/) === S.gross, foot);
  T('Giảm giá ' + S.disc, Math.abs(get(/^Giảm giá/)) === S.disc, foot);
  T('Tổng thanh toán ' + S.total, get(/^Tổng thanh toán/) === S.total, foot);
  const vats = foot.filter(x => /^Thuế GTGT/.test(x[0])).map(x => V(x[1]));
  T('thuế từng mức (5%, 8%, 10%) = máy chủ', JSON.stringify(vats) === JSON.stringify(S.groups.map(g => g.vat)), [vats, S.groups]);
  await E(`(()=>{const t=[...document.querySelectorAll('h3')].find(x=>/Dòng hàng/.test(x.textContent));t&&t.scrollIntoView();return 1})()`); await sleep(300);
  await pg.shot(SHOT + '/s44_1_man_hinh_nhap.png');

  console.log('— 2. Văn bản Zalo');
  await E(`document.querySelector('#btnQSend').click()`); await sleep(1200);
  const txt = await E(`(document.querySelector('#modals textarea')||{}).value||''`);
  const lineAmts = (txt.match(/= [\d.]+$/gm) || []).map(V);
  const sumL = lineAmts.reduce((a, b) => a + b, 0), cong = V((txt.match(/^Cộng tiền hàng: (.+)$/m) || [])[1] || ''), tong = V((txt.match(/^TỔNG CỘNG: (.+)$/m) || [])[1] || '');
  T('có 4 dòng hàng', lineAmts.length === 4, txt);
  T('dòng CK 7,5%: 3 × 114.198 = 342.593 (khớp bản in, trước đây ghi 342.594)', /3 Bộ × 114\.198 = 342\.593$/m.test(txt), txt.split('\n').slice(0, 8));
  T('cộng các dòng = "Cộng tiền hàng" ' + S.gross, sumL === cong && cong === S.gross, [sumL, cong, S.gross]);
  T('TỔNG CỘNG = máy chủ ' + S.total, tong === S.total, [tong, S.total]);
  await pg.shot(SHOT + '/s44_2_zalo.png');
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove())`);

  console.log('— 3. Hệ số → đơn giá trên màn hình');
  await E(`MEMO={};location.hash='#/quote/${q.quote.id}'`); await sleep(1800);
  const r = await E(`(async()=>{const TR=()=>[...document.querySelectorAll('table.le tbody tr')][1];const H=()=>[...document.querySelectorAll('table.le thead th')].map(x=>x.textContent.trim());const inp=(nm)=>{const tr=TR(),i=H().indexOf(nm);return tr.children[i].querySelector('input')};const coef=inp('Hệ số');coef.value='1.37';coef.dispatchEvent(new Event('input',{bubbles:true}));coef.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,300));return inp('Đơn giá').value})()`);
  T('giá mua 1.800.000 × hệ số 1,37 → đơn giá 2.466.000 (tròn trăm, như cũ)', V(r) === 2466000, r);
  console.log('Lỗi console:', JSON.stringify(pg.logs.filter(x => !/favicon/.test(x))));
  console.log(ok + ' đạt, ' + bad + ' lỗi');
  pg.close(); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

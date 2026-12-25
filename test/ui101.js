// Bản 101: gọn giao diện — HĐ/PO thanh trên chỉ Lưu, In / Xuất, ⋯; dự án: Báo cáo ▾, ⋯ (Copy, Lưu trữ có hỏi lại), 14 tab → 7 nhóm + tab con, bỏ khối quy trình trùng, tên chuẩn.
// Không đổi cấu trúc dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 3000); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const btn = (txt) => `[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()===${JSON.stringify(txt)})`;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Gọn 101' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư thử 101', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-5), doc_no: 'HĐ 101' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 5, price: 1000000, vat_line: 10 }] })).data.doc;

  console.log('— 1. HĐ: thanh trên gọn');
  await go('#/doc/' + hd.id);
  const top = await E(`[...document.querySelectorAll('#acts > button, #acts > *')].map(b=>b.textContent.replace('▾','').trim()).filter(Boolean)`);
  T('thanh trên: Lưu, In / Xuất, ⋯ (không còn Tạo đơn mua / Tạo phiếu giao / Tạo PO / Nhân bản / Xóa)', ['Lưu', 'In / Xuất', '⋯'].every(x => top.includes(x)) && !top.some(x => /Tạo đơn mua|Tạo phiếu giao|Tạo PO|Nhân bản|^Xóa$/.test(x)), top);
  await E(`document.getElementById('btnDocMore').click()`); await sleep(200);
  const mi = await E(`[...document.querySelectorAll('.pop button')].map(b=>b.textContent)`);
  T('nút ⋯: Tạo đơn mua, Tạo phiếu giao, Tạo PO từ HĐ, Nhân bản, Xóa hợp đồng (đỏ, cuối)', mi.join('|') === 'Tạo đơn mua|Tạo phiếu giao (trang đầy đủ)|Tạo PO từ HĐ|Nhân bản|Xóa hợp đồng' && await E(`document.getElementById('miDocDel').classList.contains('dng')`), mi);
  await NOTOAST(); await pg.shot(SHOT + '/s101_1_hd_menu.png');
  await E(`document.getElementById('btnDocMore').click()`); await sleep(200);

  console.log('— 2. Dự án: Báo cáo ▾, ⋯, 7 nhóm tab');
  await go('#/project/' + pj.id, 3200);
  const g = await E(`[...document.querySelectorAll('#pjTabs a')].map(a=>a.textContent)`);
  T('7 nhóm tab: Tổng quan · Chứng từ · Mua hàng · Giao hàng & hồ sơ · Tài chính · Công việc & dòng thời gian · Hồ sơ tệp', g.join('|') === 'Tổng quan|Chứng từ|Mua hàng|Giao hàng & hồ sơ|Tài chính|Công việc & dòng thời gian|Hồ sơ tệp', g);
  T('bỏ khối "Quy trình dự án" trùng; còn thanh quy trình trên đầu', !(await E(`/Quy trình dự án/.test(document.getElementById('view').textContent)`)) && await E(`!!document.getElementById('salesBar')`));
  T('tên chuẩn ở đầu trang: "Lãi gộp", chú thích có Chi phí khác và cách tính', await E(`(()=>{const t=document.getElementById('pjHead').textContent,tip=[...document.querySelectorAll('#pjHead [title]')].map(x=>x.title).join(' ');return /Lãi gộp/.test(t)&&/Chi phí khác|chưa có giá vốn/.test(tip)&&!/Lợi nhuận gộp|Chi phí phát sinh/.test(t+tip)&&/Doanh thu ghi nhận/.test(tip)})()`), await E(`[...document.querySelectorAll('#pjHead [title]')].map(x=>x.title)`));
  await E(`document.getElementById('btnReport').click()`); await sleep(200);
  T('"Báo cáo ▾": Báo cáo dự án, Gói đối chiếu, Tóm tắt 1 trang', (await E(`[...document.querySelectorAll('.pop button')].map(b=>b.textContent)`)).join('|') === 'Báo cáo dự án (A4, Excel, Zalo)|Gói đối chiếu|Tóm tắt 1 trang');
  await NOTOAST(); await pg.shot(SHOT + '/s101_2_du_an.png');
  await E(`document.getElementById('btnReport').click()`); await sleep(200);
  T('không còn nút Lưu trữ ở thanh trên', !(await E(`[...document.querySelectorAll('#acts > button')].some(b=>/Lưu trữ/.test(b.textContent))`)));
  await E(`document.getElementById('btnPjMore').click()`); await sleep(200);
  await E(`document.getElementById('btnArchive').click()`); await sleep(400);
  T('⋯ → Lưu trữ: hỏi lại trước khi lưu trữ', /Lưu trữ dự án .*\?/.test(await E(`document.querySelector('#modals .ov').textContent`)));
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);

  console.log('— 3. Tab con, đường dẫn cũ');
  await go('#/project/' + pj.id + '/certs', 2800);
  T('link cũ …/certs → nhóm "Giao hàng & hồ sơ", tab con Xuất xưởng đang chọn', await E(`document.querySelector('#pjTabs a.on').textContent`) === 'Giao hàng & hồ sơ' && await E(`document.querySelector('#pjSub a.on').textContent`) === 'Xuất xưởng' && (await E(`[...document.querySelectorAll('#pjSub a')].map(a=>a.textContent)`)).join('|') === 'Giao hàng|Xuất xưởng|Bảo hành');
  await go('#/project/' + pj.id + '/costs', 2800);
  T('Tài chính: Lãi gộp · Chi phí khác · Tạm ứng · Thanh toán', (await E(`[...document.querySelectorAll('#pjSub a')].map(a=>a.textContent)`)).join('|') === 'Lãi gộp|Chi phí khác|Tạm ứng|Thanh toán');
  await NOTOAST(); await pg.shot(SHOT + '/s101_3_tab_con.png');
  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

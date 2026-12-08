// Bản 52: ô Công trình trong báo giá + đổi dự án / theo khách / khách khi báo giá chưa chuyển HĐ — kiểm ở máy chủ
// Phần 1 ghi lại hành vi bản 51 cần giữ (chạy được trên bản 51). OLD=1: chỉ chạy phần 1 và in hành vi cũ sẽ đổi.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const OLD = process.env.OLD === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const L = [{ name: 'Bình chữa cháy bột ABC 8kg', unit: 'Bình', qty: 2, price: 300000, cost: 200000, disc_pct: 0 }];
  const cA = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY TNHH CƠ ĐIỆN KIM PHÚC' } })).data;
  const cB = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây lắp Hòa Bình Mới' } })).data;
  const p1 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy dệt Phước Long', customer_id: cA.id, status: 'Đang chào giá' } })).data;
  const p2 = (await A('save', { table: 'projects', rec: { name: 'Trường tiểu học An Phú', customer_id: cB.id, status: 'Đang chào giá' } })).data;
  const leA = (await A('ensureRetail', { customer_id: cA.id })).data;
  const sv = (rec, items) => A('save', { table: 'quotes', rec, items: items || L });
  const get = id => A('get', { table: 'quotes', id }).then(r => r.data.quote);
  const html = id => A('export', { kind: 'quote', id, format: 'html' }).then(r => r.ok ? r.data.html : 'LỖI ' + r.error);
  const site = h => { const m = /Công trình:<\/td><td[^>]*>([^<]*)</.exec(h); return m ? m[1] : null; };

  console.log('— 1. Hành vi bản 51 giữ nguyên');
  const q1 = (await sv({ project_id: p1.id, customer_id: cA.id, status: 'Nháp' })).data.quote;
  T('BG theo dự án: in Công trình = tên dự án', site(await html(q1.id)) === 'Nhà máy dệt Phước Long', site(await html(q1.id)));
  const q1b = (await sv({ project_id: p1.id, customer_id: cB.id, status: 'Nháp' })).data.quote;
  T('BG gửi khách khác cùng dự án: lưu khách riêng, in tên dự án', (await get(q1b.id)).customer_id === cB.id && site(await html(q1b.id)) === 'Nhà máy dệt Phước Long');
  const qLe = (await sv({ project_id: leA.id, customer_id: cA.id, status: 'Nháp' })).data.quote;
  T('BG theo khách: thuộc hồ sơ theo khách, khách chính để trống', (await get(qLe.id)).project_id === leA.id && (await get(qLe.id)).customer_id === '');
  const rv = (await A('reviseQuote', { id: q1.id })).data;
  T('Phiên bản mới cùng mã, cùng dự án', (await get(rv.id)).code === q1.code && (await get(rv.id)).project_id === p1.id);
  const old1 = site(await html(qLe.id));
  // sửa BG cũ, gửi project_id khác
  await sv(Object.assign({}, await get(q1.id), { project_id: p2.id }));
  const moved = (await get(q1.id)).project_id;
  if (OLD) {
    console.log('  (bản 51) BG theo khách in Công trình = ' + JSON.stringify(old1));
    console.log('  (bản 51) sửa BG gửi dự án khác → dự án sau khi lưu: ' + (moved === p1.id ? 'giữ dự án cũ' : 'đổi'));
    console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
  }

  console.log('— 2. Ô Công trình');
  T('BG theo khách không ghi công trình: không in "Theo khách – …"', old1 === null || !/Theo khách/.test(old1), old1);
  await sv(Object.assign({}, await get(qLe.id), { site: '  Kho xưởng Bình Dương  ' }));
  T('lưu công trình (bỏ khoảng trắng)', (await get(qLe.id)).site === 'Kho xưởng Bình Dương', (await get(qLe.id)).site);
  T('in Công trình = chữ đã gõ', site(await html(qLe.id)) === 'Kho xưởng Bình Dương', site(await html(qLe.id)));
  const q3 = (await sv({ project_id: p2.id, customer_id: cB.id, site: 'Khối nhà B – Trường An Phú', status: 'Nháp' })).data.quote;
  T('BG theo dự án có ghi công trình: in chữ đã gõ thay tên dự án', site(await html(q3.id)) === 'Khối nhà B – Trường An Phú');
  await sv(Object.assign({}, await get(q3.id), { site: '' }));
  T('xóa trống công trình: in lại tên dự án', site(await html(q3.id)) === 'Trường tiểu học An Phú');
  const rv3 = (await A('reviseQuote', { id: qLe.id })).data;
  T('phiên bản mới giữ công trình', (await get(rv3.id)).site === 'Kho xưởng Bình Dương');
  const cp = (await A('copyQuote', { id: qLe.id })).data;
  T('copy báo giá giữ công trình', (await get(cp.id)).site === 'Kho xưởng Bình Dương');
  const hints = (await A('quoteSites', { customer_id: cA.id })).data || [];
  T('gợi ý công trình của khách: tên đã dùng + tên dự án, không lặp, không có "Theo khách"', hints.includes('Kho xưởng Bình Dương') && hints.includes('Nhà máy dệt Phước Long') && hints.filter(x => x === 'Kho xưởng Bình Dương').length === 1 && !hints.some(x => /Theo khách/.test(x)), hints);
  T('gợi ý khách không có gì: mảng rỗng', JSON.stringify((await A('quoteSites', { customer_id: 'KHONG_CO' })).data) === '[]');

  console.log('— 3. Đổi dự án / theo khách / khách');
  T('BG chưa chuyển: đổi sang dự án khác được', moved === p2.id, moved);
  T('mọi phiên bản cùng mã cùng đổi', (await get(rv.id)).project_id === p2.id);
  T('khách giữ đúng (khách chính dự án mới → để trống)', (await get(q1.id)).customer_id === '' && (await get(rv.id)).customer_id === '', [(await get(q1.id)).customer_id, (await get(rv.id)).customer_id]);
  let r = await sv(Object.assign({}, await get(q1.id), { project_id: '', retail: true, customer_id: cB.id }));
  const leB = (await A('ensureRetail', { customer_id: cB.id })).data;
  T('đổi sang "theo khách": vào hồ sơ theo khách của khách đó', r.ok && (await get(q1.id)).project_id === leB.id && (await get(rv.id)).project_id === leB.id, r.error);
  r = await sv(Object.assign({}, await get(qLe.id), { project_id: '', retail: true, customer_id: cB.id }));
  T('BG theo khách đổi khách: chuyển sang hồ sơ của khách mới', r.ok && (await get(qLe.id)).project_id === leB.id && (await get(rv3.id)).project_id === leB.id, r.error);
  const pr = await E(`(S.projects||[]).length`);
  const nLe = (await A('list', { table: 'projects' })).data.filter(x => x.kind === 'LE' && x.customer_id === cB.id).length;
  T('không tạo trùng hồ sơ theo khách', nLe === 1, nLe);
  r = await sv(Object.assign({}, await get(qLe.id), { project_id: p1.id, retail: false }));
  T('từ theo khách về dự án', r.ok && (await get(qLe.id)).project_id === p1.id, r.error);
  r = await sv({ project_id: '', retail: true, customer_id: '', status: 'Nháp' });
  T('theo khách mà chưa chọn khách: báo lỗi', !r.ok && /khách hàng/i.test(r.error), r);
  r = await sv(Object.assign({}, await get(q3.id), { project_id: 'P_KHONG_CO' }));
  T('dự án không tồn tại: báo lỗi', !r.ok && /dự án/i.test(r.error), r);
  // đã chuyển HĐ thì khóa
  const q4 = (await sv({ project_id: p2.id, customer_id: cB.id, status: 'Đã gửi' })).data.quote;
  const q4v2 = (await A('reviseQuote', { id: q4.id })).data;
  const cv = await A('convertQuote', { quote_id: q4.id, type: 'PO', doc_no: 'PO-52' });
  T('chuyển PO được', cv.ok, cv.error);
  r = await sv(Object.assign({}, await get(q4.id), { project_id: p1.id }));
  T('BG đã chuyển HĐ/PO: không đổi dự án, báo lỗi rõ', !r.ok && /đã chuyển/.test(r.error) && (await get(q4.id)).project_id === p2.id, r);
  r = await sv(Object.assign({}, await get(q4v2.id), { project_id: p1.id }));
  T('phiên bản khác của BG đã chuyển cũng khóa', !r.ok && (await get(q4v2.id)).project_id === p2.id, r);
  r = await sv(Object.assign({}, await get(q4v2.id), { site: 'Sân trường' }));
  T('BG đã chuyển vẫn sửa được công trình (không đổi dự án)', r.ok && (await get(q4v2.id)).site === 'Sân trường', r.error);
  const qd = (await A('get', { table: 'quotes', id: q4v2.id })).data;
  T('get trả cờ khóa đổi dự án', qd.lock_project === true && (await A('get', { table: 'quotes', id: q3.id })).data.lock_project === false, qd.lock_project);

  console.log('— 4. Dữ liệu cũ');
  const raw = await E(`(function(){ var q = readTable_('QUOTES').filter(function(x){return x.id===${JSON.stringify(q3.id)}})[0]; delete q.site; upsert_('QUOTES', q); return 1; })()`);
  T('BG cũ không có cột công trình: in tên dự án', site(await html(q3.id)) === 'Trường tiểu học An Phú', site(await html(q3.id)));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

// Bản 63 — phần mới: bảng theo hạng mục HĐ, tự khớp PO cũ, nối tay, cảnh báo PO vượt HĐ (gọi từ giao63.js)
module.exports = async function (T, A, E, B, add) {
  const L = (name, unit, qty, price, extra) => Object.assign({ name, unit, qty, price, cost: '', cost_list: 0 }, extra || {});
  const stats = async pid => (await A('deliveryStats', { project_id: pid })).data;
  console.log('— 2. Bảng theo hạng mục HĐ (1 HĐ, 3 PO, Phụ lục)');
  let st = await stats(B.pj.id);
  T('có 1 bảng theo HĐ, đủ 3 PO theo thứ tự ngày', st.by_hd && st.by_hd.length === 1 && st.by_hd[0].pos.map(p => p.doc_no).join() === 'PO-001,PO-002,PO-003', st.by_hd && st.by_hd.map(g => g.pos));
  let g = st.by_hd[0], R = n => g.rows.find(r => r.name === n) || {};
  T('6 hạng mục = 5 dòng HĐ + 1 dòng mới của Phụ lục', g.rows.length === 6 && !!R('Kệ để bình').id, g.rows.map(r => r.name));
  const b = R('Bình chữa cháy bột ABC 8kg');
  T('Bình: HĐ 100, PO-001 30 (đã nối) + PO-002 40 (tự khớp theo mã), chưa ra PO 30', b.qty === 100 && b.po[B.po1.id] === 30 && b.po[B.po2.id] === 40 && b.po_total === 70 && b.no_po === 30 && b.auto === 1, b);
  T('Bình: giao 20 + 30 = 50, còn lại so với PO 20, so với HĐ 50', b.delivered === 50 && b.rem_po === 20 && b.rem_hd === 50 && Object.values(b.per).sort().join() === '20,30', b);
  const t = R('Tủ chữa cháy trong nhà');
  T('Tủ: SL HĐ sau Phụ lục 25, PO 10, giao thẳng theo HĐ 5 → còn so với PO 5, so với HĐ 20', t.qty === 25 && t.po_total === 10 && t.no_po === 15 && t.delivered === 5 && t.rem_po === 5 && t.rem_hd === 20, t);
  const v = R('Van góc D50');
  T('Van: tự khớp theo model V50; phiếu nháp hiện ở cột nhưng chưa tính đã giao', v.po_total === 20 && v.delivered === 0 && Object.values(v.per).join() === '10' && v.rem_po === 20, v);
  T('Kệ để bình (dòng mới Phụ lục): PO-003 10 tự khớp theo tên', R('Kệ để bình').po_total === 10 && R('Kệ để bình').no_po === 20, R('Kệ để bình'));
  T('hạng mục chưa có PO: còn lại so với PO để trống (null), không phải 0', R('Đầu báo khói dự phòng').rem_po === null && R('Đầu báo khói dự phòng').no_po === 2);
  T('2 dòng PO chưa nối được: "Đầu báo khói quang" (2 hạng mục cùng mã) và "Hàng lạ" (không khớp)', g.loose.length === 2 && g.loose.find(x => x.name === 'Đầu báo khói quang').cands.length === 2 && g.loose.find(x => /Hàng lạ/.test(x.name)).cands.length === 6, g.loose);
  T('dòng chưa nối không cộng vào hạng mục nào', R('Đầu báo khói').po_total === 0 && R('Đầu báo khói dự phòng').po_total === 0);
  T('% đã giao theo tổng PO của HĐ (bản 192); vẫn giữ % theo giá trị HĐ', Math.abs(g.pct - (50 * 300000 + 5 * 1500000) / 41150000) < 1e-9 && Math.abs(g.pct_hd - (50 * 300000 + 5 * 1500000) / (100 * 300000 + 25 * 1500000 + 50 * 100000 + 12 * 400000 + 30 * 150000)) < 1e-9, [g.pct, g.pct_hd]);
  const b0 = (await A('projectBundle', { id: B.pj.id })).data.lines.find(l => l.doc_id === B.po2.id && l.name === 'Bình bột ABC 8kg');
  T('projectBundle: dòng PO cũ có ref_link = hạng mục HĐ tự khớp (ô "Lấy dòng hàng từ HĐ" trừ đúng)', b0 && b0.ref_link === b.id && !b0.ref_item_id, b0);

  console.log('— 3. Hồ sơ theo khách: PO thuộc HĐ01, HĐ02 chưa có PO');
  const sl = await stats(B.le.id);
  T('chỉ HĐ01 có bảng; PO-L1 tự khớp, chưa ra PO 6', sl.by_hd.length === 1 && sl.by_hd[0].id === B.h31.id && sl.by_hd[0].rows[0].po_total === 4 && sl.by_hd[0].rows[0].no_po === 6, sl.by_hd);
  const p9 = (await A('save', { table: 'projects', rec: { name: 'Dự án không PO', customer_id: B.cu.id, status: 'Đang thực hiện' } })).data;
  T('dự án không có PO / không có văn bản: by_hd rỗng, không lỗi', (await stats(p9.id)).by_hd.length === 0);

  console.log('— 4. Nối tay dòng PO chưa khớp');
  const lq = g.loose.find(x => x.name === 'Đầu báo khói quang'), lx = g.loose.find(x => /Hàng lạ/.test(x.name)), dbk = R('Đầu báo khói');
  let r = await A('poLinkSet', { links: [{ id: lq.id, to: dbk.id }, { id: lx.id, to: '-' }] });
  T('nối 2 dòng', r.ok && r.data.n === 2, r);
  st = await stats(B.pj.id); g = st.by_hd[0];
  T('Đầu báo khói nhận 4 từ PO-002; "Hàng lạ" sang mục không thuộc HĐ; hết dòng chưa nối', R('Đầu báo khói').po[B.po2.id] === 4 && g.loose.length === 0 && g.none.length === 1 && /Hàng lạ/.test(g.none[0].name), [R('Đầu báo khói'), g.loose, g.none]);
  r = await A('poLinkSet', { links: [{ id: lq.id, to: dbk.id }, { id: lx.id, to: '-' }] });
  const st2 = await stats(B.pj.id);
  T('chạy lại lần 2: 0 dòng đổi, bảng y như cũ (không cộng dồn)', r.ok && r.data.n === 0 && JSON.stringify(st2.by_hd) === JSON.stringify(st.by_hd), r);
  const h31i = (await A('get', { table: 'docs', id: B.h31.id })).data.items[0];
  r = await A('poLinkSet', { links: [{ id: lq.id, to: h31i.id }] });
  T('nối sang hạng mục của HĐ khác → báo lỗi tiếng Việt, không ghi', !r.ok && /không thuộc/.test(r.error) && R('Đầu báo khói').po[B.po2.id] === 4, r);
  r = await A('poLinkSet', { links: [{ id: B.I('Van góc D50').id, to: dbk.id }] });
  T('dòng không phải PO → báo lỗi', !r.ok && /Không tìm thấy dòng PO/.test(r.error), r);
  T('danh sách trống → báo lỗi', !(await A('poLinkSet', { links: [] })).ok);
  r = await A('poLinkSet', { links: [{ id: lq.id, to: '' }] });
  T('bỏ nối → quay lại "chưa nối" (tự khớp lại không được vì 2 hạng mục cùng mã)', r.ok && (await stats(B.pj.id)).by_hd[0].loose.length === 1);
  await A('poLinkSet', { links: [{ id: lq.id, to: dbk.id }] });

  console.log('— 5. Lưu PO: nối sai thì bỏ, tổng PO vượt HĐ thì cảnh báo');
  const its = B.its, bId = its.find(x => x.name === 'Bình chữa cháy bột ABC 8kg').id;
  r = await A('save', { table: 'docs', rec: { type: 'PO', project_id: B.pj.id, doc_no: 'PO-004', sign_date: await add(-1) }, items: [
    L('Bình chữa cháy bột ABC 8kg', 'Bình', 40, 300000, { ref_item_id: bId }), L('Tủ chữa cháy trong nhà', 'Cái', 1, 1500000, { ref_item_id: h31i.id })] });
  T('lưu được PO-004 (cảnh báo không chặn)', r.ok, r);
  T('cảnh báo: tổng PO "Bình" 110 vượt HĐ 100', (r.warns || []).some(w => /vượt HĐ/.test(w) && /Bình chữa cháy bột ABC 8kg/.test(w) && /HĐ 100, tổng PO 110/.test(w)), r.warns);
  T('không cảnh báo hạng mục không vượt (Tủ 11 ≤ 25)', !(r.warns || []).some(w => /Tủ/.test(w)), r.warns);
  const p4i = (await A('get', { table: 'docs', id: r.data.doc.id })).data.items;
  T('dòng nối sang HĐ khác bị bỏ nối khi lưu (ref_item_id trống), dòng đúng giữ nguyên', p4i.find(x => x.name === 'Tủ chữa cháy trong nhà').ref_item_id === '' && p4i.find(x => /Bình/.test(x.name)).ref_item_id === bId, p4i.map(x => [x.name, x.ref_item_id]));
  st = await stats(B.pj.id); g = st.by_hd[0];
  T('Bình: chưa ra PO = −10 (vượt); Tủ: dòng PO-004 tự khớp lại theo tên', R('Bình chữa cháy bột ABC 8kg').no_po === -10 && R('Tủ chữa cháy trong nhà').po_total === 11, [R('Bình chữa cháy bột ABC 8kg'), R('Tủ chữa cháy trong nhà')]);
  r = await A('save', { table: 'docs', rec: { type: 'PO', project_id: B.pj.id, doc_no: 'PO-005', sign_date: await add(0) }, items: [L('Tủ chữa cháy trong nhà', 'Cái', 2, 1500000)] });
  T('PO không vượt → không có cảnh báo', r.ok && !(r.warns || []).length, r.warns);

  console.log('— 6. Dữ liệu bản cũ: PO lập trước HĐ (chưa có HĐ gốc)');
  const pq = (await A('save', { table: 'projects', rec: { name: 'Dự án PO trước', customer_id: B.cu.id, status: 'Đang thực hiện' } })).data;
  const poq = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pq.id, doc_no: 'PO-Q1', sign_date: await add(-3) }, items: [L('Lăng phun D50', 'Cái', 3, 200000, { code: 'SP050' })] })).data.doc;
  T('PO lập khi chưa có HĐ: không có HĐ gốc', !poq.parent_id);
  await A('save', { table: 'docs', rec: { type: 'HD', project_id: pq.id, doc_no: 'HĐ-Q', sign_date: await add(-2), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [L('Lăng phun D50', 'Cái', 8, 200000, { code: 'SP050' })] });
  const sq = await stats(pq.id);
  T('có HĐ sau: PO cũ vẫn vào bảng của HĐ (HĐ duy nhất cùng khách), chưa ra PO 5', sq.by_hd.length === 1 && sq.by_hd[0].rows[0].po_total === 3 && sq.by_hd[0].rows[0].no_po === 5, sq.by_hd);
  T('thống kê từng văn bản (cách cũ) vẫn trả đủ', sq.docs.length === 2);
};

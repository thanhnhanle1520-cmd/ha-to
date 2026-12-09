// Bản 51: định dạng ô nhập — ô số kiểu Việt Nam, nhãn / ô / lỗi rõ hơn. Phần 1 ghi lại cách đọc số hiện tại (chạy được cả trên bản 50).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật và Xây dựng Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'GRAND MERCURE HỘI AN', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const NUM = 'input[type=number],input[data-num]';

  console.log('— 1. Cách đọc số giữ như cũ');
  const f1 = await E(`(()=>{window.__f=form([{k:'n',label:'Số lượng',type:'number'}],{n:1500});document.querySelector('#view').appendChild(__f.el);return [__f.get().n,__f.inputs.n.value]})()`);
  T('ô số trong form: giá trị 1500 → get() = 1500, .value = "1500"', f1[0] === 1500 && f1[1] === '1500', f1);
  T('gõ "16.5" → 16.5', await E(`(__f.inputs.n.value='16.5',__f.get().n)`) === 16.5);
  T('ô trống → ""', await E(`(__f.inputs.n.value='',__f.get().n)`) === '');
  T('ô tiền: "1.250.000" → 1250000, "16,5" → 16.5, "" → ""', JSON.stringify(await E(`[moneyNum('1.250.000'),moneyNum('16,5'),moneyNum('')]`)) === '[1250000,16.5,""]');
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500);
  await E(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/dòng trống/i.test(x.textContent));b.click();return 1})()`); await sleep(400);
  await E(`(()=>{const q=document.querySelector('table.le tbody tr').querySelector('${NUM}');q.value='3';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  const cols = await E(`[...document.querySelectorAll('table.le thead th')].map(t=>t.textContent)`);
  const pi = cols.indexOf('Đơn giá');
  await E(`(()=>{const tr=document.querySelector('table.le tbody tr');const p=tr.children[${pi}].querySelector('input');p.value='1.250.000';p.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(200);
  T('báo giá: SL 3 × đơn giá "1.250.000" → Cộng tiền hàng 3.750.000', /Cộng tiền hàng\s*3\.750\.000/.test(await E(`document.querySelector('table.le tfoot').textContent`)), await E(`document.querySelector('table.le tfoot').textContent.slice(0,120)`));
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0); }

  console.log('— 2. Đổi chữ → số kiểu Việt Nam (numVN)');
  const cases = [['1.100', 1100], ['1.250.000', 1250000], ['16,5', 16.5], ['16.5', 16.5], ['1,234,567', 1234567], ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['0', 0], ['', ''], ['-5', -5], ['12 345 678 900 đ', 12345678900], ['8%', 8]];
  const got = await E(`${JSON.stringify(cases)}.map(c=>numVN(c[0]))`);
  T('gõ "1.100"→1100, "16,5"→16,5, dán "1,234,567"→1234567, ô trống, số 0, số âm, có chữ đ/%', cases.every((c, i) => got[i] === c[1]), cases.map((c, i) => c[0] + '→' + got[i]));
  T('chữ không phải số → báo lỗi (NaN)', await E(`isNaN(numVN('abc'))&&isNaN(numVN('1.2.x'))`));

  console.log('— 3. Ô số trong form');
  await E(`location.hash='#/tasks'`); await sleep(1200);
  await E(`(()=>{window.__g=form([{k:'amount',label:'Số tiền',type:'number',unit:'đ',req:true,group:'Tiền'},{k:'qty',label:'Số lượng',type:'number',min:0},{k:'vat',label:'VAT',type:'number',unit:'%',min:0,max:100}],{amount:1250000});document.querySelector('#view').prepend(__g.el);return 1})()`);
  const a0 = await E(`[__g.inputs.amount.type,__g.inputs.amount.getAttribute('inputmode'),HTMLInputElement.prototype.__lookupGetter__('value').call(__g.inputs.amount),__g.inputs.amount.value]`);
  T('ô số là ô chữ inputmode=decimal, hiện "1.250.000", .value = "1250000"', JSON.stringify(a0) === JSON.stringify(['text', 'decimal', '1.250.000', '1250000']), a0);
  T('đơn vị "đ" nằm trong ô, tiêu đề nhóm "Tiền"', await E(`!!__g.inputs.amount.closest('.unitw').querySelector('.unit')&&__g.inputs.amount.closest('.unitw').querySelector('.unit').textContent==='đ'&&__g.el.querySelector('.fgrp').textContent==='Tiền'`));
  await E(`(()=>{const e=__g.inputs.qty;e.focus();HTMLInputElement.prototype.__lookupSetter__('value').call(e,'1.100');e.dispatchEvent(new Event('input'));e.blur();return 1})()`);
  T('gõ "1.100" rồi rời ô: hiện "1.100", get() = 1100', await E(`HTMLInputElement.prototype.__lookupGetter__('value').call(__g.inputs.qty)`) === '1.100' && await E(`__g.get().qty`) === 1100);
  const before = await E(`__g.get().qty`);
  await E(`(()=>{const e=__g.inputs.qty;e.focus();e.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));return 1})()`);
  T('lăn chuột trên ô không đổi số', await E(`__g.get().qty`) === before);
  await E(`(()=>{const s=HTMLInputElement.prototype.__lookupSetter__('value');s.call(__g.inputs.amount,'');s.call(__g.inputs.qty,'-3');s.call(__g.inputs.vat,'abc');return 1})()`);
  const ck = await E(`[__g.check(),[...__g.el.querySelectorAll('.ferr')].map(x=>x.textContent),document.activeElement===__g.inputs.amount]`);
  T('bấm Lưu: 3 lỗi rõ (bắt buộc, số âm, không phải số), nhảy tới ô sai đầu tiên', ck[0] === false && ck[1].length === 3 && /Bắt buộc nhập số tiền/.test(ck[1][0]) && /Số lượng: không nhập số âm/.test(ck[1][1]) && /VAT: chỉ nhập số/.test(ck[1][2]) && ck[2], ck);
  await E(`[...document.querySelectorAll('.toast')].filter(x=>!/ô cần sửa/.test(x.textContent)).forEach(x=>x.remove());__g.el.scrollIntoView();1`); await sleep(400); await pg.shot(SHOT + '/s51_3_bao_loi.png');
  T('thông báo "3 ô cần sửa"', /3 ô cần sửa/.test(await E(`[...document.querySelectorAll('.toast')].map(t=>t.textContent).join('|')`)));
  T('chữ lỗi 13px, có dấu !', await E(`(()=>{const e=__g.el.querySelector('.ferr');return getComputedStyle(e).fontSize==='13px'&&getComputedStyle(e,'::before').content.includes('!')})()`));
  await E(`(()=>{const s=HTMLInputElement.prototype.__lookupSetter__('value');s.call(__g.inputs.amount,'500.000');s.call(__g.inputs.qty,'2');s.call(__g.inputs.vat,'8');return 1})()`);
  T('sửa xong: hợp lệ, get() = {500000, 2, 8}', await E(`__g.check()`) === true && JSON.stringify(await E(`__g.get()`)) === JSON.stringify({ amount: 500000, qty: 2, vat: 8 }));
  const st = await E(`(()=>{const l=__g.el.querySelector('label'),i=__g.inputs.qty;return [getComputedStyle(l.querySelector('.fl')).fontSize,getComputedStyle(l.querySelector('.fl')).fontWeight,Math.round(i.getBoundingClientRect().height),getComputedStyle(i).fontSize]})()`);
  T('nhãn 13px đậm vừa, ô cao 26px chữ 13px (bản 82: gọn kiểu ECUS)', st[0] === '13px' && st[1] === '500' && st[2] >= 26 && st[2] <= 28 && st[3] === '13px', st);
  await E(`document.querySelectorAll('.toast').forEach(t=>t.remove());__g.el.remove();1`);

  console.log('— 4. Bảng dòng hàng báo giá');
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500);
  await E(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/dòng trống/i.test(x.textContent));b.click();return 1})()`); await sleep(300);
  await E(`(()=>{const q=document.querySelector('table.le tbody tr [data-num]');q.focus();HTMLInputElement.prototype.__lookupSetter__('value').call(q,'1.100');q.dispatchEvent(new Event('input',{bubbles:true}));q.blur();const p=document.querySelector('table.le tbody tr').children[${pi}].querySelector('input');p.value='1,234,567';p.dispatchEvent(new Event('input',{bubbles:true}));p.blur();return 1})()`); await sleep(200);
  T('SL "1.100" × đơn giá dán "1,234,567" → 1.358.023.700', /Cộng tiền hàng\s*1\.358\.023\.700/.test(await E(`document.querySelector('table.le tfoot').textContent`)), await E(`document.querySelector('table.le tfoot').textContent.slice(0,80)`));
  await E(`(()=>{const q=document.querySelector('table.le tbody tr [data-num]');q.focus();HTMLInputElement.prototype.__lookupSetter__('value').call(q,'-2');q.dispatchEvent(new Event('input',{bubbles:true}));q.blur();return 1})()`);
  T('SL âm: ô viền đỏ, ghi "Không nhập số âm"', await E(`(()=>{const q=document.querySelector('table.le tbody tr [data-num]');return q.classList.contains('nbad')&&q.title==='Không nhập số âm'&&q.getAttribute('aria-invalid')==='true'})()`));
  T('ô sửa được có viền, cột tự tính không viền', await E(`(()=>{const i=document.querySelector('table.le tbody tr [data-num]');return getComputedStyle(i).borderTopColor!=='rgba(0, 0, 0, 0)'&&getComputedStyle(i).borderTopStyle==='solid'})()`));
  await E(`(()=>{const q=document.querySelector('table.le tbody tr [data-num]');q.value='3';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await E(`(()=>{const p=document.querySelector('table.le tbody tr').children[${pi}].querySelector('input');p.focus();p.blur();document.querySelectorAll('.toast').forEach(x=>x.remove());return 1})()`);
  await NOPOP(); await E(`[document.scrollingElement,...document.querySelectorAll('*')].forEach(x=>{if(x.scrollTop>0)x.scrollTop=0});1`); await sleep(200); await pg.shot(SHOT + '/s51_1_bao_gia.png');
  await E(`document.querySelector('table.le').scrollIntoView({block:'center'});1`); await sleep(200); await pg.shot(SHOT + '/s51_4_dong_hang.png');

  console.log('— 5. Ô ngày');
  const fy = new Date().getFullYear();
  const dt = await E(`[dateTyped('1/12'),dateTyped('01/12/26'),dateTyped('2026-12-01'),dateTyped('31/02'),dateTyped('abc')].map(d=>d?d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate():null)`);
  T('gõ "1/12" → năm nay; "01/12/26" → 2026; ngày sai → không nhận', JSON.stringify(dt) === JSON.stringify([fy + '-12-1', '2026-12-1', '2026-12-1', null, null]), dt);
  T('lịch có nút "Hôm nay"', await E(`[...document.querySelectorAll('.flatpickr-calendar .fp-today button')].some(b=>b.textContent==='Hôm nay')`));
  T('ô ngày báo giá: bấm Hôm nay → ngày hôm nay', await E(`(()=>{const i=[...document.querySelectorAll('#view input')].find(x=>x._flatpickr);i._flatpickr.setDate('2020-01-01',true);i._flatpickr.calendarContainer.querySelector('.fp-today button').click();return i.value===today()})()`));

  console.log('— 6. Tab dự án, chữ to 200%');
  await E(`S.draftCtl&&S.draftCtl.clear();location.hash='#/project/${pj.id}'`); await sleep(2000);
  T('tab đang chọn: chữ đỏ đậm (đủ tương phản)', await E(`getComputedStyle(document.querySelector('.tabs a.on')).color`) === 'rgb(196, 21, 27)');
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2000);
  await E(`document.documentElement.style.fontSize='200%';document.body.style.zoom='2';1`); await sleep(400);
  T('zoom 200%: nhãn và ô không chồng nhau', await E(`(()=>{const ls=[...document.querySelectorAll('#view .fg > label')].slice(0,8);return ls.every(l=>{const a=l.querySelector('.fl').getBoundingClientRect(),c=[...l.querySelectorAll('input,select,textarea')].find(x=>x.offsetParent);if(!c)return true;const b=c.getBoundingClientRect();return a.bottom<=b.top+1||a.right<=b.left+1})})()`));      // bản 82: nhãn có thể nằm bên trái ô
  await E(`document.documentElement.style.fontSize='';document.body.style.zoom='';1`);

  console.log('— 7. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`location.hash='#/tasks'`); await sleep(600); await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2200);
  const mh = await E(`(()=>{const i=[...document.querySelectorAll('#view .fg label input:not([type=checkbox])')].find(x=>x.offsetParent);return [Math.round(i.getBoundingClientRect().height),getComputedStyle(i).fontSize]})()`);
  T('ô nhập cao 44px, chữ 16px', mh[0] >= 44 && mh[1] === '16px', mh);
  T('không tràn ngang', await E(`document.documentElement.scrollWidth<=window.innerWidth+2`));
  await NOPOP(); await pg.shot(SHOT + '/s51_2_dien_thoai.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });

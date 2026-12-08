// Bản 43: Drive treo / lỗi → đồng bộ không kẹt, báo tiếng Việt, ghi Nhật ký; việc phụ lỗi → thông báo đỏ
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = process.env.SHOT_DIR || '/tmp';
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 400)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 800, deviceScaleFactor: 1, mobile: false });
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const idle = async () => { for (let i = 0; i < 60; i++) { if (await E(`HatoStore.state.phase!=='syncing'`)) return; await sleep(200); } };
  const sync = async () => { await E(`HatoStore.syncNow()`); await sleep(300); await idle(); };
  const onDrive = t => E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();const f=l.filter(x=>x.name==='TASKS.json')[0];if(!f)return false;const p=await D.read(f.id);return JSON.stringify(p.rows).indexOf(${JSON.stringify(t)})>=0})()`);
  await A('taskSave', { rec: { title: 'Việc trước khi mất mạng', end_date: '2099-12-01', type: 'Giao hàng' } }); await sync();
  T('bình thường: việc đã lên Drive', await onDrive('Việc trước khi mất mạng'));

  console.log('— 1. Drive không trả lời');
  await E(`(()=>{const D=window.__hatoDrive;window.__list0=D.list;window.__n=0;D.list=function(){window.__n++;return window.__hatoDriveCall(function(u,o){window.__k=(window.__k||0)+1;return new Promise(function(_,rej){o.signal.addEventListener('abort',function(){rej(new Error('aborted'))})})},'list',{},{timeout:400,wait:[50]})};return 1})()`);
  await A('taskSave', { rec: { title: 'Việc thêm lúc Drive treo', end_date: '2099-12-02', type: 'Giao hàng' } });
  const t0 = Date.now(); await E(`HatoStore.syncNow()`); await sleep(300); await idle();
  const st = await E(`({phase:HatoStore.state.phase,err:HatoStore.state.err,msg:HatoStore.state.msg})`);
  T('lượt đồng bộ kết thúc, không treo', st.phase === 'idle' && Date.now() - t0 < 10000, st);
  T('đã thử 3 lần rồi mới báo', (await E(`window.__n`)) === 1 && (await E(`window.__k`)) === 3, await E(`[window.__n,window.__k]`));
  T('báo tiếng Việt, không có mã JSON', /Không kết nối được Google Drive/.test(st.msg) && !/[{}]/.test(st.msg), st.msg);
  T('nhật ký ghi chi tiết gốc', await E(`HatoStore.meta().log.some(x=>x.k==='error'&&/Không kết nối được/.test(x.m)&&/\\[Drive 0:/.test(x.m))`), await E(`HatoStore.meta().log.slice(-2)`));
  await sleep(300);
  await E(`MEMO={};route();1`); await sleep(1200);
  await pg.shot(SHOT + '/s43_1_drive_treo.png');
  await E(`(()=>{const b=document.querySelector('#hato-sync');b&&b.click();return 1})()`); await sleep(400);
  await E(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Nhật ký đồng bộ/.test(x.textContent));b&&b.click();return !!b})()`); await sleep(500);
  await pg.shot(SHOT + '/s43_2_nhat_ky.png');
  await E(`(()=>{[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='Đóng').forEach(b=>b.click());return 1})()`); await sleep(300);

  console.log('— 2. Drive trở lại → đồng bộ tiếp được, không mất việc');
  await E(`(()=>{window.__hatoDrive.list=window.__list0;return 1})()`);
  await sync(); await sync();
  T('việc thêm lúc Drive treo đã lên Drive', await onDrive('Việc thêm lúc Drive treo'));
  T('thanh đồng bộ hết báo lỗi', !(await E(`HatoStore.state.err`)), await E(`HatoStore.state.msg`));

  console.log('— 3. Drive lỗi 503 hai lần rồi được');
  await E(`(()=>{const D=window.__hatoDrive;let k=0;D.list=function(){return window.__hatoDriveCall(function(){k++;return Promise.resolve(k<3?{ok:false,status:503,text:()=>Promise.resolve('{"error":{"code":503}}')}:{ok:true,status:200})},'list',{},{wait:[30]}).then(function(){return window.__list0.call(D)})};return 1})()`);
  await A('taskSave', { rec: { title: 'Việc lúc Drive 503', end_date: '2099-12-03', type: 'Giao hàng' } }); await sync();
  T('tự thử lại, không báo lỗi', !(await E(`HatoStore.state.err`)) && await onDrive('Việc lúc Drive 503'), await E(`HatoStore.state.msg`));
  await E(`(()=>{window.__hatoDrive.list=window.__list0;return 1})()`);

  console.log('— 4. Việc phụ lỗi → thông báo đỏ');
  await E(`(()=>{const sh=HatoStore.env.wb.sheets.AUDIT;window.__g0=sh.getRange;sh.getRange=function(){throw new Error('AUDIT hỏng')};return 1})()`);
  await E(`call('save',{table:'customers',rec:{name:'Khách thử cảnh báo'}})`); await sleep(400);
  await E(`(()=>{HatoStore.env.wb.sheets.AUDIT.getRange=window.__g0;return 1})()`);
  const ts = await E(`[...document.querySelectorAll('#toasts .toast.err')].map(x=>x.textContent)`);
  T('hiện thông báo đỏ tiếng Việt', ts.some(x => /chưa ghi được nhật ký thao tác/.test(x)), ts);
  T('khách vẫn được lưu', (await A('list', { table: 'customers' })).data.some(x => x.name === 'Khách thử cảnh báo'));
  await pg.shot(SHOT + '/s43_3_canh_bao.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs.filter(x => !/favicon|AUDIT hỏng|Không ghi được Nhật ký|aborted/.test(x))));
  console.log(ok + ' đạt, ' + bad + ' lỗi');
  pg.close(); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });

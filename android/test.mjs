// Drives the real app on an emulator and writes what happened to out/.
import { execFileSync as x } from 'node:child_process';
import fs from 'node:fs';
const adb = (...a) => { try { return x('adb', a, { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 45000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return 'ERR ' + (e.stderr || e.message); } };
const sh = c => adb('shell', c), w = ms => new Promise(r => setTimeout(r, ms)), P = 'com.staymntl.daily', out = [];
const ok = (n, v, i = '') => { const l = `${v ? 'PASS' : 'FAIL'} ${n} ${String(i).slice(0, 300)}`; out.push(l); console.log(l); fs.writeFileSync('out/result.txt', out.join('\n') + '\n'); };
const shot = n => { try { fs.writeFileSync(`out/${n}.png`, x('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 27, timeout: 45000, killSignal: 'SIGKILL' })); } catch (e) { console.log('no picture', n); } };
let ws, id = 0; const wait = new Map();
async function hook() {
  for (let i = 0; i < 40; i++) {
    try {
      const pid = sh(`pidof ${P}`).trim(); if (!pid || pid.startsWith('ERR')) throw 0;
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      const t = (await (await fetch('http://localhost:9333/json')).json()).find(p => p.url.includes('mntl-daily')); if (!t) throw 0;
      ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, n) => { ws.onopen = r; ws.onerror = n; });
      ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } }; return;
    } catch { await w(1500); }
  } throw new Error('app page never appeared');
}
const js = e => new Promise(r => { const n = ++id; const t = setTimeout(() => r('TIMEOUT'), 15000); wait.set(n, d => { clearTimeout(t); r(d.result?.result?.value ?? JSON.stringify(d.result?.exceptionDetails?.exception?.description || d.result)); }); ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })); });
const open = extra => sh(`am start -W -n ${P}/.Main ${extra || ''}`);
const tapText = async re => { for (let i = 0; i < 8; i++) { sh('uiautomator dump /sdcard/u.xml'); const u = sh('cat /sdcard/u.xml'); for (const n of u.match(/<node[^>]*>/g) || []) { const t = /text="([^"]*)"/.exec(n)[1]; if (re.test(t)) { const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n).slice(1).map(Number); sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); return t; } } await w(1500); } return ''; };

const pid = () => sh(`pidof ${P}`).trim();
const log = n => { const L = adb('logcat', '-d'); fs.writeFileSync('out/log.txt', L.split('\n').filter(l => /chromium|staymntl|AndroidRuntime|MNTL|DEBUG|libc|lowmemory|am_kill|am_proc_died|ActivityManager|cr_|WebView/.test(l)).slice(-1500).join('\n')); return L; };
const alive = async n => { const f = sh('dumpsys activity activities | grep -i topResumed'); const good = f.includes(P) && (await js('1+1')) === 2; ok('still open after ' + n, good, pid() + ' ' + f.trim()); if (!good) { log(); fs.copyFileSync('out/log.txt', `out/log-${n.replace(/\W/g, '')}.txt`); shot('x-' + n.replace(/\W/g, '')); open(); await w(3000); await hook(); await w(6000); } };
setTimeout(() => { ok('finished in time', false); process.exit(0); }, 12 * 60000);
try {
  adb('root'); await w(4000); adb('wait-for-device'); sh('wm size 720x1600'); sh('wm density 280'); sh('settings put global hide_error_dialogs 1'); await w(75000); sh('am force-stop com.google.android.apps.nexuslauncher'); await w(5000); /* a fresh emulator is busy for the first minute */ adb('logcat', '-c');
  // 1. first ever start with no internet
  sh('cmd connectivity airplane-mode enable'); await w(3000); open(); await hook(); await w(9000);
  ok('first start works offline', /MOVE NOW/i.test(await js('document.body.innerText')) && (await js('typeof WEAR')) === 'object', await js('document.querySelector(".layer h1")?.innerText')); shot('1-offline');
  ok('no "free / no ads" wording', !/no ads|paywall/i.test(await js('document.body.innerText')));
  // 2. online
  sh(`am force-stop ${P}`); sh('cmd connectivity airplane-mode disable'); await w(9000); open(); await hook(); await w(9000);
  ok('online start', (await js('typeof WEAR')) === 'object', await js('location.href')); ok('runs as the Android app', (await js('!!APP && standalone()')) === true); ok('browser version', true, await js('navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0]')); shot('2-welcome');
  await js("S.on=true;S.name='Sam';S.cMan='NZ';S.pet.name='Kev';S.pet.hat='cap';S.pet.top='hoodie';S.pet.seen=WEAR.map(w=>w[0]);S.askedRem=1;S.tip=1;save();close()"); await w(5000); shot('3-today');
  ok('3D creature drawing', (await js('!GL3.off')) === true); ok('no install card', !(await js('document.body.innerText')).includes('home screen'));
  // 3. notifications
  ok('asks for permission first', (await js('APP.perm()')) === 'default', await js('APP.perm()')); await js('APP.ask();1'); await w(2500); shot('4-permission'); ok('allow tapped', !!(await tapText(/^allow$/i))); await w(1500); ok('permission granted', (await js('APP.perm()')) === 'granted');
  await js("S.rem.amOn=S.rem.pmOn=true;S.rem.am='07:30';S.rem.pm='20:15';save();syncRem();1"); await w(1500); const al = sh('dumpsys alarm').split('\n').filter(l => /RTC_WAKEUP/.test(l) && l.includes(P)); ok('two alarms set', al.length >= 2, al.length); await alive('setting reminders');
  sh(`am broadcast -n ${P}/.Remind --es k pm`); await w(2500); const no = sh('dumpsys notification --noredact'); ok('reminder shows', no.includes(P) && /android.title=String \(MNTL\. Daily\)/.test(no)); await alive('the reminder'); sh('cmd statusbar expand-notifications'); await w(2500); shot('5-reminder'); sh('cmd statusbar collapse'); await w(2500); await alive('notification shade');
  // 5. wardrobe, saving, sharing
  await js('wardrobe();1'); await w(4000); shot('7-wardrobe'); await js("document.querySelector('#wmix').click();1"); await w(6000); shot('7b-mix'); await js('close();1'); await w(1500); await alive('the wardrobe'); await js('keepUp();1'); await w(4000); shot('7c-game'); ok('game opens', (await js('!!document.querySelector(".ku")')) === true); await js('close();1'); await w(1500);
  await js("window._r='';saveFile('MNTL test.json','{\"a\":1}','application/json').then(v=>_r=String(v));1"); await w(4000); shot('8-save'); ok('save tapped', !!(await tapText(/^save$/i))); await w(4000); ok('file saved', (await js('_r')) === 'true', await js('_r')); ok('file is really there', /"a":1/.test(sh('cat /sdcard/Download/MNTL*test*.json')), sh('ls /sdcard/Download'));
  await js("sharePet();1"); await w(7000); shot('9-share'); ok('share menu opens', /ChooserActivity|ResolverActivity/.test(sh('dumpsys activity activities | grep -i resumed'))); sh('input keyevent KEYCODE_BACK'); await w(2500);
  // 5b. what's new in 1.2: the walk, the widget, automatic backup, shortcuts
  await js('(async()=>{while(LAY.length){close();await new Promise(r=>setTimeout(r,700))}location.hash="#today"})()'); await w(1500); await js('feel(3);1'); await w(2500); await js('(async()=>{while(LAY.length){close();await new Promise(r=>setTimeout(r,700))}})()'); await w(1200); ok('mood logged in one tap', (await js('S.checks.length')) === 1); shot('13-today'); await js('goWalk();1'); await w(3000); shot('14-walk'); await js("document.querySelector('#wsk').click();1"); await w(5000); ok('postcard arrives', (await js('S.world.cards.length')) === 1 && (await js('!!document.querySelector(".pc.in")')) === true); shot('15-postcard'); await js('while(LAY.length)drop();1'); await alive('the walk');
  ok('shortcuts are on the icon', (sh(`dumpsys shortcut ${P}`).match(/ShortcutInfo \{id=/g) || []).length >= 4);
  sh('mkdir -p /sdcard/Documents'); await js("window._b='';APP.pickFolder().then(async f=>{_b=f?f+' '+(await autoBackup(true)):'none'});1"); await w(5000); shot('16-folder'); ok('folder picked', !!(await tapText(/^use this folder$/i))); await w(2500); await tapText(/^allow$/i); await w(5000); ok('backup written by itself', /true$/.test(await js('_b')), await js('_b')); ok('backup is really there', /"app":"mntl-daily"/.test(sh('head -c 200 /sdcard/Documents/MNTL*a.json')), sh('ls -la /sdcard/Documents')); await alive('the folder picker');
  ok('widget can be added', (await js('APP.pin()')) === true); await w(6000); shot('17-pin'); await tapText(/^add( automatically| to home screen)?$/i); await w(4000); sh('input keyevent KEYCODE_HOME'); await w(6000); shot('18-home'); ok('widget is on the home screen', Number(await js('APP.widgets()')) >= 1, await js('APP.widgets()')); open(); await w(14000); ok('widget pictures handed over', /widget.json/.test(sh(`run-as ${P} ls files`)), sh(`run-as ${P} ls -la files`)); sh('input keyevent KEYCODE_HOME'); await w(3000); shot('18b-home'); open(); await w(4000); await alive('the widget');
  open('--es go mood1'); await w(3000); ok('widget tap logs a mood', (await js('S.checks.at(-1).m')) === 1, await js('JSON.stringify(S.checks)')); await js('while(LAY.length)drop();1');
  // 6. entries survive a restart, reminder opens the right place
  await js("S.entries.push({id:uid(),day:today(),ts:Date.now(),text:'Android test',mood:3,feels:[],wins:[]});save();1"); await w(1500); sh(`am force-stop ${P}`); await w(1500); open(); await hook(); await w(6000); ok('journal survives a restart', (await js('S.entries.some(e=>e.text==="Android test")')) === true);
  open('--es go move'); await w(7000); try { ws.close(); } catch { } await hook(); ok('reminder opens the right screen', (await js('LAY.length')) >= 1, await js('LAY.length')); shot('10-move'); await js('close();1'); await w(1500); await js('sweepScreen();1'); await w(2500); shot('12-sweep');
  const LG = log(); ok('no crash', !/FATAL EXCEPTION[\s\S]{0,300}staymntl/.test(LG)); const ce = LG.split('\n').filter(l => /CONSOLE/.test(l) && /Error|error/.test(l)); ok('no script errors', !ce.length, ce[0]);
  // 7. the release build installs and starts too
  adb('uninstall', P); const ins = adb('install', 'release-test.apk'); ok('release installs', /Success/.test(ins), ins); open(); await w(12000); ok('release runs', /^\d+/.test(sh(`pidof ${P}`).trim())); shot('11-release');
  // 8. the hold, last and in stages, so if something breaks we know exactly which part
  adb('uninstall', P); adb('install', 'debug.apk'); open(); await w(2000); await hook(); await w(8000);
  await js("S.on=true;S.name='Sam';S.cMan='NZ';S.pet.name='Kev';S.pet.hat='cap';S.pet.seen=WEAR.map(w=>w[0]);S.askedRem=1;S.tip=1;S.haptic=false;save();close()"); await w(4000);
  const there = async n => { const up = !adb('get-state').startsWith('ERR') && (await js('1+1')) === 2; ok('phone still up after ' + n, up); return up; };
  await js("window._e=[];['pointerdown','pointerup','pointercancel','contextmenu'].forEach(t=>addEventListener(t,e=>_e.push(t+' h'+hero.held.toFixed(2)),true));window._f=0;(function f(){_f++;requestAnimationFrame(f)})();1"); await w(3000); console.log('frames in 3s', await js('_f'));
  const piece = async (n, code) => { await js(code + ';1'); await w(2500); const up = await there(n); if (up) { shot('p-' + n.replace(/\W/g, '')); await js('while(LAY.length)drop();1'); await w(900); } return up; };
  if (!(await piece('an empty screen', "layer('<div class=\"flow\"><div class=\"stage\"><div class=\"s\"><h1>Hello</h1></div></div></div>',{cls:'full'})"))) throw new Error('stopped');
  if (!(await piece('the bloom opening', "layer('<div class=\"flow\"><div class=\"stage\"><div class=\"s\"><h1>Hello</h1></div></div></div>',{cls:'full',at:[180,300]})"))) throw new Error('stopped');
  if (!(await piece('the slider', "layer('<div class=\"flow\"><div class=\"stage\"><div class=\"s mood\"><input type=\"range\" min=\"0\" max=\"4\" step=\"0.01\" value=\"2\"></div></div></div>',{cls:'full'})"))) throw new Error('stopped');
  if (!(await piece('the chips', "layer('<div class=\"flow\"><div class=\"stage\"><div class=\"s mood\"><fieldset class=\"chips\">'+FEELS.map(f=>'<button class=\"chip\">'+f+'</button>').join('')+'</fieldset></div></div></div>',{cls:'full'})"))) throw new Error('stopped');
  if (!(await piece('the creature', "(()=>{const L=layer('<div class=\"flow\"><div class=\"stage\"><div class=\"s mood\"><canvas id=\"md\"></canvas></div></div></div>',{cls:'full',gone:()=>D.kill()});const D=new Dot($('#md',L),{r:.27,cy:.6,live:1});})()"))) throw new Error('stopped');
  await js('reflect([180,300]);1'); await w(3000); ok('reflection opens', (await js('LAY.length')) === 1); shot('6a-reflect'); await js('close();1'); await w(2000); await there('the reflection');
  const at = JSON.parse(await js("(()=>{const b=hero.cv.getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([Math.round((b.left+b.width/2)*d),Math.round((b.top+hero.cy)*d)])})()")), y = at[1] + 60, hold = ms => sh(`input swipe ${at[0]} ${y} ${at[0]} ${y} ${ms}`);
  hold(2500); await w(2500); ok('holding opens the reflection', (await js('LAY.length')) === 1, at + ' ' + await js('_e.join(" ")')); shot('6-hold'); await js('close();1'); await w(2000);
  if (await there('a silent hold')) { await js('S.haptic=true;1'); await js('buzz([40,60,40]);1'); await w(1500); ok('phone vibrated', sh('dumpsys vibrator_manager').includes(P)); if (await there('one buzz')) { for (let k = 1; k < 5; k++) { await js("_e.length=0;window._t='';addEventListener('pointerdown',e=>{_t=e.target.id+'.'+e.target.className},{capture:true,once:true});window._h=[];window._hi=setInterval(()=>_h.push([hero.held.toFixed(1),+hero.vis,+!!hero.raf,+!!hero.fired,LAY.length].join('/')),250);1"); hold(2500); await w(2500); const g = (await js('LAY.length')) === 1; ok('holding with vibration, go ' + k, g, await js('clearInterval(_hi);_t+" | "+_h.join(" ")+" | "+_e.join(" ")+" | "+locked+" "+$("#toast").className')); shot('6v-hold' + k); if (g) await js('close();1'); await w(2500); } await there('a buzzing hold'); log(); } }
} catch (e) { ok('test finished', false, e.stack); try { shot('x-crash'); log(); } catch { } }
fs.writeFileSync('out/result.txt', out.join('\n') + '\n'); process.exit(0);

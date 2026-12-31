'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
const css=read('town-header.css'),html=read('index.html');
const compact=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,'');
test('One-line wordmark retains the animated glyph, accessible name, clock, trophy, help and settings',()=>{
 const header=html.match(/<header id="hdr">([\s\S]*?)<\/header>/)[1];
 const title=header.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
 assert.match(title[0],/aria-label="TA卍I NOTE"/);
 assert.equal(title[1].replace(/<[^>]*>/g,'').trim(),'TA卍I NOTE');
 assert.equal(title[1],'TA<span class="xg">卍</span>I NOTE');
 assert.match(header,/<h1 class="dn"/);
 const style=read('style.css');
 assert.match(style,/h1\.dn \.xg\.on\{animation:xgleam[^}]*xgspin/);
 assert.match(style,/prefers-reduced-motion:reduce\)\{\s*h1\.dn \.xg\.on\{animation:none/);
 assert.ok(!compact.includes('animation:'));
 const brand=compact.split('.hmain>h1.dn{')[1].split('}')[0];
 for(const attr of ['display:block','white-space:nowrap','width:max-content','var(--goth,serif)'])assert.ok(brand.includes(attr),attr);
 for(const id of ['hFace','hclock','lvChip','acctBox'])assert.equal(header.split('id="'+id+'"').length,2);
 assert.match(header,/data-goto="tro"/);assert.match(header,/data-lead="1"/);
 assert.match(html,/data-t="set"/);
 assert.ok(html.indexOf('town-header.css?')>html.indexOf('cockpit.css?'));
 assert.ok(compact.includes('#app>header#hdr>.hmain>#hFace{display:none!important}'));
 assert.ok(!css.includes('.login-page'));
});
test('The 34px bar keeps the clock independent of logo width and respects both safe insets',()=>{
 assert.ok(compact.includes('grid-template-areas:"logoclocklevelhelp"'));
 assert.ok(compact.includes('--bar-height:34px'));
 assert.ok(compact.includes('grid-template-rows:var(--bar-height)'));
 assert.ok(compact.includes('grid-template-columns:max-contentminmax(0,1fr)auto44px'));
 assert.ok(compact.includes('min-width:44px;min-height:var(--bar-height)'));
 assert.ok(compact.includes('#lvChip[hidden]{display:none}'));
 assert.ok(compact.includes('font-variant-numeric:tabular-nums'));
 assert.ok(!compact.includes('var(--clockSize'));
 for(const side of ['left','right'])assert.ok(compact.includes('env(safe-area-inset-'+side));
});
test('Date and time stay in the clock track at common phone widths, even with three level digits',()=>{
 assert.ok(compact.includes('container-type:inline-size'));
 const ratio=tag=>Number(compact.split('#hclock>'+tag+'{font-size:min(')[1].split('cqi')[0].split(',')[1])/100;
 const date=ratio('b'),time=ratio('i');
 assert.ok(compact.includes('gap:min(7px,3%)'));
 // Budget a 6.5em serif wordmark and conservative widths for 12/31(木) and 23:59:59.
 for(const [width,inset] of [[320,0],[355,0],[360,0],[375,0],[390,0],[393,0],[414,0],[430,0],[667,44],[852,59]]){
   const logo=6.5*(width<=355?Math.min(14,width*.04):Math.min(20,width*.0435));
   const level=Math.max(44,3.7*Math.min(14,width*.034)+2);
   const gap=width<=355?3:Math.min(7,width*.01);
   const track=width-Math.max(2,inset)-Math.max(7,inset)-3*gap-logo-level-44;
   const datePx=Math.min(15,date*track),timePx=Math.min(16,time*track);
   assert.ok(datePx>=10&&timePx>=11,'legible at '+width);
   assert.ok(4.9*datePx+4.8*timePx+Math.min(7,.03*track)<=track,'fits at '+width);
 }
});

function headerClock(start) {
 const vm=require('node:vm');
 const app=read('app.js'),clock={innerHTML:''},listeners={},pending=new Map();
 const from=app.indexOf('const CLK_W ='),to=app.indexOf('function hsubWire()',from);
 assert.ok(from>=0&&to>from);
 let now=Date.parse(start),id=0;
 const nop=()=>{},listen=(name,f)=>{listeners[name]=f};
 const document={hidden:false,addEventListener:listen,getElementById:key=>key==='hclock'?clock:null};
 const sandbox={Date:class extends Date{static now(){return now}},window:{addEventListener:listen},document,
   setTimeout:(fn,delay)=>{pending.set(++id,{fn,delay});return id},clearTimeout:token=>pending.delete(token),
   barPad_:nop,foldLoad_:nop,bgApply_:nop,scWatch_:nop,hdrDupeWire_:nop};
 vm.runInNewContext(app.slice(from,to)+'\nbarWire_();barWire_();',sandbox);
 function timer(){assert.equal(pending.size,1);return [...pending.values()][0]}
 return {read:()=>clock.innerHTML,delay:()=>timer().delay,
   advance(ms){now+=ms;timer().fn()},
   resume(ms){now+=ms;listeners.pageshow();listeners.visibilitychange()}};
}

test('JST header highlights seconds alone at 55–59, minutes and seconds at 00, then clears immediately',()=>{
 const clock=headerClock('2026-12-31T23:59:54.871+09:00');
 assert.ok(compact.includes('#hclock>i>.clock-accent{color:#ff8bc1}'));
 assert.equal(clock.read(),'<b>12/31(木)</b><i>23:59:54</i>');
 for(let s=55;s<60;s++){
   clock.advance(s===55?129:1000);
   assert.equal(clock.read(),'<b>12/31(木)</b><i>23:59:<span class="clock-accent">'+s+'</span></i>');
 }
 clock.advance(1000);
 assert.equal(clock.read(),'<b>1/1(金)</b><i>00:<span class="clock-accent">00:00</span></i>');
 clock.advance(1000);
 assert.equal(clock.read(),'<b>1/1(金)</b><i>00:00:01</i>');
});

test('Header re-aligns with wall-clock seconds after a late frame or a return to the app',()=>{
 const clock=headerClock('2027-01-01T03:08:59.998+09:00');
 assert.equal(clock.delay(),2);
 clock.advance(90);
 assert.match(clock.read(),/>03:<span class="clock-accent">09:00<\/span>/);
 assert.equal(clock.delay(),912);
 clock.resume(59877);
 assert.equal(clock.delay(),35);
 assert.match(clock.read(),/>03:09:<span class="clock-accent">59<\/span>/);
 clock.advance(35);
 assert.match(clock.read(),/>03:<span class="clock-accent">10:00<\/span>/);
 assert.equal(clock.delay(),1000);
});

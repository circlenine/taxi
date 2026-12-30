'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/../web/'+file,'utf8');
const css=read('town-header.css'),html=read('index.html');
const compact=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,'');
test('Single-glyph app header keeps the accessible name, clock, trophy, help and settings controls',()=>{
 const header=html.match(/<header id="hdr">([\s\S]*?)<\/header>/)[1];
 const title=header.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
 assert.match(title[0],/aria-label="TA卍I NOTE"/);
 assert.equal(title[1].replace(/<[^>]*>/g,'').trim(),'卍');
 assert.match(header,/class="xg"/);
 for(const id of ['hFace','hclock','lvChip','acctBox'])assert.equal(header.split('id="'+id+'"').length,2);
 assert.match(header,/data-goto="tro"/);assert.match(header,/data-lead="1"/);
 assert.match(html,/data-t="set"/);
 assert.ok(html.indexOf('town-header.css?')>html.indexOf('cockpit.css?'));
 assert.ok(compact.includes('#app>header#hdr>.hmain>#hFace{display:none!important}'));
 assert.ok(!css.includes('.login-page'));
});
test('The 44px grid keeps the clock independent from the measured logo width and respects both safe insets',()=>{
 assert.ok(compact.includes('grid-template-areas:"logoclocklevelhelp"'));
 assert.ok(compact.includes('grid-template-rows:44px'));
 assert.ok(compact.includes('grid-template-columns:28pxminmax(0,1fr)auto44px'));
 assert.ok(compact.includes('min-width:44px;min-height:44px'));
 assert.ok(compact.includes('#lvChip[hidden]{display:none}'));
 assert.ok(compact.includes('font-variant-numeric:tabular-nums'));
 assert.ok(!compact.includes('var(--clockSize'));
 for(const side of ['left','right'])assert.ok(compact.includes('env(safe-area-inset-'+side));
});

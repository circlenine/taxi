'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const css=require('node:fs').readFileSync(__dirname+'/../web/town.css','utf8')
  .replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ');
function rule(selector) {
  const block=css.split('#tnRace'+selector+'{')[1];
  assert.ok(block,selector);
  return Object.fromEntries(block.split('}')[0].trim().split(';').filter(Boolean).map(p=>p.trim().split(':')));
}
const dims=s=>s.split(' ').map(v=>parseFloat(v));
test('Town uses the game canvas aspect and fits touch controls on phone widths',()=>{
  const panel=rule('>.town-panel'),links=rule(' .tc-links'),actions=rule(' .tc-actions');
  assert.equal(rule(' .tc-screen')['aspect-ratio'],'16/9');
  assert.equal(panel['grid-template-rows'].split(' ')[1],'auto');
  const [title,,hud,radio,nav,tools]=dims(panel['grid-template-rows']);
  const layout=rule(' :is(.tc-links,.tc-actions,.tc-pad,.tc-cast)');
  const [top,side,bottom]=dims(layout.padding);
  assert.equal(links['grid-template-columns'],'repeat(4,minmax(0,1fr))');
  assert.equal(links['grid-template-rows'],'repeat(2,minmax(0,1fr))');
  assert.ok((nav-top-bottom-parseFloat(layout.gap))/2>=44);
  assert.ok(title>=44 && hud>=44 && radio>=44 && tools-parseFloat(actions['padding-top'])-parseFloat(actions['padding-bottom'])>=44);
  const cols=dims(actions['grid-template-columns']),weight=cols.reduce((a,b)=>a+b);
  assert.equal(cols.length,5);
  for(const width of [280,300,350,367,390,420,421,540]){
    const unit=(width-2*side-4*parseFloat(actions.gap))/weight;
    assert.ok(unit*Math.min(...cols)>=44,'action width at '+width);
    assert.ok(unit*cols[2]>=5*Math.min(13,Math.max(11,width*.0312))+4+(width>420?22:0),'街メニュー at '+width);
  }
});
test('Up to five controls including online leave fit the reserved two rows',()=>{
  const pad=rule(' .tc-pad');
  assert.equal(pad['grid-row'],'5/7');
  assert.equal(pad['grid-template-columns'],'repeat(2,minmax(0,1fr))');
  assert.equal(pad['grid-auto-rows'],'minmax(0,1fr)');
  const [top,,bottom]=dims(pad.padding);
  const [,,,,nav,tools]=dims(rule('>.town-panel')['grid-template-rows']);
  assert.ok((nav+tools-top-bottom-2*parseFloat(pad.gap))/3>=44);
  assert.equal(rule(' .tc-pad:is([data-size="3"],[data-size="5"]) button:last-child')['grid-column'],'1/3');
});
test('Town masks mounted slot, clamps the pin and uses a full panel for notes',()=>{
  const host=rule('.town-visible>.tnrx');
  assert.equal(host.opacity,'0');
  assert.equal(host['pointer-events'],'none');
  assert.equal(rule('.town-visible>.tn-cinema-toggle').display,'none');
  assert.equal(rule('.tn-neighborhood.town-visible:not(.tn-cinema-open)').height,'auto');
  assert.equal(rule('.tn-neighborhood:not(.tn-cinema-open)').height,'var(--town-height)');
  assert.equal(rule(' .tc-screen button.tc-pin')['-webkit-line-clamp'],'2');
  const board=rule(' .tc-pop:is([aria-label*="掲示板"],[aria-label*="メモ"])');
  assert.deepEqual([board.width,board.height,rule(' .tc-pop').overflow],['100%','100%','auto']);
  assert.equal(rule(' .tc-join input')['font-size'],'16px');
});
test('The quest shares the announcement row and action warnings are distinct even while selected',()=>{
 const quest=rule(' .town-panel button.tc-quest');
 assert.equal(quest.display,'grid');assert.equal(quest['grid-template-columns'],'32px minmax(0,1fr) max-content');
 assert.ok(dims(quest['grid-template-rows']).reduce((a,b)=>a+b)+1<=45);
 const colors=['water','food','toilet','sweep'].map(k=>rule(' .town-panel [data-need='+k+']')['--need']);
 assert.equal(new Set(colors).size,4);
 assert.match(css,/button\[data-need\].*?\[aria-pressed=true\].*?background:var\(--need\)/);
 assert.match(css,/:has\(\[data-act=happy\]\)/);assert.match(css,/prefers-reduced-motion:no-preference/)
});

test('Expanded town uses safe areas and preserves the same map coordinates in both orientations',()=>{
  const zoom=rule('>.town-panel[data-wide]');
  assert.equal(zoom.position,'fixed');assert.equal(zoom.height,'100dvh');
  for(const edge of ['top','right','bottom','left'])assert.match(css,new RegExp('env\\(safe-area-inset-'+edge));
  assert.equal(rule(' .town-panel[data-wide] .tc-screen canvas')['touch-action'],'pinch-zoom');
  assert.match(css,/grid-area:1\/1\/7\/2/);
  assert.match(css,/tc-heads,.tc-strip,.tc-links,.tc-actions,.tc-pad\)\{grid-column:2/);
  assert.equal(rule(' .tc-screen canvas')['pointer-events'],'auto');
  assert.equal(rule(' .tc-top button.tc-expand').height,'44px');
  assert.equal(rule(' .tc-heads button').height,'44px');
  assert.equal(rule(' .tc-pop button')['min-height'],'44px');
  assert.equal(rule(' .tc-group button')['min-height'],'56px');
  assert.equal(rule(' .tc-hd').position,'sticky');
});
test('Compact landscape leaves three full touch rows and keeps a dedicated thumb bar',()=>{
  const short=css.split('(max-height:327px)')[1];
  const [title,empty,hud,strip,places,actions]=dims(short.match(/grid-template-rows:([^}]+)/)[1]);
  assert.equal(empty,0);
  assert.ok([title,hud,strip,actions].every(n=>n>=44));
  assert.ok((places-3-2)/2>=44);
  assert.ok((places+actions-2*2)/3>=44);
  assert.ok(title+hud+strip+places+actions<=270);
});

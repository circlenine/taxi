'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const css=read('cabinet52.css').replace(/\/\*[\s\S]*?\*\//g,'');
const original=read('prologue.css');
const code=read('prologue.js');
const html=read('index.html');
const rules=[...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].map(([,selectors,body])=>({
  selectors:selectors.split(',').map(s=>s.trim()),body
}));
function value(selector,name){
  const blocks=rules.filter(r=>r.selectors.includes(selector));
  const props=blocks.flatMap(r=>r.body.split(';')).map(p=>p.trim());
  return props.filter(p=>p.startsWith(name+':')).at(-1)?.slice(name.length+1).trim();
}
test('loading, resume, jackpot and finale share the installed cabinet dimensions',()=>{
  for(const base of ['prologue.css','slot.css']){
    assert(html.indexOf(base+'?v=')>=0 && html.indexOf(base+'?v=')<html.indexOf('cabinet52.css?v='));
  }
  assert.equal(value('#tnRace .np','grid-template-rows'),
    'minmax(0,68fr) minmax(0,32fr) var(--tn-cab-rail) var(--tn-cab-dock) var(--tn-cab-note)');
  assert.equal(value('#tnRace .tnrx.tn-slot-host','grid-template-rows'),
    'minmax(0,1fr) var(--tn-cab-dock) var(--tn-cab-note)');
  assert.equal(value('#tnRace .np','--tn-side'),'max(46px,14%)');
  assert.match(read('slot-data.js'),/#machine\{grid-template-columns:minmax\(46px,14%\) minmax\(0,1fr\) minmax\(46px,14%\)/);
  const rails=['rail','dock','note'].map(k=>parseFloat(value('#tnRace','--tn-cab-'+k)));
  assert.deepEqual(rails,[46,50,32]);
  assert.equal(value("#tnRace .np","gap"),"0","dashboard .hot spacing must never enter the cabinet");
  for(const width of [320,360,375,390,414,430,480,780]){
    const total=Math.max(278,Math.min(372,width*.78));
    const visual=total-rails.reduce((a,b)=>a+b);
    const lcd=visual*.68,drums=visual*.32;
    assert(lcd>=102&&drums>=48);
    assert(Math.abs(lcd+drums+rails[0]-(total-rails[1]-rails[2]))<.01);
  }
  for(const {selectors,body} of rules){
    if(selectors.some(sel=>/\.np\.(bonus|rainbow|finale|np-pending|reach|lost)\b/.test(sel))){
      assert.doesNotMatch(body,/grid-template-|grid-area|aspect-ratio/);
    }
  }
  assert.match(original,/\.np \.np-reels span canvas\{[^}]*object-fit:contain/);
});
test('every action stays anchored and a pending award can share the navigation row',()=>{
  const positions={
    'np-scene':'1/1/2/-1','np-reels':'2/2/3/-2','np-mode':'2/1','np-action':'2/-2',
    'np-count':'3/1/4/3','np-count:last-child':'3/3/4/5','np-sound':'3/5/4/-1',
    'np-how':'4/1/5/-1','np-resume':'4/1/5/-1','np-info':'5/1/6/-1'
  };
  for(const [key,area] of Object.entries(positions)){
    assert(code.includes('class="'+key.split(':')[0]+'"'));
    assert.equal(value('#tnRace .np .'+key,'grid-area'),area,key);
  }
  assert(code.indexOf('class="np-resume"')<code.indexOf('class="np-how"'));
  assert.equal(value('#tnRace .np .np-resume','grid-column'),'1/4');
  assert.equal(value('#tnRace .np .np-resume:not([hidden])~.np-how','grid-column'),'4/-1');
  assert.equal(value('#tnRace .np .np-deck','display'),'contents');
  assert.equal(value('#tnRace .np .np-controls','display'),'contents');
});

test('the actual loading rail and saved iframe share every row and column',()=>{
  const frame=read('slot-data.js'),styles=frame.slice(frame.indexOf('const compactStyle='),frame.indexOf('const html='));
  assert.doesNotMatch(styles,/classic\?|63fr|37fr/);
  assert.match(styles,/height:calc\(100dvh - 46px\).*grid-template-rows:minmax\(0,68fr\) minmax\(0,32fr\)/);
  const rail=value('#tnRace .np-unified .np-rail','grid-template-columns');
  assert.equal(rail.split(' ').length,6);
  assert(styles.includes('grid-template-columns:'+rail+'}'));
  assert.match(styles,/#machine\{padding:2px 0 1px\}/);
  assert.equal(value('#tnRace .np-unified .np-reels','margin'),'2px 0 1px');
  assert.equal(value('#tnRace .np-unified .np-dock','grid-template-columns'),'repeat(4,minmax(0,1fr))');
  assert.equal(value('#tnRace .np-unified .np-dock','padding'),'5px');
  assert.equal(value('#tnRace .tnrx.tn-slot-host .tn-slot-nav','padding'),'5px');
  assert.match(frame,/native\?\s*fitClassic\(original\)\.replace\(.+464\/192/);
  assert(html.indexOf('legacy59.js?')>0&&html.indexOf('legacy59.js?')<html.indexOf('slot-data.js?'))
});

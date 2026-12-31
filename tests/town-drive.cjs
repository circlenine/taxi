'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/../web/town-drive.js','utf8');
function game(seed=1,params={}){
 const box={window:{}},calls=[];
 vm.runInNewContext(code,box);
 const g=box.window.TNDriveArcade.create({random:()=>((seed=seed*16807%2147483647)/2147483647),done:r=>calls.push({...r}),...params});
 return Object.assign(g,{calls})
}
test('Town drive only responds in play. Pause freezes and retirement pays nothing once',()=>{
 const g=game();
 g.step(20);g.tap(0,0);g.choose('left');
 assert.equal(g.state().mode,'title');assert.equal(g.state().lane,0);
 g.choose('start');g.tap(1,105);g.tap(0,104);
 assert.equal(g.state().lane,-1);
 g.step(2);assert.ok(g.state().coins>0);
 g.choose('pause');const saved=g.state();
 g.steer(1);g.step(42);g.choose('boost');g.tap(382,142);
 assert.deepEqual(g.state(),saved);
 g.choose('resume');g.steer(1);g.choose('right');g.steer(1);
 assert.equal(g.state().lane,1);
 g.choose('pause');g.choose('exit');g.choose('exit');g.step(50);
 assert.deepEqual(g.calls,[{coins:0,won:false}])
});
test('Even on a slow device a clock jump resolves each row, cones slow the cab, and an idle centre lane misses the goal',()=>{
 for(let seed=1;seed<=10;seed++){
   const a=game(seed),b=game(seed);
   for(const g of [a,b])g.choose('start');
   a.step(55);let slowed=false;
   for(let i=0;i<450;i++){b.step(.1);if(b.state().crash>0)slowed=true}
   assert.ok(slowed);
   assert.equal(a.state().mode,'finish');assert.equal(b.state().seconds,0);
   assert.equal(a.state().coins,b.state().coins);
   assert.ok(a.state().coins<a.state().goal);
   a.choose('exit');assert.equal(a.calls[0].won,false)
 }
});
test('Following the route with lane taps wins at max goal. Boost consumes five charges, result pays once',()=>{
 const g=game(39,{level:100});
 g.choose('start');let sped=false;
 for(let i=0;i<450;i++){
   const s=g.state();
   if(s.next.lane!==s.lane)g.tap(s.next.lane<s.lane?0:383,150);
   if(s.gas===5){
     g.choose('boost');assert.equal(g.state().gas,0);
     assert.ok(g.state().boost>0);sped=true
   }
   g.step(.1)
 }
 assert.ok(sped);assert.equal(g.state().goal,60);
 assert.ok(g.state().coins>60);assert.ok(g.state().combo>70);
 assert.equal(g.calls.length,0);g.choose('exit');g.choose('exit');
 assert.deepEqual(g.calls,[{coins:g.state().coins,won:true}]);
 assert.equal(g.choices().length,0)
});
test('Riverside scenes fit a 384 by 216 surface in every lighting and controller state',()=>{
 for(const hour of [5,12,17,19,23]){
   let saves=0,rects=0;
   const c={save(){saves++},restore(){saves--},fillRect(...args){rects++;assert.ok(args.every(Number.isFinite))},
     createLinearGradient(){return {addColorStop(){}}},fillText(){}};
   const g=game(4,{hour});
   for(const id of ['','start','pause','resume','finish']){
     g.choose(id);
     g.step(id==='finish'?45:2);
     const actions=g.choices();assert.ok(actions.length>0&&actions.length<=4);
     g.draw(c,2100);assert.equal(saves,0)
   }
   assert.ok(rects>3000)
 }
});

test('Start, steering, lane centering, pause and turbo have distinct canvas targets',()=>{
 const g=game();g.tap(192,72);assert.equal(g.state().mode,'play');
 assert.equal(g.choices().find(b=>b.hint).id,'left');
 g.tap(1,112);assert.equal(g.state().lane,-1);
 for(const [x,y] of [[-2,77],[384,144],[146,216],[143,NaN],[8,5],[337,23]])g.tap(x,y);
 assert.equal(g.state().lane,-1);
 g.tap(191,195);assert.equal(g.state().lane,0);g.tap(378,177);assert.equal(g.state().lane,1);
 g.tap(191,22);assert.equal(g.state().mode,'pause');g.tap(192,190);assert.equal(g.state().lane,1);
 g.choose('resume');
 for(let j=0;j<130&&g.state().gas<5;j++){
   const {lane,next}=g.state();g.steer(next.lane-lane);g.step(.1)
 }
 assert.ok(g.choices().find(b=>b.id==='boost').hint);
 const lane=g.state().lane;
 g.tap(324,30);assert.equal(g.state().gas,0);assert.ok(g.state().boost>0);assert.equal(g.state().lane,lane)
});

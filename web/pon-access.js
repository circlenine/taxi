// Runs in verified players. The sixth driver's drawing, captions,
// recordings, inventory and saved colours all come from the installed game.
window.TNPonAccess=function ponAccess(source,name){
 switch(name){
 case 'closet33.js':
   // TN45 predates the sixth wardrobe. Use the same default palette and
   // speaker ID as 040 without changing any owned items or saved looks.
   return source.replace("id!=='p'&&heroOK(id)","heroOK(id)")
     .replace(/(const heroes=\{)(?![^}]*\bp:)/,"$1p:['#26334A','#FCDE99','#212037','#191C33','#FFBE52'],")
     .replace("'a','j','w','f','i'","'a','j','p','w','f','i'");
 case 'game.js':
   if(!source.includes("[...Leads.cast.map(h=>h.id),'p']"))return source;
   return source.replace("[...Leads.cast.map(h=>h.id),'p']","Leads.cast.map(h=>h.id)")
     .replace("本編21話の後、5人の物語を順番に再生","6人で一つの依頼を解決")
     .replace("if(h)chip.style.setProperty","chip.classList.toggle('pon56',h?.id==='p');if(h)chip.style.setProperty");
 case 'cast39.js':
   // One eye centre and angle per exposure, in the original 512px cells.
   return source.replace('const eyes={','const eyes={p:[[270,227,-.08],[270,227,-.08],[270,256,-.07],[280,242,-.18],[297,201,-.13],[311,179,-.1]],');
 case 'avatar33.js':
   // The original head atlas has no P row. Use his own
   // animated face and the in-game drawn version while it decodes.
   return source.replace('const skin={',"const skin={p:['#ecac86','#bd7755','#713637'],")
     .replace('const tailoring={','const tailoring={p:[.96,3],')
     .replace('j:18}[hero]','j:18,p:9}[hero]')
     .replace("function baseColor(h){return {","function baseColor(h){return {p:'#ffbe52',")
     .replace('function sheet(hero){',"function sheet(hero){if(hero==='p')return;")
     .replace("const img=sheet(hero),","if(hero==='p'){root.Actors37?.draw(c,hero,0,0,100,t,{headOnly:true,talk});return [0,0]}\n const img=sheet(hero),")
     .replace("h==='k'||portraits?.available(h)","h==='p'||h==='k'||portraits?.available(h)");
 case 'speakers35.js':
   // The speaker table loads before the routes. Resolve actual recorded
   // takes only after the routes exist, skipping caption-only lines.
   return source.replace('function demo(who){',`function ponTakes(){
 const lines=new Map();
 for(const scene of root.Osaka.story){
  if(scene.hero!=='p')continue;
  const cuts=[scene];
  if(scene.final&&scene.make)cuts.push(scene.make([1,1,1,1,1],scene.defaultRole));
  for(const cut of cuts)for(const unit of cut.units)for(const take of unit.dub){
   if(take.who==='p'&&actor(take.key)==='p')lines.set(take.key,take)
  }
 }
 return [...lines.values()]
}
function demo(who){
 if(who==='p'){
  const take=ponTakes()[0];
  return {key:take?.key||'bg37backp',text:take?.caption||root.Osaka.cast.p}
 }`).replace('Object.freeze({actor,demo})','Object.freeze({actor,demo,ponTakes})');
 case 'drive33.js':
   return source.replace('const thought={',`utterances.p=[];
for(const {key,caption,d} of root.Speakers35.ponTakes()){
 utterances.p.push(key);lines[key]={key,line:caption,d}
}
const thought={`)
     .replace('cue=lines[choices[k%choices.length]]','if(choices.length)cue=lines[choices[k%choices.length]]')
     .replace('function radio(hero,t,view){','thought.p=scenery.slice(0,4);\nfunction radio(hero,t,view){');
 case 'studio35.js':
   return source.replace("'a','j']","'a','j','p']")
     .replace('const tags={',"const tags={p:root.Leads.byId('p').title,")
     .replace('const photo=idx<0?',`const photo=id==='p'?'<i class="pon33"></i>':idx<0?`);
 case 'garage33.js':
   return source.replace("?({d:","?({p:C.get('kagune',9).family,d:")
     .replace(/('<i style="background-position:[^\n]+?)\+h\.name/,
       `(h.id==='p'?'<i class="pon33"></i>':$1)+h.name`);
 case 'game.html':
   return source.replace('</head>',`<style>
 #crew33 i.pon33,#people35 i.pon33{background:#14172a url("@@cast39/p.webp@@") 4% 1%/366% auto no-repeat}
 body.inRoom33 :is(#crew33,#people35) button{min-width:0;padding-inline:0;white-space:nowrap}
 @media(max-width:540px){
  body.inRoom33 :is(#crew33,#people35) button{flex-direction:column;font-size:clamp(9px,2.75vw,13px);gap:3px}
  body.inRoom33 :is(#crew33,#people35) :is(i,canvas){max-width:88%}
 }
</style></head>`);
 default:return source
 }
};

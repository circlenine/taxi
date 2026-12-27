// Serialized into the isolated player after 040 verification. All coordinates
// refer to the installed cels. No portraits, replacement frames or save data.
window.TNFitKaito=function fitKaito(source,name){
 switch(name){
 case 'cast39.js':
   // The full portraits are already painted in one piece. Only trim the
   // original shirt where an animated jacket sits under the jaw. Speaking,
   // blinking and smiling share a contour. Shouting and gold need their own.
   if(!source.includes('[266,208,275,-.27]'))return source;
   return source
     .replace(/(const neckline=\{\s*k:\{)[\s\S]*?(?=\n \},)/,`$1
  normal:[512,278,399,278,340,342,306,373,298,377,287,378,270,376,250,370,235,362,200,339,177,318,151,287,131,309,0,309],
  4:[512,278,403,278,349,321,308,376,299,385,290,390,275,391,258,388,242,380,218,360,179,320,151,287,131,309,0,309],
  5:[512,278,399,278,353,352,334,376,321,380,308,380,287,376,264,365,231,343,204,319,180,286,155,309,0,313]`)
     // Shared by the face, eyewear and mouth cover. Keep one uniform scale.
     .replace('[277,204,280,-.19]:[266,208,275,-.27]', '[278,208,291,-.16]:[267,210,284,-.21]');
 case 'avatar33.js':
   // The wardrobe, studio, windshield and custom dialogue suits share this
   // mannequin. Narrow the shoulders and raise the collar in its own space.
   if(!source.includes('k:[1,0],a:'))return source;
   return source.replace('k:[1,0],a:', 'k:[.892,-3],a:')
     .replace('c.translate(2.6,-.7);c.rotate(lean)', 'c.translate(.45,.8);c.rotate(lean*.5)')
     .replace('=skin[hero],formal=',`=hero==='k'&&visible?[
    '#ffc99c45',
    g(-28,66,32,47,'#ffcda2','#d8916b','#b96f4a','#803827','#723625'),
    g(-28,30,8,76,'#32160eae','#451711ae','#6f332456','#ab613600')
   ]:skin[hero],formal=`);
 case 'kaito-driver.js':
   // Keep the individual steering poses, hands and wheel. The animated head
   // and accessories move together above the fixed 60-unit collar.
   if(!source.includes('registered?size:70;'))return source;
   return source.replace('registered?size:70;', 'registered?size:66;')
     .replace('eye+(registered?0:3)', 'eye+(registered?0:4)')
     .replace('c.fillStyle=skin;c.fill();',`if(skin[0]==='#'&&!root.KaitoPhoto?.face?.()){
   const light=c.createLinearGradient(-31,-5,28,-14);
   light.addColorStop(0,'#ffbd91');light.addColorStop(.48,skin);light.addColorStop(1,'#843e30');
   skin=light
 }
 c.fillStyle=skin;c.fill();`)
     .replace('#210e22bb','#341a2568').replace('#60353972','#71363231')
     .replace('#34142577','#34142520').replace('#ffc59580','#ffc59525');
 case 'gold37.js':
   // Leave room for both shoulders above the radio captions. Track the
   // shout and both mouth-cover paths with the same camera change.
   return source.replace("actor(c,'k',394,h*.5,s,t,", "actor(c,'k',384,h*.407,s*.86,t,")
     .replaceAll('440,h*.45,s*1.14,t,','425,h*.423,s*.9,t,')
     .replace('440,h*.45+s*.35,s*1.13', '425,h*.423+s*.29,s*.9');
 case 'combat23.js':
   // Offsets in the 512 × 256 action frame, following the twelve collars.
   return source.replace('b*(crouch?1.06:1.12)', 'b*(crouch?1.03:1.08)')
     .replace('(face?0:3)-b*(crouch?', '(face?0:[8,8,8,8,7,4,4,4,6,5,9,6][f])-b*(crouch?');
 // The shortest LCD is 1200 × 290. Move the whole shot up less when
 // cropping it, so the hair stays in frame even in the hardest turn.
 case 'photography.js':
   return source.replace('70:.20,71:.22,72:.20', '70:.13,71:.09,72:.05');
 case 'venue27.js':
   return source.replace("key==='70'||key==='71'?.27:.35", "key==='70'?.17:key==='71'?.12:.35");
 case 'sheets.js':
   return source.replace('y=(th-sh)*.45;', 'y=Math.min((th-sh)*.45,th*({70:.05,71:.033,72:.018}[id]??1));');
 case 'screen23.js':
   return source.replace("b.clash==='kw'?.09:.46", "b.clash==='kw'?.06:.46");
 default:return source
 }
};

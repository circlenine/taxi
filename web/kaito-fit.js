// Serialized into the isolated player after package verification. All coordinates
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
 case 'avatar33.js':{
   // The wardrobe, studio, windshield and custom dialogue suits share this
   // mannequin. Lower the collar to leave a neck between lapels and jaw.
   const later=source.includes('k:[.835,-2],a:');
   if(!source.includes('k:[1,0],a:')&&!later)return source;
   // The newer seated study has cooler reflected light under the jaw.
   const light="g(-28,66,32,47,'#ffcda2','#d8916b','#b96f4a','#803827','#723625')";
   const collar=later?"root.KaitoDriver?.cabinPlate?g(-28,66,32,47,'#e7b391','#ad7862','#985d4b','#693b2d','#603026'):"+light:light;
   return source.replace(/k:\[(?:1,0|\.835,-2)\],a:/, 'k:[.858,4],a:')
     .replace('c.translate(2.6,-.7);c.rotate(lean)', 'c.translate(.45,.8);c.rotate(lean*.5)')
     .replace('=skin[hero],formal=',`=hero==='k'&&visible?[
    '#ffc99c45',
    ${collar},
    g(-28,30,8,76,'#32160eae','#451711ae','#6f332456','#ab613600')
   ]:skin[hero],formal=`);
 }
 case 'actors37.js':
   // A registered face or a still-loading atlas bypasses Cast39. Match the
   // jacket to the wardrobe in that path too, never scale the face with it.
   return source.replace('if(!opts.headOnly)clothes(b,o);',`if(!opts.headOnly){
    if(id==='k'){c.save();c.translate(0,4);c.scale(.858,1);clothes(b,o);c.restore()}
    else clothes(b,o)
   }`);
 case 'kaito-driver.js':
   // Keep the individual steering poses, hands and wheel. The animated head
   // and accessories move together above the fixed 60-unit collar.
   if(!/registered\?size:(?:70|62);/.test(source))return source;
   // TN46's 247 px registration already enlarges the driver's head. Its
   // one-piece cabin stays intact. Size only the live outfit and face paths.
   return source.replace(/registered\?size:(?:70|62);/,source.includes('function cabinPlate(')
       ?'registered?size*1.1:day?64:66;':'registered?size*1.1:day?70:72;')
     .replace(/eye\+\(registered\?0:[35]\)/, 'eye+(day?5:2)')
     .replace('fh=66*image.height/image.width;', 'fh=72*image.height/image.width;')
     .replace('image,-33,-fh*.54,66,fh','image,-36,-fh*.54,72,fh')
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
   return source.replace(/actor\(c,'k',394,h\*\.5,s(?:\*\.93)?,t,/, "actor(c,'k',384,h*.407,s*.86,t,")
     .replace("cabinPlate?.(c,'70',796,h,t,suit)", "cabinPlate?.(c,'70',768,h*.93,t,suit)")
     .replaceAll('440,h*.45,s*1.14,t,','425,h*.423,s*.9,t,')
     .replace('440,h*.45+s*.35,s*1.13', '425,h*.423+s*.29,s*.9')
     .replace('x=579,y=h*.504,s=min(301,h*.449)',"x=579,y=h*(id==='k'?.428:.504),s=min(301,h*(id==='k'?.404:.449))")
     .replace('w=min(301,h*.449)*1.15','w=min(301,h*.404)*1.15')
     .replaceAll('579,h*.504','579,h*.428')
     .replace('341,h*.48,min(278,h*.469)',"341,h*(id==='k'?.421:.48),min(278,h*(id==='k'?.425:.469))")
     .replace('actors[id],w*.5,h*.55,min(w*.54,h*.62)',"actors[id],w*.5,h*(actors[id]==='k'?.478:.55),min(w*.54,h*(actors[id]==='k'?.508:.62))");
 case 'curb34.js':
   // The original close shot placed both the hair and collar outside the
   // short gate. Keep a distinct push in without losing the silhouette.
   return source.replace('const s=max(W/1490,h/(close?275:447))*(close?1.08:1)',
     "const s=(q.look?.hero==='k'?h/(close?378:457):max(W/1490,h/(close?275:447))*(close?1.08:1))")
     .replace('h*.43-(close?434:451)*s',"h*(q.look?.hero==='k'?.458:.43)-(close?434:451)*s");
 case 'mirror36.js':
   // The landscape option card scales the street and the rain separately.
   return source.replace('const s=max(.91,h/381);',"const s=look?.hero==='k'?h/414:max(.91,h/381);")
   .replace('if(!i){root.Avatar33.draw(c,look,601,201,225,t,{power:.01})}',`if(!i){
    c.save();
    if(look?.hero==='k'&&w>0){c.translate(601,0);c.scale(1200*h/(410*w),1);c.translate(-601,0)}
    root.Avatar33.draw(c,look,601,201,225,t,{power:.01});c.restore()
   }`);
 case 'combat23.js':
   // Offsets in the 512 × 256 action frame, following the twelve collars.
   return source.replace('face?b:b*(crouch?1.06:1.12)', 'b*(crouch?1.03:f<2?1.185:f<4?1.15:1.09)')
     .replace('(face?0:3)-b*(crouch?', '[-4,-4,-4,-4,-2,0,0,0,1,0,0,1][f]-b*(crouch?')
     .replace('h=b*face.height/face.width','h=headSize*face.height/face.width')
     .replace('face,-b*.5,-h*.52,b,h','face,-headSize*.5,-h*.52,headSize,h')
     .replace('c.scale(scale,scale);\n c.drawImage(image,(n%cols)',`c.scale(scale,scale);
 if(id==='k'){
   // Keep every exposure on the same gate. Use the top of the moving
   // background for the extra headroom, above the original action.
   const cap=root.Movie33?.find('k')?.hat;
   const gap=[22,37,42,39,39,39,46,22,49,45,54,33,51][cap]||22;
   c.drawImage(image,(n%cols)*fw+2,floor(n/cols)*fh+1,fw-4,3,0,0,512,gap+1);
   const sky=c.createLinearGradient(0,0,0,gap);
   sky.addColorStop(0,'#030919ff');sky.addColorStop(.65,'#030919bb');sky.addColorStop(1,'#03091900');
   c.fillStyle=sky;c.fillRect(0,0,512,gap);c.translate(0,gap)
 }
 c.drawImage(image,(n%cols)`);
 // Even at 1200 × 290, keep the collar and wheel in the shot. Extend only
 // the outside windows, using the same live exposure on each side.
 case 'photography.js':
   if(!source.includes('70:.20,71:.22,72:.20'))return source;
   return source.replace('70:.20,71:.22,72:.20', '70:.06,71:.03,72:.02')
     .replace('const span=max(1200,h*sw/sh),high=span*sh/sw;',`const cabin=k==='70'||k==='71'||k==='72';
 const cap=cabin&&root.Movie33?.find('k')?.hat;
 const extra=cap?([0,22,28,24,23,27,32,0,41,35,48,22,36][cap]||0)/182:0;
 const span=cabin?min(max(1200,h*sw/sh),h*1.105*sw/sh/(1+extra)):max(1200,h*sw/sh),high=span*sh/sw;`)
     .replace('const y=(h-high)*aim;', 'const y=(h-high-high*extra)*aim+high*extra;')
     .replace('c.drawImage(im,sx,sy,sw,sh,0,0,span,high);',`c.drawImage(im,sx,sy,sw,sh,0,0,span,high);
 if(cabin&&span<1200){
   const inset=(1200-span)/2,edge=span*.126,strip=sw*.014;
   c.drawImage(im,sx,sy,strip,sh,-inset,0,inset+1,high);
   c.drawImage(im,sx+sw-strip,sy,strip,sh,span-1,0,inset+1,high);
   for(const side of [0,1]){
     const x=side?span+inset:-inset,end=side?span-edge:edge;
     const tint=c.createLinearGradient(x,0,end,0);
     tint.addColorStop(0,'#050515e8');tint.addColorStop(inset/(inset+edge),'#080b20bb');tint.addColorStop(1,'#08092400');
     c.fillStyle=tint;c.fillRect(min(x,end),0,inset+edge,high)
   }
 }
 if(extra){
   const roof=c.createLinearGradient(0,-y,0,high*.066);
   roof.addColorStop(0,'#060611');roof.addColorStop(y/(y+high*.066),'#101323');roof.addColorStop(1,'#10132300');
   c.fillStyle=roof;c.fillRect((span-1200)/2,-y,1200,y+high*.066)
 }`);
 case 'venue27.js':
   return source.replace("key==='70'||key==='71'?.27:.35", "key==='70'?.06:key==='71'?.03:key==='72'?.02:.35");
 case 'sheets.js':
   return source.replace('y=(th-sh)*.45;', 'y=Math.min((th-sh)*.45,th*({70:.035,71:.018,72:.018}[id]??1));');
 case 'screen23.js':
   return source.replace("b.clash==='kw'?.09:.46", "b.clash==='kw'?.06:.46");
 default:return source
 }
};

// Serialized into the isolated player after package verification. All coordinates
// refer to the installed cels. No portraits, replacement frames or save data.
window.TNFitKaito=function fitKaito(source,name){
 // This runs inside the verified film. Exposures share the same 424×184
 // framing in both portrait sets. Mask the *foreground* of each exposure:
 // the grip, reaching fingers and wheel remain the original moving artwork.
 function seated(c,id,q,w,h,face,time=q*2.2,talking=false){
   if(!films[id]||!(w>0&&h>0))return;
   const i=Math.round(Math.max(0,Math.min(1,q))*7),turn=id==='71',day=id==='72';
   const art=root.Cast39,A=root.Avatar33;
   const look=(face===undefined&&root.Movie33?.find('k'))||root.Closet33.look({},'k');
   const photo=face===undefined?root.KaitoPhoto?.face?.():face;
   const wardrobe=!!(look.coat||look.colors?.coat!==root.Closet33.look({},'k').colors.coat);
   // Upper edge of each glove, in front of the coat. The hand lifts clear
   // of the rim on the dawn take. The steering arc moves with the camera.
   const left=turn?[144,134,117,81,88,128,144,161][i]:
     day?143:[78,110,138,149,145,144,144,144][i];
   const right=turn?[286,280,268,255,264,286,310,360][i]:
     day?[290,291,325,327,327,327,327,327][i]:[346,346,319,274,277,282,282,282][i];
   const arc=turn?[165,163,158,157,158,164,164,164][i]:day?159:166;
   const cx=turn?[212,211,245,270,257,215,188,158][i]:212;
   const rim=x=>arc+.00215*(x-cx)**2;
   const lh=turn?[148,160,175,185,185,164,148,140][i]:
     day?146:[188,164,137,124,142,146,146,146][i];
   const rh=turn?[149,140,123,115,121,139,161,184][i]:
     day?[147,124,98,78,57,55,55,55][i]:[187,187,170,136,147,149,149,149][i];
   c.save();c.beginPath();c.rect(0,-h*.5,w,h*1.5);c.clip();
   const scale=Math.min(w/424,h/184);
   c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-212,-92);
   c.beginPath();c.moveTo(0,-80);c.lineTo(0,lh);
   c.lineTo(left-25,lh);c.quadraticCurveTo(left,lh,left,rim(left));
   c.quadraticCurveTo((left+right)/2,2*rim((left+right)/2)-(rim(left)+rim(right))/2,right,rim(right));
   if(day&&i>=2){
     // Trace the raised thumb back to the cuff. A rectangular cut here
     // exposes the old shoulder between the glove and the headrest.
     const grip=[,,[298,121,155],[298,112,150],[300,100,147],
       [299,94,140],[299,86,132],[299,86,132]][i];
     const [x,y,fingers]=grip;
     c.lineTo(right,fingers+4);
     c.bezierCurveTo(x+3,fingers-4,x-3,y+17,x,y);
     c.quadraticCurveTo(301,y-9,320,rh);
   }else c.quadraticCurveTo(right,rh,right+20,rh);
   c.lineTo(424,rh);c.lineTo(424,-80);c.closePath();c.clip();
   function tint(x,y,xx,yy,...colors){
     const g=c.createLinearGradient(x,y,xx,yy);
     colors.forEach((v,n)=>g.addColorStop(n/(colors.length-1),v));return g
   }
   const edge=day?'#ffdb94':turn?'#ffaf89':'#6b9dff';
   const ink='#0a0915';
   const paint=(p,color,line,width=1)=>{
     const path=new Path2D(p);
     if(color){c.fillStyle=color;c.fill(path)}
     if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(path)}
   };
   // Continue the seat behind the slimmer shoulders. Do not paint a second
   // jacket on top of the old uniform, even for a custom coat.
   const seat=turn?
     'M52 193 Q68 136 85 117 Q98 98 161 98 Q178 91 214 92 L270 90 Q322 85 340 112 L379 190Z':
     'M54 193 Q69 138 84 119 Q90 108 115 108 L151 107 Q165 96 190 96 H257 Q274 98 280 106 Q341 105 350 130 L373 190Z';
   paint(seat,tint(72,104,350,108,'#181623','#0b0d18','#101220','#080917','#1c1e29'),ink,1.1);
   paint(turn?'M62 177 Q83 105 115 105 L155 102 M257 94 Q322 86 337 115 L356 150':
     'M60 178 Q78 127 94 116 Q101 111 128 111 L156 109 M264 109 L319 111 Q343 111 357 158',null,edge+'72',1.4);
   paint('M66 181 Q79 136 96 120 Q108 115 148 115 M295 116 L318 117 Q332 119 354 170',null,edge+'33',1);
   const px=turn?[212,205,192,180,187,211,230,245][i]:212;
   const roll=turn?[0,-.04,-.106,-.153,-.13,.016,.102,.158][i]:day?-.034*Math.sin(q*Math.PI):.016*Math.sin(q*6.28);
   const cy=(turn?79:77)+Math.sin(time*2.3)*.66;
   const recent=art?.fileFor?.('k')==='cast39/k45.webp';
   const painted=!photo&&!wardrobe&&art?.available('k');
   const width=painted?(recent?81:86):recent?78:84;
   const tone=wardrobe&&/^#[0-9a-f]{6}$/i.test(look.colors?.coat)?look.colors.coat:'#1c2540';
   // Link sleeve roots to the tilted shoulders and wrists to the gloves.
   // The wrist leads into a turn; the torso follows, with much less roll.
   function sleeve(sign){
     const sx=px+sign*53,sy=cy+54+roll*sign*53;
     const wrist=sign<0?turn?[84,87,96,96,96,89,94,111][i]:91:
       turn?[339,330,321,312,321,324,333,329][i]:331;
     const reach=(wrist-sx)*sign;
     const lift=sign<0?0:turn?[0,3,8,11,8,1,0,0][i]:day&&i>1?6:0;
     const joint=Math.max(16,Math.min(reach-12,34)),bend=joint+9;
     c.save();c.translate(sx,sy);c.scale(sign,1);
     const cut='M-42 -9 Q-19 -4 4 0 Q'+joint+' -4 '+bend+' '+(17-lift)+
       ' Q'+(reach+11)+' '+(26-lift)+' '+(reach+24)+' 62 L-68 76 Z';
     paint(cut,tint(19,0,35,45,ink,tone,ink,tone),ink,1.6);
     c.clip(new Path2D(cut));
     paint('M2 1 Q'+joint+' -2 '+bend+' '+(18-lift)+' L'+(bend+4)+' 24 Q29 5 2 1Z',edge+'65');
     paint('M19 2 Q31 7 37 27 Q27 18 24 43 L6 64 Q27 20 19 2Z','#05051b8a');
     paint('M28 25 Q43 6 69 26 Q53 17 35 27 L48 23 Q35 28 24 43Z',edge+'40');
     paint('M35 28 Q53 19 76 36 Q58 28 35 33 L43 30Z',ink+'ac');
     paint('M17 1 Q26 10 24 24 M27 31 Q40 11 61 22',null,edge+'57',.85);
     c.restore()
   }
   sleeve(-1);sleeve(1);
   c.save();c.translate(px,cy);c.rotate(roll);
   if(painted){
     // Use the full original cel, including the *painted* neck and lapels.
     // Both art sets share the same viewport, with their own eye marks.
     const opts={fixed:true,talk:talking};
     c.translate(recent?1:7,0);c.rotate(recent?-.025:-.117);
     art.draw(c,'k',0,0,width,time,opts);
     if(look.hat||look.eyes||look.mask)art.gear(c,look,0,0,width,time,opts)
   }else{
     // A registered portrait stays local. Share the wardrobe's entire
     // uniform and its collar, rather than cropping it to a square patch.
     A.outfit(c,look,0,0,width,true);
     if(photo){
       const im=lighting(photo,id).image,fh=width*im.height/im.width;
       c.drawImage(im,-width/2,-fh*.54,width,fh)
     }else{
       c.save();c.scale(width/100,width/100);actor(c,time,{talk:talking,day,corner:turn});c.restore()
     }
     wear(c,look,width,time,{talk:talking},photo)
   }
   c.restore();
   // A diagonal safety belt in front of the lapel and behind both hands.
   const belt=px-32;
   paint('M98 116 L115 111 Q'+(belt-18)+' 139 '+(belt+50)+' 191 H'+(belt+24)+' Q'+(belt-26)+' 144 98 116Z',
     tint(112,116,101,137,'#373548','#222335','#12131f','#29283b'), '#090815',1);
   paint('M115 113 Q'+(belt-18)+' 139 '+(belt+48)+' 190',null,'#aaa0b961',.88);
   const wash=tint(100,80,342,109,edge+'21','#140d2900',day?'#ffcb7d18':turn?'#f8442418':'#5f65db18');
   c.fillStyle=wash;c.fillRect(52,0,320,186);
   c.restore()
 }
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
   const collar=later?"root.Cast39?.fileFor?.('k')==='cast39/k45.webp'?g(-28,66,32,47,'#e7b391','#ad7862','#985d4b','#693b2d','#603026'):"+light:light;
   return source.replace(/k:\[(?:1,0|\.835,-2)\],a:/, 'k:[.858,4],a:')
     .replace('const portraits=root.Cast39;',`const portraits=root.Cast39;
 // The same speaking, resting and blinking cels used in the film. Keep
 // the original jaw, collar and shirt together in every standard look.
 if(portraits?.available(h)&&!look.coat&&
    look.colors?.coat===root.Closet33.look({},h).colors.coat&&
    !(h==='k'&&root.KaitoPhoto?.face?.())){
   // Continue the sleeves below the soft edge of the original close-up
   // where the moving wheel exposes the bottom of the portrait.
   const {p,l,g}=graph(c),fabric=color(look,'coat');
   const extent=span*103;
   p('M-38 62 L-85 84 Q-'+extent+' 90 -'+(extent+15)+' 152 L-135 201 H135 L'+(extent+15)+' 152 Q'+extent+' 90 85 84 L38 62Z',
     g(-119,81,118,121,ink,fabric,ink,fabric,ink),'#0c101e',1.7);
   l('M-82 87 Q-100 97 -105 121 M81 86 Q97 94 105 120','#cadaeb40',1.3);
   const opt={talk};
   if(h==='k'&&portraits.fileFor(h)==='cast39/k40.webp'){c.translate(6,0);c.rotate(-.105)}
   portraits.draw(c,h,0,0,100,time,opt);
   if(look.hat||look.eyes||look.mask)portraits.gear(c,look,0,0,100,time,opt);
   c.restore();return
 }`)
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
   if(source.includes('function draw(c,id,q,w,h,face,time=q*2.2,talking=false){')){
     return source.replace(/function draw\(c,id,q,w,h,face,time=q\*2\.2,talking=false\)\{[\s\S]*?\n\}/,
       ()=>seated.toString()+'\nconst draw=seated;')
   }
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

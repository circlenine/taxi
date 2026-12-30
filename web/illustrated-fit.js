// Runs inside the isolated 040 player, after verification and before boot.
// Only presentation scripts are patched. The installed art, saves and the
// standard player's sources are never replaced or written back.
window.TNIllustratedFit=async function illustratedFit(files,fitKaito){
 'use strict';
 // Match the inked motion cels. Work on each square independently so the
 // edges of the next pose cannot bleed through. A coarse colour field
 // suppresses skin texture but ink follows the original eyes and jaw.
 // Keep the same 512-unit registration for the matte and all accessories.
 function inkCels(c,im){
   const tile=document.createElement('canvas'),wash=document.createElement('canvas');
   const side=320,small=69;
   tile.width=tile.height=side;wash.width=wash.height=small;
   const pen=tile.getContext('2d',{willReadFrequently:true});
   const brush=wash.getContext('2d',{willReadFrequently:true});
   if(!pen||!brush)throw Error('canvas');
   pen.imageSmoothingQuality=brush.imageSmoothingQuality='high';
   const brightness=new Uint8ClampedArray(side*side);
   let readable=true;
   for(let frame=0;frame<6;frame++){
     const x=frame%3*512,y=Math.floor(frame/3)*512;
     pen.globalCompositeOperation='copy';
     pen.drawImage(im,x,y,512,512,0,0,side,side);
     let cel,soft;
     if(readable)try{cel=pen.getImageData(0,0,side,side)}catch{readable=false}
     brush.globalCompositeOperation='copy';
     brush.drawImage(tile,0,0,small,small);
     pen.drawImage(wash,0,0,side,side);
     if(readable)try{soft=pen.getImageData(0,0,side,side).data}catch{readable=false}
     if(!readable){
       // Privacy mode may forbid reading pixels. Invert the difference
       // between the two scales to obtain ink strokes on a white ground.
       // Composite the strokes over the wash and restore the original
       // silhouette. No bitmap export or retries on a blocked API.
       pen.globalCompositeOperation='difference';
       pen.drawImage(im,x,y,512,512,0,0,side,side);
       pen.fillStyle='#fff';pen.fillRect(0,0,side,side);
       c.save();c.beginPath();c.rect(x,y,512,512);c.clip();
       c.globalCompositeOperation='soft-light';c.globalAlpha=.5;
       c.drawImage(wash,x,y,512,512);c.globalAlpha=1;
       c.globalCompositeOperation='multiply';c.drawImage(tile,x,y,512,512);
       c.globalCompositeOperation='destination-in';
       c.drawImage(im,x,y,512,512,x,y,512,512);c.restore();
       continue
     }
     const px=cel.data;
     for(let i=0;i<px.length;i+=4)brightness[i>>2]=(px[i]+2*px[i+1]+px[i+2])/4;
     for(let i=0;i<px.length;i+=4){
       if(px[i+3]<8)continue;
       const k=i>>2,mean=brightness[k],v=brightness;
       const l=k<=side||k>=v.length-side-1?mean:(mean*2+v[k-1]+v[k+1]+v[k-side]+v[k+side]+
         v[k-side-1]+v[k+side+1]+v[k+side-1]+v[k-side+1])*.1;
       const avg=(soft[i]+2*soft[i+1]+soft[i+2])/4;
       const detail=l-avg,edge=Math.min(1,Math.max(0,(-detail-8)/23));
       const value=avg+detail*(Math.abs(detail)>16?.74:.09);
       const shade=Math.round((value-4)/29)*29+4;
       const light=value*.44+shade*.61;
       const r=(px[i]+soft[i]-mean-avg)*.5;
       const b=(px[i+2]+soft[i+2]-mean-avg)*.5;
       const weight=(1-edge)*Math.min(1,value/39);
       px[i]=22+(light+1.12*r-18)*weight;
       px[i+1]=14+(light-.56*(r+b)-17)*weight;
       px[i+2]=33+(light+1.12*b-30)*weight;
     }
     pen.putImageData(cel,0,0);
     c.clearRect(x,y,512,512);c.drawImage(tile,x,y,512,512)
   }
   tile.width=wash.width=0
 }
 function prepare(code,name){
   const adapted=fitKaito?fitKaito(code,name):code;
   if(name==='cast39.js'){
     // A restored 045/046 may include newer portraits under 040 filenames.
     // Preserve every hand-inked cel. Sizes only distinguish variants here,
     // after the package itself has passed the parent's integrity checks.
     const native={d:510046,s:524430,a:457782,j:366600};
     const tone='k'+Object.keys(native).filter(id=>{
       const sheet=files.get('cast39/'+id+'.webp');
       return sheet&&sheet.size!==native[id]
     }).join('');
     return adapted.replace('function matte(im){',inkCels.toString()+'\nfunction matte(im,id){')
       .replace('if(!c)return im;', "if(!c)throw Error('canvas');")
       .replace('c.drawImage(im,0,0);',"c.drawImage(im,0,0);if('"+tone+"'.includes(id))inkCels(c,im);")
       .replace(/entry\.art=im;\s*try\{entry\.art=matte\(im\)\}catch\{\}/,
         'try{entry.art=matte(im,id)}catch{im.onerror();return}')
       .replace('return [251,215,247,-.049]', 'return [252,215,256,-.11]')
   }
   switch(name){
   case 'avatar33.js':
     // Keep the uniform, tie, slim shoulders and collar from the illustrated
     // driver on the default outfit too. A suit change only changes clothing.
     return adapted.replace('if(portraits?.available(h)&&!look.coat&&',
         "if(h!=='k'&&portraits?.available(h)&&!look.coat&&")
       .replace("if(h!=='k'&&!portraits?.available(h))","if(!portraits?.available(h))")
       .replace("if(h!=='k'&&portraits?.available(h)){","if(portraits?.available(h)){")
       .replace("function warm(){sheet('d');sheet('j')}","function warm(){sheet('d');sheet('j');root.Cast39?.warm('k')}")
       .replace('k:[.858,4]', 'k:[.835,3]')
       .replace('g(-15,103,18,103,deep,v,hot,low,ink)',
         "hero==='k'&&!id?g(-15,103,18,103,'#03354c','#108e96','#58e7ed','#127286',ink):$&");
   case 'kaito-driver.js':
     // Preserve the hand, wheel and seat occlusion from fitKaito; always
     // animate the uniform underneath the same registered illustrated head.
     return adapted.replace("const painted=!photo&&!wardrobe&&art?.available('k');",
       'const painted=false;')
       .replace('const width=painted?(recent?81:86):recent?78:84;', 'const width=83;');
   case 'gold37.js':
     return adapted.replace('const look=extra.look||(root.Movie33?.find(id)),',
       "const look=extra.look||root.Movie33?.find(id)||(id==='k'&&root.Closet33.look({},id)),")
       .replace('function custom(look,id){',"function custom(look,id){if(id==='k')return true;");
   case 'movie33.js':
     return adapted.replace("const look=find(id)||(id==='k'&&driverLook)",
       "const look=find(id)||(id==='k'&&driverLook)||(['d','s','a','j'].includes(id)&&C.look({},id))");
   case 'combat23.js':
     // Leave the crouched landings alone. In the two front-facing poses
     // the original shoulder span requires extra headroom above the hair.
     return adapted.replace('f<2?1.185:f<4?1.15:1.09', 'f<2?1.25:f<4?1.18:1.09')
       .replace('const gap=[22,37,42,39,39,39,46,22,49,45,54,33,51][cap]||22;',
         'const gap=([22,37,42,39,39,39,46,22,49,45,54,33,51][cap]||22)+7;');
   case 'screen23.js':
   case 'glass24.js':
     // Invalidate early reel renders as each actor finishes decoding.
     return adapted.replace("const finished=n!==3||!!photo||!!root.Cast39?.available('k');",
       "const finished=!!root.Cast39?.available(root.Night23?.faces?.[n]);");
   default:return adapted
   }
 }
 const names=['cast39','avatar33','kaito-driver','actors37','gold37','movie33',
   'curb34','mirror36','combat23','photography','venue27','sheets','screen23','glass24'];
 const mark='\n/* TN-illustrated-fit-1 */';
 await Promise.all(names.map(async id=>{
   const name=id+'.js',file=files.get(name);
   if(!file)return;
   const source=await file.text();
   if(source.endsWith(mark))return;
   const next=prepare(source,name);
   if(source!==next)files.set(name,new Blob([next,mark],{type:file.type}))
 }))
};

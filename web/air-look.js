// Render the selected member's moving take in-session. No image imports,
// exports, network calls or persistent frames. Coordinates in the 264x218 take.
(function(w){
 'use strict';
 const W=264,H=218;
 // temple edges, tip of each side lock, warm highlight, mouth half-width, smile lift
 const fits=[
  [77,193,210,203,'#693e2e',17,5.3], [84,189,187,195,'#392736',14,3.8],
  [84,199,194,217,'#5c392a',17,5.3], [79,196,203,185,'#50313b',18,3.4],
  [81,187,205,216,'#4a3031',16,3.8], [83,208,198,215,'#442c39',17,5.4],
  [77,191,174,209,'#55322a',15,5.2]
 ];
 function lock(ctx,id,y){
   const [l,r,h1,h2,tint]=fits[id];
   let seed=6709+id*179;
   function rand(){seed=seed*16807%2147483647;return seed/2147483647}
   for(const side of [-1,1]){
     const end=side<0?h1:h2, length=end-y;
     ctx.save();ctx.translate(side<0?l:r,y);ctx.scale(side,1);
     // Fade in at the existing part or under the cap, with a curved silhouette.
     const hat=id===4,top=hat?-19:-Math.min(79,y-10);
     const sweep=[8,2,10,5,3,7,6][id]*(side===1?1:-.53);
     const start=hat?1:-35+side*5;
     const shade=['#1a1111','#1c1315','#22181a','#110e13','#261819',tint];
     for(const color of shade){
       const gradient=ctx.createLinearGradient(0,top,0,length+10);
       gradient.addColorStop(0,color+'00');
       gradient.addColorStop(hat ? .16 : .38,color+'dd');
       gradient.addColorStop(.84,color+'fa');gradient.addColorStop(1,color+'00');
       ctx.strokeStyle=gradient;
       for(let i=0;i<(color===tint?35:62);i++){
         const t=rand(),x=28*t-10;
         ctx.lineWidth=.37+rand()*(color===tint ? .78 : 1.52);
         ctx.globalAlpha=(.28+rand()*.58)*(color===tint ? .72 : 1);
         const crown=start+(t-.5)*13, root=top+rand()*10;
         const mid=x*.94+(side<0?1:2),tip=length+13-(t<.25?11:0)-rand()*22;
         const wave=sweep*1.5+rand()*6+(id===6&&side<0?10:0);
         ctx.beginPath();ctx.moveTo(crown,root);
         ctx.bezierCurveTo(hat?x*.62:mid-6,top+(hat?2:14),mid,top*.36,mid,3);
         ctx.bezierCurveTo(mid-2,length*.42,x-wave*.4,length*.72,x+wave,tip);
         ctx.stroke();
       }
     }
     ctx.restore();
   }
 }
 const clamp=x=>Math.min(1,Math.max(0,x));
 function paint(src,id,mode,mx,my,ex,ey){
   const ink=mode==='ink',alt=mode==='alt';
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(src,0,0);
   const input=ctx.getImageData(0,0,W,H),data=input.data;
   const out=ctx.createImageData(W,H),v=out.data;
   const [, , , , ,mouth,lift]=fits[id];
   const eyegap=[24,22,23,23,23,25,24][id];
   const lum=new Float32Array(W*H);
   if(ink)for(let j=0,a=0;j<lum.length;j++,a+=4)lum[j]=.25*data[a]+.62*data[a+1]+.13*data[a+2];
   const bell=(u,b)=>Math.exp(-u*u-b*b);
   for(let y=0,i=0;y<H;y++){
     for(let x=0;x<W;x++,i+=4){
       const dx=x-mx,dy=y-my,ax=Math.abs(dx);
       const across=Math.abs(x-ex),rel=y-ey;
       // Small lift shared by all five original speech samples. Preserve the
       // centre aperture and avoid affecting the mic, chin or eyelids.
       let sx=x,sy=y;
       if(ax<40&&Math.abs(dy)<23){
         const corner=bell((ax-mouth-2)/11,(dy+1)/10);
         sy+=lift*corner-.6*bell(ax/10,dy/9);
         sx-=dx*.19*bell(ax/24,dy/11);
       }
       if(alt||ink){
         const scale=ink ? .27 : .17;
         const px=across-eyegap,py=rel+(id===5?1:0);
         const wide=bell(px/18,py/10);
         sx-=Math.sign(x-ex)*px*wide*scale;
         sy-=py*wide*scale*1.28;
         const weight=bell((ax-43)/16,(dy+3)/25);
         sx+=Math.sign(dx)*weight*(alt?5:2);
       }
       const fx=Math.min(W-1.001,Math.max(0,sx)),fy=Math.min(H-1.001,Math.max(0,sy));
       const xx=fx|0,yy=fy|0,off=xx+yy*W,k=4*off,u=fx-xx,b=fy-yy;
       for(let j=0;j<3;j++){
         const n=k+j;
         v[i+j]=((1-u)*data[n]+u*data[n+4])*(1-b)+((1-u)*data[n+4*W]+u*data[n+4*W+4])*b;
       }
       v[i+3]=255;
       if(!ink&&!alt)continue;
       const red=v[i],green=v[i+1],blue=v[i+2];
       const face=clamp((1-(across/57)**2-((rel-9)/86)**2)*5);
       const skin=clamp((red-green)/20)*clamp((red-48)/62)*face;
       if(alt){
         const blush=bell((across-33)/14,(rel-19)/10);
         const lips=bell(ax/(mouth*.87),(dy+1)/5.4)*clamp((red-38)/62);
         const rim=bell((across-eyegap)/11,(rel+2)/3)*clamp((130-green)/55);
         const shade=1-.4*rim;
         v[i]=red*shade+skin*(20+13*blush)+lips*26;
         v[i+1]=green*shade+skin*(15-7*blush)-lips*17;
         v[i+2]=blue*shade+skin*(17+blush*4)-lips*6;
       }else{
         // Luminance bands and directional contours, from the same decoded
         // actor including glasses, cap, fingers and microphone.
         const n=Math.min(W*H-W-2,Math.max(W+1,off));
         const grad=Math.abs(lum[n-1]-lum[n+1])+Math.abs(lum[n-W]-lum[n+W]);
         const g=(lum[off]*4+lum[n-1]+lum[n+1]+lum[n-W]+lum[n+W])/8;
         const edge=clamp((grad-30)/64)*.85;

         const tone=g<21?13:g<45?32:g<76?61:g<101?85:g<135?121:g<170?156:g<202?190:g<225?220:246;
         const base=tone*.84+g*.16;
         const warm=skin*(1-edge)*27;
         v[i]=(base+1.25*(red-g)+4)*(1-edge)+edge*22+warm;
         v[i+1]=(base+1.12*(green-g)+4)*(1-edge)+edge*18+warm*.81;
         v[i+2]=(base+1.35*(blue-g)+14)*(1-edge)+edge*34+warm*.64;
       }
     }
   }
   ctx.putImageData(out,0,0);
   if(alt)lock(ctx,id,ey);
   return canvas;
 }
 function create(deck,id,coords){
   const cache=new Map(),original=document.createElement('canvas');
   original.width=W;original.height=H;
   const ctx=original.getContext('2d',{willReadFrequently:true});
   // Cache base, five articulations and six blinks separately per style.
   // Cost does not increase with the number of announcements or hits.
   function layer(style,area){
     const key=style+'/'+(area?.id||'base');
     if(cache.has(key))return cache.get(key);
     ctx.drawImage(deck.base,0,0);
     if(area)ctx.drawImage(area.pic,area.x,area.y);
     const out=paint(original,id,style,...coords);
     cache.set(key,out);return out;
   }
   deck.lips.forEach((o,i)=>o.id='m'+i);deck.eyes.forEach((o,i)=>o.id='e'+i);
   return function render(target,n,b,style){
     target.drawImage(layer(style,deck.lips[n]),0,0);
     const eye=deck.eyes[b];
     if(eye){
       const y=eye.y-4,h=eye.pic.height+8;
       target.drawImage(layer(style,eye),0,y,W,h,0,y,W,h);
     }
   };
 }
 w.TNAirLook=Object.freeze({create});
})(window);

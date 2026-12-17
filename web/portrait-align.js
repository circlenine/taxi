// One portrait at a time. Estimates are in the source canvas's pixel coordinates.
// The caller previews the crop and can adjust it before committing any artwork.
(() => {
  'use strict';
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  function pair(left,right){
    if(left.x>right.x)[left,right]=[right,left];
    const dx=right.x-left.x,dy=right.y-left.y;
    return {x:(left.x+right.x)/2,y:(left.y+right.y)/2,
      distance:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)};
  }
  async function native(source,w,h){
    if(typeof window.FaceDetector!=='function')return;
    let timer;
    try{
      const detector=new window.FaceDetector({maxDetectedFaces:4,fastMode:false});
      const faces=await Promise.race([detector.detect(source),new Promise(resolve=>{
        timer=setTimeout(()=>resolve([]),1000);
      })]);
      // Prefer a prominent central subject over a smaller bystander.
      const rank=faces.map(f=>{
        const b=f.boundingBox;
        const offset=Math.hypot((b.x+b.width*.5)/w-.5,(b.y+b.height*.5)/h-.45);
        return {f,b,score:b.width*b.height/(1+offset*4)};
      }).filter(({b})=>b.width>0&&b.height>0&&b.width<=1.3*w&&b.height<=1.3*h&&
          b.x+b.width*.5>=0&&b.x+b.width*.5<=w&&b.y+b.height*.4>=0&&b.y+b.height*.4<=h)
        .sort((a,b)=>b.score-a.score);
      if(!rank.length)return;
      const {b,f}=rank[0];
      const eyes=(f.landmarks||[]).filter(v=>v.type==='eye'&&v.locations?.length).map(v=>{
        const avg=k=>v.locations.reduce((a,p)=>a+p[k],0)/v.locations.length;
        return {x:avg('x'),y:avg('y')};
      });
      if(eyes.length===2){
        const p=pair(...eyes);
        if(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h&&p.distance>b.width*.18&&p.distance<b.width*.75&&Math.abs(p.angle)<Math.PI*.37)
          return {...p,reliable:rank.length===1};
      }
      return {x:b.x+b.width*.5,y:b.y+b.height*.4,distance:b.width*.415,angle:0,reliable:false};
    }catch(_){ /* A browser may expose the API without an available detector. */ }
    finally{clearTimeout(timer)}
  }
  // Small integral images keep the fallback independent of camera resolution.
  // Brightness drives the eye search. Warm colour is only a weak extra hint
  // for cheeks, never a requirement (monochrome and low light are valid).
  function estimate(source,width,height){
    const scale=Math.min(1,384/Math.max(width,height));
    const w=Math.round(width*scale),h=Math.round(height*scale),short=Math.min(w,h);
    if(short<44)return;
    const temp=document.createElement('canvas');
    temp.width=w;temp.height=h;
    const g=temp.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#888';g.fillRect(0,0,w,h);
    g.drawImage(source,0,0,w,h);
    const data=g.getImageData(0,0,w,h).data;
    temp.width=temp.height=1;
    const stride=w+1,light=new Float32Array(stride*(h+1)),warm=new Float32Array(light.length);
    for(let y=0,i=0;y<h;y++){
      let lum=0,hue=0;
      for(let x=0;x<w;x++,i+=4){
        const r=data[i],g=data[i+1],b=data[i+2],j=(y+1)*stride+x+1;
        lum+=.299*r+.587*g+.114*b;
        hue+=clamp(Math.min(r-b+4,r-g+6,120-r+b,g-b+25)/22,0,1);
        light[j]=lum+light[j-stride];warm[j]=hue+warm[j-stride];
      }
    }
    function mean(x,y,rx,ry,table=light){
      const l=clamp(Math.round(x-rx),0,w-1),r=clamp(Math.round(x+rx),l+1,w);
      const t=clamp(Math.round(y-ry),0,h-1),b=clamp(Math.round(y+ry),t+1,h);
      return (table[b*stride+r]-table[b*stride+l]-table[t*stride+r]+table[t*stride+l])/((r-l)*(b-t));
    }
    // Give compact, round, isolated pupils priority when both are clearly visible.
    // Ordinary eyelids and dark eye shadows often merge, so keep a second pass.
    const dots=[],used=new Uint8Array(w*h),q=new Int32Array(w*h);
    for(let i=0;i<w*h;i++){
      if(used[i]||data[i*4+1]>=155)continue;
      let n=1,l=w,t=h,r=0,b=0,low=255;
      q[0]=i;used[i]=1;
      for(let j=0;j<n;j++){
        const p=q[j],x=p%w,y=Math.floor(p/w);
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        low=Math.min(low,data[p*4+1]);
        for(const k of [x<w-1?p+1:p,x?p-1:p,p+w,p-w]){
          if(k>=0&&k<used.length&&!used[k]&&data[k*4+1]<155){q[n++]=k;used[k]=1}
        }
      }
      if(n<5||low>110||t<h*.13||t>h*.69||r-l<2||b-t<2||r-l>short*.088||b-t>short*.088||
         Math.abs(r-l-b+t)>Math.max(2,(r-l)*.3))continue;
      const x=(l+r+1)*.5,y=(t+b+1)*.5,size=r-l+1;
      const sclera=Math.min(mean(x-size*.85,y,size*.29,size*.24),mean(x+size*.85,y,size*.29,size*.24));
      if(sclera>130)dots.push({x,y,size,quality:(sclera-low)/230});
    }
    dots.sort((a,b)=>b.quality-a.quality);
    let best=0,choice;
    for(let i=0;i<Math.min(72,dots.length);i++)for(let j=0;j<i;j++){
      const a=dots[i],b=dots[j],p=pair(a,b),{x,y,distance:d,angle}=p;
      if(Math.abs(angle)>.38||d>short*.48||d<short*.11||Math.max(a.size,b.size)>d*.25||
         Math.min(a.size,b.size)<d*.055)continue;
      const lip=mean(x-d*Math.sin(angle),y+d*Math.cos(angle),d*.26,d*.13);
      const cheeks=(mean(a.x,a.y+d*.3,d*.18,d*.14)+mean(b.x,b.y+d*.3,d*.18,d*.14))*.5;
      const score=a.quality+b.quality+clamp((cheeks-lip)/210,-.4,.4)-Math.abs(a.size-b.size)/d*4-
        Math.abs(x/w-.5)-Math.abs(y/h-.37)*1.4-.4*Math.abs(angle)-Math.abs(d/short-.24);
      if(score>best){choice=p;best=score}
    }
    if(best<1.05){
      best=0;choice=null;
      for(let d=Math.max(10,short*.105);d<short*.5;d*=1.16){
        const step=Math.max(1,Math.round(d*.066)),eyes=[];
        for(let y=h*.12;y<h*.70;y+=step)for(let x=d*.25;x<w-d*.25;x+=step){
          const pupil=mean(x,y,d*.05,d*.045);
          const cheek=mean(x,y+d*.29,d*.15,d*.1);
          if(cheek-pupil<11)continue;
          const sides=(mean(x-d*.115,y,d*.06,d*.055)+mean(x+d*.115,y,d*.06,d*.055))*.5;
          const upper=mean(x,y-d*.12,d*.14,d*.065);
          const lower=mean(x,y+d*.115,d*.14,d*.06);
          const contrast=(sides*.45+cheek*.26+lower*.2+upper*.09-pupil)/(42+cheek*.6);
          if(contrast>.17)eyes.push({x,y,contrast,cheek});
        }
        eyes.sort((a,b)=>b.contrast-a.contrast);
        const pts=[];
        for(const eye of eyes){
          if(pts.some(e=>Math.abs(e.x-eye.x)<d*.125&&Math.abs(e.y-eye.y)<d*.125))continue;
          pts.push(eye);if(pts.length>=100)break;
        }
        for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++){
          const a=pts[i],b=pts[j],dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
          if(dx<d*.83||dx>d*1.12||dy>dx*.40)continue;
          const p=pair(a,b),{x,y,distance:gap,angle}=p;
          const sin=Math.sin(angle),cos=Math.cos(angle);
          const sample=(sx,sy,rx=.12,ry=.09,t)=>mean(x+gap*(sx*cos-sy*sin),y+gap*(sx*sin+sy*cos),rx*gap,ry*gap,t);
          const cheek=(a.cheek+b.cheek)*.5;
          const brow=sample(-.5,-.21,.2)*.5+sample(.5,-.21,.2)*.5;
          const forehead=sample(0,-.32,.3,.2);
          const mouth=sample(0,.99,.27,.12),bridge=sample(0,.12);
          const shadow=sample(0,.58,.17,.08),nose=sample(0,.41,.13,.1);
          const skin=sample(-.55,.36,.19,.2,warm)+sample(.55,.36,.19,.2,warm);
          const shape=clamp((cheek-mouth)/100,-.4,.75)+clamp((forehead-brow)/120,-.4,.6)+
            clamp((nose-shadow)/90,-.3,.4)+clamp((bridge-cheek)/100,-.6,.24);
          const offset=Math.abs(x/w-.5)*1.25+Math.abs(y/h-.395)*1.4;
          const score=Math.min(a.contrast,1)*.8+Math.min(b.contrast,1)*.42+shape*.27+skin*.14-
            Math.abs(a.cheek-b.cheek)/310-offset-.28*Math.abs(angle)-Math.abs(gap/short-.24)*1.15;
          if(score>best){best=score;choice=p}
        }
      }
    }
    if(!choice||best<.5)return;
    return {x:choice.x/scale,y:choice.y/scale,distance:choice.distance/scale,
      angle:choice.angle,reliable:false};
  }
  async function find(canvas){
    const w=canvas.width,h=canvas.height;
    const center={x:w*.5,y:h*.4,distance:Math.max(1,Math.min(w,h)*.25),angle:0,reliable:false};
    if(!w||!h)return center;
    const face=await native(canvas,w,h);
    if(face)return face;
    try{return estimate(canvas,w,h)||center}catch(_){return center}
  }
  window.TNAlign={find};
})();

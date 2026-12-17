// Portraits are rendered from an already aligned crop. All pixels, including
// intermediate buffers, belong to this call. Nothing is transmitted or cached.
(() => {
  'use strict';
  const W=440,H=480,N=W*H;
  const clamp=(v,min=0,max=1)=>v<min?min:v>max?max:v;
  const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);

  // Separate engraved contours from soft shadows at two different scales.
  // Edge replication keeps the filter stable at the boundaries of the crop.
  function blur(src,tmp,out,r) {
    const inv=1/(2*r+1);
    for(let row=0;row<N;row+=W){
      let sum=src[row]*(r+1);
      for(let k=1;k<=r;k++)sum+=src[row+k];
      for(let x=0;x<W;x++){
        tmp[row+x]=sum*inv;
        sum+=src[row+Math.min(x+r+1,W-1)]-src[row+Math.max(x-r,0)];
      }
    }
    for(let x=0;x<W;x++){
      let sum=tmp[x]*(r+1);
      for(let k=1;k<=r;k++)sum+=tmp[x+k*W];
      for(let y=0;y<H;y++){
        out[y*W+x]=sum*inv;
        sum+=tmp[x+Math.min(y+r+1,H-1)*W]-tmp[x+Math.max(y-r,0)*W];
      }
    }
  }
  function exposure(pixels,gray) {
    // Measure the face, not the background. Limit changes in flat light or
    // deep shade to retain the original complexion and avoid clipping.
    const hist=new Uint32Array(256);
    let total=0;
    for(let i=0;i<N;i++){
      const p=4*i;
      const value=(61*pixels[p]+174*pixels[p+1]+21*pixels[p+2]+128)>>8;
      gray[i]=value;
      if(pixels[p+3]<160)continue;
      const x=(i%W-220)/104,y=((i/W|0)-204)/134;
      if(x*x+y*y<=1){hist[value]++;total++;}
    }
    const quantile=q=>{
      let n=0;
      for(let i=0;i<256;i++)if((n+=hist[i])>=total*q)return i;
      return 255;
    };
    if(total<1024)return [1,0];
    const black=quantile(.025),white=quantile(.98),median=quantile(.5);
    const gain=clamp(216/Math.max(1,white-black),1,1.38);
    const bias=clamp(144-median,-24,38+clamp((150-white)*.45,0,29))+median*(1-gain);
    return [gain,bias];
  }
  function render(source,options={}) {
    if(!source||!(source.width>0&&source.height>0))throw new TypeError('顔の位置を調整してからもう一度お試しください。');
    const amount=Number.isFinite(options?.strength)?clamp(options.strength):.8;
    const canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    if(!g)throw Error('この端末で顔の画像を作成できませんでした。');
    g.imageSmoothingQuality='high';
    g.drawImage(source,0,0,W,H);
    const image=g.getImageData(0,0,W,H),px=image.data;
    const gray=new Uint8Array(N),tmp=new Float32Array(N),soft=new Float32Array(N);
    const fine=new Float32Array(N),wide=new Float32Array(N);
    const [gain,bias]=exposure(px,gray);
    // Suppress sensor noise before evaluating the line work. Keep high
    // contrast details such as the catchlights in the eyes.
    blur(gray,tmp,soft,1);
    // Estimate sensor noise on the face itself. Raising the threshold on
    // grainy photos prevents single dark pixels from becoming ink spots.
    const deviations=new Uint32Array(48);
    for(let y=96;y<304;y+=2)for(let x=120;x<320;x+=2){
      const i=y*W+x;
      deviations[Math.min(47,Math.round(Math.abs(gray[i]-soft[i])))]++;
    }
    let median=0,count=0;
    while(median<47 && (count+=deviations[median])<5200)median++;
    const noise=clamp((median-2)/7);
    if(noise){
      // Smooth colour variation without blurring luminance boundaries.
      for(let channel=0;channel<3;channel++){
        for(let i=0;i<N;i++)fine[i]=px[i*4+channel]-gray[i];
        blur(fine,tmp,wide,1);
        for(let i=0;i<N;i++)px[i*4+channel]+=(wide[i]-fine[i])*noise*.85;
      }
    }
    for(let i=0;i<N;i++){
      const d=gray[i]-soft[i];
      soft[i]+=d*(.14*(1-noise)+.74*ease((Math.abs(d)-4-30*noise)/26));
    }
    blur(soft,tmp,fine,2);
    blur(fine,tmp,wide,6);
    const strength=.18+.82*amount;
    const paper=new Float32Array(256);
    for(let i=0;i<256;i++){
      // Ink washes with soft transitions between nearby shades.
      const t=i/255;
      const v=255*(t*.42+ease((t-.06)/.88)*.58);
      const step=v/29,band=step|0;
      const q=(band+ease((step-band-.32)/.36))*29;
      paper[i]=v+(q-v)*.56;
    }
    for(let y=0;y<H;y++){
      const ey=(y-163)/38,faceY=(y-184)/187;
      for(let x=0;x<W;x++){
        const i=y*W+x,p=i*4;
        if(!px[p+3])continue;
        const dx=x-220,ax=Math.abs(dx),mx=(ax-51)/48;
        const faceX=dx/(143+Math.max(0,y-336)*.38);
        const dist=faceX*faceX+faceY*faceY;
        const center=1-ease((dist-.74)/1.2);
        const eyes=clamp(1-mx*mx-ey*ey);
        const l=soft[i],narrow=fine[i]-l,broad=wide[i]-l;
        // A multiscale dark ridge response follows the original expression.
        // No preset eyes or mouth are drawn over the face.
        const ridge=(narrow*.75+broad*.48)*gain;
        const ink=ease((ridge*(1+eyes*.36)-4.5-7*noise)/20);
        const sheen=ease((-ridge-7-5*noise)/34)*(1+eyes*.32);
        const base=clamp((l+.30*narrow)*gain+bias-.48*broad+sheen*20,0,255);
        const tone=paper[base+.5|0];
        const shadow=1-tone/255;
        const mids=4*shadow*(1-shadow);
        // Diagonal screen in half-tones and restrained crosshatching in
        // deeper folds. The pattern is fixed in portrait space.
        const a=((x*3+y*2)%16-7.5)/8,b=((y*3-x*2+896)%16-7.5)/8;
        const dots=ease((.50*shadow-a*a-b*b)*5);
        const hatch=clamp((shadow-.45)*3)*clamp(1-Math.abs(a)*3.5);
        const value=tone-mids*(dots*15+hatch*14)+sheen*8;
        const chroma=clamp(.24+1.04*mids,.14,1.08);
        const red=px[p],green=px[p+1],blue=px[p+2];
        const warm=clamp((red-blue+18)/64)*center;
        const rim=clamp((ax-62)/88)*clamp(1-Math.abs(y-130)/188);
        const cool=dx<0?rim:0,amber=dx>0?rim:0;
        // Midnight-blue ink and reflected amber/cyan edge light match the
        // existing coloured illustrations while keeping highlights bright.
        const dark=ink*.93;
        const r=(value+(red-gray[i])*chroma+12*warm*mids+35*amber-3*shadow)*(1-dark)+6*dark;
        const g1=(value+(green-gray[i])*chroma+3*mids+15*cool+12*amber)*(1-dark)+10*dark;
        const b1=(value+(blue-gray[i])*chroma-10*warm*mids+14*shadow+36*cool)*(1-dark)+20*dark;
        const shade=.94*(1-center);
        const mix=strength*(1-shade);
        const matte=1-shade-mix;
        px[p]=red*matte+clamp(r,0,255)*mix+8*shade;
        px[p+1]=green*matte+clamp(g1,0,255)*mix+17*shade;
        px[p+2]=blue*matte+clamp(b1,0,255)*mix+34*shade;
      }
    }
    g.putImageData(image,0,0);
    return canvas;
  }
  window.TNInk=Object.freeze({render});
})();

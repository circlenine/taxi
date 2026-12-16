// The existing ink drawings stay on their original host. Colour and lighting
// are composited once per drawing, locally, without uploading pixels.
(() => {
  'use strict';
  const profiles = {
    dai: {
      h:488, hair:'M0 0H440V225L333 205L316 179L295 146L271 135L251 105L238 132L213 106L213 127L184 93L192 118L173 85L155 117L137 127L122 161L120 213L0 219Z',
      shirt:'M0 272L142 351Q139 450 229 464Q309 468 319 351L440 325V510H0Z',
      eyes:[[171,176,26,11],[268,172,27,12]], mouth:'M163 269Q172 241 225 241Q284 238 284 263L266 330Q225 376 191 334Z',
      tongue:'M192 302C195 282 210 289 227 293C243 296 265 279 264 301Q256 325 228 326Q202 326 192 302Z'
    },
    shun: {
      h:489, hair:'M0 0H440V227L330 208L330 170L299 124L302 141L277 100L281 132L237 110L231 132L198 106L195 127L175 103L164 127L137 149L129 203L0 218Z',
      shirt:'M0 307L134 383Q133 477 224 485Q315 473 324 380L440 316V510H0Z',
      eyes:[[179,169,26,12],[276,166,26,12]], mouth:'M165 244Q226 211 295 244L276 307Q259 340 229 339Q192 338 180 304Z',
      tongue:'M196 289C199 262 218 281 232 278C251 275 270 267 269 286Q265 315 228 315Q201 310 196 289Z'
    },
    jin: {
      h:484, hair:'M0 0H440V169L330 187L305 122L255 84L180 82L103 141L100 189L0 191Z',
      cap:'M0 0H440V164L353 162L276 77Q217 52 160 83L102 136L70 153L0 148Z',
      shirt:'M0 301L121 378Q123 453 221 483Q304 456 341 380L440 348V510H0Z',
      eyes:[[166,155,25,11],[271,150,25,11]], mouth:'M156 248Q166 217 220 221Q294 211 285 242L267 311Q224 356 183 313Z',
      tongue:'M195 286C198 259 217 285 232 277C254 264 266 267 265 286Q257 311 226 312Q200 309 195 286Z'
    },
    ana: {
      h:501, hair:'M0 0H440V227L344 226L323 179L317 151L279 121L289 151L240 100L229 132L212 105L201 131L152 94L147 143L113 173L106 226L0 216Z',
      shirt:'M0 326L132 362Q125 425 232 438Q343 424 327 356L440 323V510H0Z',
      eyes:[[177,169,26,11],[277,166,26,11]], mouth:'M161 261Q166 235 226 232Q293 227 300 251L276 325Q265 354 230 349Q197 349 181 319Z',
      tongue:'M196 294C201 268 217 290 237 287C253 283 273 274 274 294Q267 320 232 321Q200 320 196 294Z'
    }
  };
  function paint(img, p) {
    if (!img.naturalWidth || !img.naturalHeight || Math.abs(img.naturalHeight/img.naturalWidth-p.h/440)>.014) return '';
    const c=document.createElement('canvas');
    c.width=440;c.height=p.h;
    const g=c.getContext('2d');
    if(!g) return '';
    const grad=(x,y,u,v,...values)=>{
      const fill=g.createLinearGradient(x,y,u,v);
      values.forEach((s,i)=>fill.addColorStop(i/(values.length-1),s));
      return fill;
    };
    const shape=(path,fill)=>{g.fillStyle=fill;g.fill(new Path2D(path))};
    const wash=(x,y,w,h,color)=>{
      g.save();g.translate(x,y);g.scale(w,h);
      const fill=g.createRadialGradient(0,0,0,0,0,1);
      fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+'00');
      g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
    };
    g.drawImage(img,0,0,440,p.h);
    // If the source is replaced by finished colour artwork, keep it intact.
    const data=g.getImageData(0,0,440,p.h).data;
    let chroma=0;
    for(let i=0;i<data.length;i+=116) {
      if(data[i+3]>160 && Math.abs(data[i]-data[i+2])>24 && ++chroma>60) return '';
    }
    g.fillStyle=grad(80,0,353,25,'#e68b64','#ffc08e','#ffdfbb','#ffca92','#eb9068');
    g.fillRect(0,0,440,p.h);
    wash(224,348,119,98,'#9b461ccc');
    wash(152,224,55,35,'#ef67418d');wash(292,224,56,36,'#f55e3994');
    wash(228,198,22,33,'#ffede0ce');
    const hair=grad(20,35,409,109,'#88ceec','#315379','#1a263d','#273347','#885239');
    // Follow the black ink at the fringe. Highlights between individual
    // strands retain the underlying skin tone even when zoomed in.
    const skin=g.getImageData(0,0,440,230).data;
    shape(p.hair,hair);
    const fringe=g.getImageData(0,0,440,230);
    for(let i=0;i<skin.length;i+=4) {
      const keep=Math.min(1,Math.max(0,(data[i]-90)/82));
      if(keep)for(let j=i;j<i+3;j++)fringe.data[j]+=(skin[j]-fringe.data[j])*keep;
    }
    g.putImageData(fringe,0,0);
    if(p.cap) shape(p.cap,grad(79,138,341,106,'#78b5cb','#fffdfa','#e8dbc4','#fff8ea','#cfadaa'));
    shape(p.shirt,grad(20,373,405,445,'#557088','#253860','#151f37','#344969','#815845'));
    for(const [x,y,w,h] of p.eyes) {
      g.fillStyle='#fffaf1';g.beginPath();g.ellipse(x,y,w,h,-.04,0,Math.PI*2);g.fill();
      wash(x,y,6,7,'#69c5ed');
    }
    shape(p.mouth,'#fff4df');
    shape(p.tongue,grad(0,268,0,328,'#c22e49','#fb7880','#ff9687'));
    g.globalCompositeOperation='multiply';
    g.drawImage(img,0,0,440,p.h);
    // Soft blue edge light picks up the sky, with warm reflected light on the other side.
    g.globalCompositeOperation='screen';
    wash(101,80,125,115,'#57bbff4a');wash(339,152,85,157,'#ffaa412f');
    wash(233,308,82,64,'#a511241f');
    g.globalCompositeOperation='destination-in';
    g.drawImage(img,0,0,440,p.h);
    return c.toDataURL('image/png');
  }
  const cache=new Map();
  const selector='img.kiraface, img#bootFace, .facebig img.fbimg, image.bnportrait';
  function colour(src,p) {
    if(!cache.has(src)){
      const pending=new Promise(resolve=>{
        const image=new Image();
        image.onload=()=>{try{resolve(paint(image,p))}catch(_){resolve('')}};
        image.onerror=()=>{cache.delete(src);resolve('')};
        image.src=src;
      });
      cache.set(src,pending);
    }
    return cache.get(src);
  }
  window.tnPortrait = key => profiles[key] ? colour(sayFaceSrc(key,false),profiles[key]) : Promise.resolve('');
  function apply(el) {
    const svg=el.namespaceURI==='http://www.w3.org/2000/svg';
    const attr=svg?'href':'src';
    const src=el.getAttribute(attr);
    if(!src || src.length>256) return;
    const match=src.match(/(?:^|\/)img\/(dai|shun|jin|ana)\.png(?:\?[^#]*)?$/i);
    if(!match || new URL(src,document.baseURI).origin!==location.origin) return;
    const p=profiles[match[1].toLowerCase()];
    colour(src,p).then(color=>{
      if(!color || !el.isConnected || el.getAttribute(attr)!==src) return;
      el.setAttribute(attr,color);
      if(svg) el.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',color);
      el.classList.add('tn-rendered-color');
    });
  }
  function scan(root){
    if(root.nodeType!==1) return;
    if(root.matches(selector)) apply(root);
    if(root.firstElementChild) root.querySelectorAll(selector).forEach(apply);
  }
  scan(document.documentElement);
  if(window.MutationObserver) {
    new MutationObserver(records=>{
      for(const r of records) {
        if(r.type==='attributes') {
          if(r.target.matches(selector)) apply(r.target);
        } else r.addedNodes.forEach(scan);
      }
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']});
  }
})();

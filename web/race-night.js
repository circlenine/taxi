// Two lanes in each direction. Road, lamps and cars use a shared projection.
(() => {
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const mod=(n,m)=>(n%m+m)%m;
  const TAU=2*Math.PI;
  function rand(seed){
    return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
  }
  function tile(W,H,paint){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d');paint(g,W,H);return c;
  }
  const grad=(g,x,y,X,Y,...colors)=>{
    const c=g.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
  };
  function quad(g,c,x1,y1,x2,y2,x3,y3,x4,y4){
    g.fillStyle=c;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);
    g.lineTo(x3,y3);g.lineTo(x4,y4);g.closePath();g.fill();
  }
  function line(g,c,width,x,y,X,Y){
    g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  // A repeating aggregate texture, with runoff patches and eight tyre tracks.
  function asphalt(g,W,H){
    const next=rand(331);
    const data=g.createImageData(W,H),rgba=data.data;
    const bands=Array.from({length:W},(_,i)=>{
      const lane=mod((i/W-.5)*4,1)-.5;
      return -7*Math.exp(-((Math.abs(lane)-.24)**2)/.005)+Math.sin(i*.4)*1.2;
    });
    for(let y=0;y<H;y++){
      let water=0;
      for(let x=0;x<W;x++){
        const i=(y*W+x)*4;
        water=.93*water+(next()-.48)*5;
        const p=y/H*TAU,streak=Math.sin(x*.052+p*2)+Math.cos(x*.14-p*6);
        const l=24+bands[x]+water+streak*2+(next()-.5)*22+(next()>.985?30:0);
        rgba[i]=l;rgba[i+1]=l+6;rgba[i+2]=l+15;rgba[i+3]=255;
      }
    }
    g.putImageData(data,0,0);
    for(let i=0;i<3400;i++){
      g.fillStyle=i%3?'#050b1642':'#b1bdd331';
      g.fillRect(next()*W,next()*H,2+next()*11,1);
    }
    for(let i=0;i<3800;i++){
      g.fillStyle='#06122545';g.fillRect(next()*W,next()*H,next()*6,1);
    }
    g.fillStyle='#06101ab8';g.fillRect(0,H-5,W,3);
    g.fillStyle='#a5b2bf42';g.fillRect(0,H-1,W,1);
  }
  function flare(color){
    return tile(120,120,(g,w,h)=>{
      const c=g.createRadialGradient(60,60,0,60,60,60);
      for(const [t,o] of [[0,'fa'],[.08,'ad'],[.25,'4a'],[.6,'15'],[1,'00']])c.addColorStop(t,color+o);
      g.fillStyle=c;g.fillRect(0,0,w,h);
    });
  }
  function block(seed){
    return tile(160,430,(g,w,h)=>{
      const rnd=rand(seed*59+112),warm=seed%3===0;
      const top=16+Math.floor(rnd()*38);
      g.fillStyle='#070d19';g.fillRect(36,top-12,65,30);g.fillRect(90,0,2,top);
      g.fillStyle='#ff594f';g.fillRect(89,0,4,3);
      g.fillStyle=grad(g,0,0,w,0,'#1a273a','#141f30','#111928','#091326');g.fillRect(0,top,w,h);
      for(let y=top+6;y<h;y+=14){
        g.fillStyle='#090f1a';g.fillRect(0,y-2,w,11);
        for(let i=2;i<w;i+=10){
          g.fillStyle=rnd()>.74?(warm?'#ffe5b7':'#c6e2ff'):'#30517b';
          g.globalAlpha=.05+rnd()**2*.9;g.fillRect(i,y,8,7);
        }
        g.globalAlpha=1;
      }
      g.fillStyle='#05091891';g.fillRect(99,top,62,h);
      g.fillStyle='#c1cdea47';g.fillRect(98,top,1,h);
      g.fillStyle=grad(g,0,top,0,h,'#0e152000','#12223533','#040d20');g.fillRect(0,top,w,h);
    });
  }
  function sign(word,latin){
    return tile(352,104,(g,w,h)=>{
      g.fillStyle='#070d12';g.fillRect(0,0,w,h);
      g.fillStyle=grad(g,0,0,0,h,'#107664','#054433');g.fillRect(3,3,w-6,h-6);
      g.lineWidth=2;g.strokeStyle='#bde5d7';g.strokeRect(6,6,w-12,h-12);
      g.textAlign='center';g.fillStyle='#f1fff3';
      g.font='bold 44px sans-serif';g.fillText(word,182,55,230);
      g.font='600 26px sans-serif';g.fillText(latin,182,87,222);
      for(const x of [36,316]){
        line(g,'#fff',7,x,80,x,28);line(g,'#fff',7,x-15,45,x,26);line(g,'#fff',7,x,26,x+15,45);
      }
    });
  }
  const destinations=[
    ['道頓堀','Dotonbori'],['梅田','Umeda'],['神戸港','Kobe Port'],['新大阪','Shin-Osaka'],
    ['北新地','Kitashinchi'],['関西空港','Kansai Airport'],['心斎橋','Shinsaibashi'],['堺','Sakai'],
    ['中之島','Nakanoshima'],['天保山','Tempozan'],['生駒山','Mt. Ikoma']
  ];
  let atlas;
  function tree(day,k){
    return tile(200,318,(g,w,h)=>{
      const rnd=rand(214+k),base=day?'#493732':'#24242c';
      line(g,base,10,101,h,99,86);
      line(g,'#bb9b736e',2,97,h,95,132);
      // Bake clustered leaf silhouettes once. Edge highlights vary with daylight.
      for(let i=0;i<23;i++){
        const y=35+rnd()*143,x=100+(rnd()-.5)*(64+y*.36);
        line(g,base,3,x,y,99,y+77);
        const c=day?['#293d24','#415630','#627d39','#879943','#abaf52']:['#071a1c','#102929','#1b3633','#29524b','#567963'];
        for(let j=0;j<156;j++){
          const a=rnd()*TAU,rad=Math.sqrt(rnd()),dx=Math.cos(a)*rad*37,dy=Math.sin(a)*rad*39;
          g.fillStyle=c[clamp(Math.floor((32-dy-dx*.45)/28+rnd()*1.85),0,4)];
          g.beginPath();g.ellipse(x+dx,y+dy,2+rnd()*5,2+rnd()*3,a,0,TAU);g.fill();
        }
      }
    });
  }
  function resources(){
    if(atlas)return atlas;
    atlas={road:tile(768,768,asphalt),warm:flare('#ffa653'),ice:flare('#b9dfff'),red:flare('#ff301c'),
      green:flare('#6affe0'),trees:Array.from({length:6},(_,i)=>tree(i>=3,i%3)),city:Array.from({length:5},(_,i)=>block(i)),signs:destinations.map(d=>sign(...d))};
    return atlas;
  }
  function create(){
    const a=resources();
    let w,h,hz,r,track,g,at,water,hill,urban,base,dist;
    function beam(glow,x,y,rx,ry,alpha=1){
      if(x+rx<0||x-rx>w||y+ry<0||y-ry>h||rx<.5)return;
      g.globalAlpha=alpha;g.drawImage(glow,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=1;
    }
    function sky(img){
      const loop=TAU*dist/track.length;
      g.fillStyle=track.day?grad(g,0,0,0,h,'#649dc4','#c6d3df','#5c6c7d'):grad(g,0,0,0,h,'#040e21','#142441','#354964','#0e1726','#080d18');
      g.fillRect(0,0,w,h);
      if(img?.complete&&img.naturalWidth){
        // Parallax is driven by the heading and not by frame count.
        const W=Math.max(w*1.16,hz*3.67),H=W*img.naturalHeight/img.naturalWidth;
        const drift=Math.sin(loop*2)*.35+Math.sin(loop*3)*.17+track.at(dist).turn*.35+.23*r.me.x;
        const y=hz*1.15-H*(water?.595:.704);
        g.drawImage(img,(w-W)*(.5+drift*.48),y,W,H);
        g.fillStyle=track.day?grad(g,0,0,0,hz*1.71,'#c8e4fc00','#9ec8dd00','#42618665'):grad(g,0,0,0,hz*1.71,'#020c2140','#0311230b','#10213d48','#06111a');
        g.fillRect(0,0,w,hz*1.72);
      }
      if(hill){
        // Layered cedar ridges on either side of the elevated city view.
        for(const s of [-1,1])for(let n=0;n<2;n++){
          const start=w*(.48+.49*s);
          g.fillStyle=n?'#061520':'#12293b';g.beginPath();g.moveTo(start,h);
          for(let j=0;j<=66;j++){
            const x=start-s*w*j/130;
            let y=hz*(.09+j*.017+.21*n+.1*Math.cos(j*.13+loop*2+n)+.045*Math.sin(j*33));
            g.lineTo(x,y);
          }
          g.lineTo(w*.5,h);g.fill();
        }
      }
      // The lower field is hidden under the raised roadway except at the shoulders.
      g.fillStyle=grad(g,0,hz*.9,0,h,'#0e172b00','#061020bf','#080f1d');
      g.fillRect(0,hz*.9,w,h-hz*.9);
    }
    function towers(){
      if(!urban)return;
      let i=Math.floor((dist+164)/18);
      for(;i*18-dist>-7;i--){
        const v=at(i*18-dist),B=v.B;
        for(const s of [-1,1]){
          const k=mod(i*13+s*3+track.index,11);
          if(k===4||k===7||k===8)continue;
          const X=v.x+s*B*(2.55+k*.116);
          const W=B*(.94+k*.074),H=W*(1.7+(k%4)*.49);
          if(X+W*.5<0||X-W*.5>w)continue;
          g.globalAlpha=clamp(v.scale*6.5,.62,1);
          g.drawImage(a.city[k%5],X-W*.5,v.y+B*.72-H,W,H);
        }
      }
      g.globalAlpha=1;
    }
    function deck(){
      // Project texture rows in screen space. The texture repeats every 48m
      // and lane markings move at exactly the same speed as the cars.
      const far=at(215);
      const count=clamp(Math.ceil(h*.47),72,154),dy=(h-far.y+1)/count;
      const half=at(0).y-hz;
      for(let i=0;i<count;i++){
        const y=far.y+dy*i;
        const z=18*(half/(y+.5*dy-hz)-1),v=at(z);
        const row=mod(-(dist+z)*16,768);
        const sy=Math.min(44,Math.max(1,288*half*dy/((y+.5*dy-hz)**2)));
        g.drawImage(a.road,0,clamp(row-sy/2,0,768-sy),768,sy,v.x-v.B,y,2*v.B,dy+.52);
      }
      // The vanishing point takes on the colour of reflected mercury lamps.
      const p=at(0);
      g.save();g.beginPath();
      for(const side of [1,-1])for(let j=0;j<=26;j++){
        const q=at((side>0?j:26-j)**2*.32-4);
        g.lineTo(q.x+side*q.B,q.y);
      }
      g.closePath();g.clip();g.globalCompositeOperation='lighter';
      beam(a.ice,far.x,hz,base*1.18,hz*.69,.53);
      const live=mod(dist,24);
      for(let j=0;j<=4;j++){
        const v=at(j*24-live);
        if(v.y>h*1.4)continue;
        const fade=Math.min(.62,Math.max(0,(v.scale-.1)*1.1));
        for(const s of [-1,1]){
          const x=v.x+s*v.B*.74;
          beam(s<0?a.warm:a.ice,x,v.y,v.B*.56,v.B*.98,fade*.54);
          beam(s<0?a.warm:a.ice,x,v.y,v.B*.067,v.B*.72,fade*.44);
        }
      }
      beam(a.ice,p.x+p.B*r.me.x,p.y-.5*p.B,.49*p.B,p.B*.29,.2);
      g.restore();
    }
    function lamp(q,s,amber){
      const B=q.B;
      let x=q.x+s*B*1.08,y=q.y-B*.13;
      const X=x-s*B*.265,Y=y-B*.73;
      line(g,'#121d2c',Math.max(.9,B*.018),x,y,x,y-B*.663);
      line(g,'#929da9',Math.max(.45,B*.004),x-s*B*.006,y,x-s*B*.006,y-B*.667);
      line(g,'#2b3846',Math.max(.9,B*.021),x,y-B*.655,X,Y);
      line(g,'#101923',Math.max(.9,B*.036),X-s*.052*B,Y,X+s*.097*B,Y+.013*B);
      g.globalCompositeOperation='lighter';
      const light=amber?a.warm:a.ice;
      beam(light,X,Y,.35*B,.27*B,.58);
      beam(light,X,Y,.46*B,.024*B,.74);
      line(g,amber?'#fff1b2':'#e5faff',Math.max(.8,B*.015),X-s*.05*B,Y,X+s*.07*B,Y+.007*B);
      g.globalCompositeOperation='source-over';
    }
    function gate(q,i){
      const B=q.B,x=q.x,y=q.y;
      const color=i%2===0?'#637b8e':'#586275';
      for(const s of [-1,1]){
        const X=x+s*B*1.026;
        line(g,'#0b1422',B*.065,X,y,X,y-B*1.03);
        line(g,color,B*.021,X-B*.015,y,X-B*.015,y-B*1.03);
      }
      for(let k=0;k<2;k++)line(g,color,B*.018,x-B*1.05,y-B*(.93+.098*k),x+B*1.05,y-B*(.93+.098*k));
      for(let k=-10;k<10;k++)line(g,color,B*.011,x+B*k*.103,y-B*.93,x+B*(k+1)*.103,y-B*1.028);
      const card=a.signs[track.index]||a.signs[0];
      g.drawImage(card,x-B*.472,y-B*1.116,B*.944,B*.279);
      for(const s of [-1,1])beam(a.ice,x+s*B*.31,y-B*.842,B*.145,B*.049,.5);
    }
    function cable(near,far,step){
      const paint=track.index===9?'#d98453':'#c7d9ea';
      for(const s of [-1,1]){
        const X=near.x+s*near.B*1.16,Y=near.y;
        if(step===0){
          const topX=near.x+s*near.B*.72,topY=Y-near.B*2.42;
          line(g,'#112738',near.B*.174,X,Y,topX,topY);
          line(g,paint,near.B*.139,X,Y,topX,topY);
          line(g,'#ffffffa6',near.B*.014,X-s*near.B*.052,Y,topX-s*near.B*.052,topY);
          beam(a.red,topX,topY,.1*near.B,.08*near.B);
          line(g,paint,near.B*.122,near.x-near.B*.87,Y-near.B*1.9,near.x+near.B*.87,Y-near.B*1.9);
        }
        if(Math.abs(step)<=9&&step!==0){
          const high=2.32-Math.abs(step)*.081;
          line(g,'#c8e5f6af',Math.max(.53,far.B*.011),X,Y-.1*near.B,far.x+s*far.B*(1.16-.44*high/2.42),far.y-high*far.B);
        }
      }
    }
    function street(q,p,bay,stripe){
      const B=q.B,zone=mod(bay-7,34),day=track.day;
      if(zone===0){
        for(let j=-10;j<10;j++)stripe(j*.097,j*.097+.054,'#eef0e5ba');
      }
      for(const s of [-1,1]){
        // Continuous kerb, stone pavement and a tactile paving strip.
        stripe(s*.974,s*.99,'#0b1522ac');
        stripe(s*.99,s,'#616670',0,.033);
        stripe(s,s*1.055,day?'#bebbb2':'#9a9a94',.033);
        stripe(s*1.055,s*1.56,day?'#8b908e':'#353d49',.033);
        stripe(s*1.56,s*1.65,day?'#656967':'#212731',.033);
        stripe(s*1.65,s*1.98,day?'#4c554e81':'#1a1e2999',.033);
        stripe(s*1.98,s*2.45,day?'#50586545':'#18213055',.033);
        stripe(s*1.26,s*1.317,day?'#dabb69':'#937947',.034);
        const X=q.x+s*B*1.072,Y=q.y-B*.034;
        if(B<13||X<-.34*B||X>w+.34*B)continue;
        line(g,'#151d293b',1,X,Y,X+s*B*.53,Y);
        g.fillStyle='#090f193e';g.beginPath();
        g.ellipse(X,Y,B*.08,B*.012,0,0,TAU);g.fill();
        if(zone===0){
          const aX=X-s*B*.47,aY=Y-B*.77;
          line(g,'#253342',.026*B,X,Y,X,aY-B*.06);
          line(g,'#96a2a9',.009*B,X-1,Y,X-1,aY-B*.06);
          line(g,'#192637',.024*B,X,aY-.024*B,aX,aY-.024*B);
          g.fillStyle='#111926';g.fillRect(aX-.141*B,aY-.046*B,.282*B,.092*B);
          g.fillStyle='#849497';g.fillRect(aX-.14*B,aY-.049*B,.28*B,.008*B);
          for(let j=-1;j<=1;j++){
            const x=aX+B*.085*j;
            g.fillStyle=s===-1?(j===-1?'#69ffcd':'#384044'):'#202a30';
            g.beginPath();g.arc(x,aY,.031*B,0,TAU);g.fill();
            if(j===-1&&s===-1)beam(a.green,x,aY,B*.14,B*.14,day?.44:.96);
          }
        }else if(mod(bay,4)===1){
          const t=a.trees[(day?3:0)+mod(bay,3)];
          g.drawImage(t,X+s*B*.08-B*.275,Y-B*.88,B*.55,B*.88);
        }else if(mod(bay,4)===3){
          if(!day)lamp({...q,y:q.y+B*.095},s,false);
          else{
            line(g,'#354457',.019*B,X,Y,X,Y-.79*B);
            line(g,'#becbd6',.006*B,X-1,Y,X-1,Y-.79*B);
            line(g,'#4d5962',.02*B,X,Y-.78*B,X-s*.19*B,Y-.80*B);
            line(g,'#283643',.038*B,X-s*.14*B,Y-.80*B,X-s*.26*B,Y-.80*B);
          }
        }else{
          line(g,'#192333',.036*B,X,Y,X,Y-B*.15);
          line(g,'#f3ba65',.035*B,X,Y-B*.134,X,Y-B*.115);
        }
      }
    }
    function walls(){
      const phase=dist%6;
      let p=at(216-phase);
      const rail=hill?'#7e8e91':'#88919d';
      for(let i=35;i>=-1;i--){
        const z=i*6-phase,bay=Math.floor(dist/6)+i,q=at(z);
        const stripe=(l,r,c,v=0,w=v)=>{
          quad(g,c,p.x+p.B*l,p.y-p.B*v,p.x+p.B*r,p.y-p.B*w,q.x+q.B*r,q.y-q.B*w,q.x+q.B*l,q.y-q.B*v);
        };
        // Paint continuous edges as vectors so fast turns never stair-step.
        for(const s of [-1,1]){
          stripe(s*.933,s*.954,'#d6e1ddc4');
          if(mod(bay,2)===0)stripe(s*.491,s*.509,'#f0f3e8c9');
        }
        stripe(-.024,-.009,'#eab56c');
        stripe(.009,.024,'#eab56c');
        if(urban){street(q,p,bay,stripe);p=q;continue}
        const step=mod(bay-16+20,40)-20;
        if(water&&Math.abs(step)<=9 && z-step*6>-13)cable(q,at(z-step*6),step);
        if(water && mod(bay,49)===32 && q.B>12){
          // The underside and bright edge of an expressway crossing overhead.
          const W=q.B*5;
          for(let f=0;f<5;f++){
            const v=at(z+8-f*2);
            line(g,f===4?'#344457':'#101826',q.B*.155,v.x-W,v.y-v.B*1.38,v.x+W,v.y-v.B*1.38);
            line(g,'#97b0c0',q.B*.008,v.x-W,v.y-v.B*1.45,v.x+W,v.y-v.B*1.45);
          }
          for(const s of [-1,1])line(g,'#2f3a47',q.B*.21,q.x+s*q.B*1.41,q.y,q.x+s*q.B*1.41,q.y-q.B*1.34);
        }
        // Concrete divider, metal rail and light-catching expansion joints.
        for(const s of [-1,1]){
          const bright=mod(bay,4),lit=bright===0||bright===3;
          const face=lit?s<0?'#786657':'#70829a':s<0?'#453e3d':'#48596d';
          stripe(.978*s,1.015*s,'#17202b',0,.048);
          stripe(1.015*s,1.018*s,face,.048,.158);
          stripe(1.018*s,1.044*s,rail,.158,.173);
          stripe(1.025*s,1.025*s,'#172335',.178,.21);
          stripe(1.025*s,1.032*s,lit?'#dce6e9':'#93a7bd',.21,.218);
          const x=q.x+s*q.B*1.014,y=q.y-q.B*.155;
          if(q.B>10){
            line(g,'#15192496',Math.max(.46,q.B*.006),x,y,x,q.y-.04*q.B);
            if(bright%2===0){
              const lampX=x-s*q.B*.011;
              beam(a.red,lampX,y+.055*q.B,q.B*.103,q.B*.065,.8);
              line(g,'#ffab62',Math.max(.5,q.B*.018),lampX,y+.041*q.B,lampX,y+.067*q.B);
            }
            if(!track.day&&bright===0)lamp(q,s,s<0);
            const turn=track.at(bay*6+14).turn;
            if(bright%2===0&&q.B>16&&Math.sign(turn)===-s&&Math.abs(turn)>.31){
              const b=q.B*.09,Y=y-b*1.78;
              g.fillStyle='#24211d';g.fillRect(x-b*.96,Y-b,1.92*b,b*2);
              line(g,'#ffb536',b*.52,x+s*b*.5,Y-b*.72,x-s*b*.27,Y);
              line(g,'#ffb536',b*.52,x-s*b*.27,Y,x+s*b*.5,Y+b*.72);
            }
          }
        }
        if(track.index>=0&&mod(bay,54)===8&&(!water||Math.abs(step)>6)&&q.B>13)gate(q,bay);
        p=q;
      }
    }
    function car(ctx,x,y,B,c){
      const width=.382*B;
      if(width<13)return;
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const s of [-1,1]){
        beam(a.red,x+s*width*.313,y+width*.078,width*.17,width*.41,c.brake?.59:.32);
        beam(a.red,x+s*width*.313,y+width*.095,width*.047,width*.25,c.brake?.62:.25);
      }
      ctx.restore();
    }
    function render(ctx,state,proj,img,W,H){
      g=ctx;r=state;track=r.course;at=proj;w=W;h=H;hz=h*.387;base=at(0).B;
      dist=r.me.pos;
      water=!!track.water;hill=!!track.hill;urban=!water&&!hill;
      g.save();
      try{
        sky(img);if(!img?.naturalWidth)towers();deck();walls();
        if(track.day){
          const light=grad(g,0,0,0,h,'#b3dcff00','#adc6dd41','#91a7bc38','#758ca036');
          g.fillStyle=light;g.fillRect(0,0,w,h);
        }
      }
      finally{g.restore();}
    }
    return {render,car};
  }
  window.TNNightRoad={create};
})();

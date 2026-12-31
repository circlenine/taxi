// The riverside uses a 384 × 216 grid. All geometry is snapped before scaling.
(function (w) {
  'use strict';
  const targets = {food:{x:52,y:161}, water:{x:194,y:161}, toilet:{x:329,y:161}};
  const bounds = {left:19,right:365,top:161,bottom:200};
  const {floor,round,abs,sin,cos,PI} = Math;
  const ink='#211e39', paper='#fff1ca';
  function brush(c) {
    function box(x,y,width,height,color) {
      c.fillStyle=color;
      c.fillRect(round(x),round(y),round(width),round(height));
    }
    function line(x,y,u,v,color) {
      const n=Math.max(1,Math.ceil(Math.max(abs(u-x),abs(v-y))));
      for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,1,1,color);
    }
    function oval(x,y,a,b,color) {
      for(let j=-b;j<=b;j++) {
        const m=round(a*Math.sqrt(1-(j/(b+.2))**2));
        box(x-m,y+j,m*2+1,1,color);
      }
    }
    function spark(x,y,color,r=2) {
      box(x-r,y,r*2+1,1,color);box(x,y-r,1,r*2+1,color);
    }
    function stamp(x,y,rows,palette) {
      rows.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(palette[row[i]])box(x+i,y+j,1,1,palette[row[i]]);
      });
    }
    return {box,line,oval,spark,stamp};
  }

  // Dawn and dusk share peach highlights. Windows light up as the air cools.
  function lightAt(hour) {
    const h=Math.abs((hour+23.75)%24-12);
    const mix=Math.min(2,Math.max(0,(h-4)*.5)+Math.max(0,(h-6)*.25));
    function tint(day,sunset,night) {
      const a=mix<1?day:sunset,b=mix<1?sunset:night,t=mix<1?mix:mix-1;
      return 'rgb('+[16,8,0].map(k=>round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)).join(',')+')';
    }
    return {mix,tint};
  }
  function random(seed) {
    return max=>{seed=(1664525*seed+1013904223)>>>0;return floor(max*seed/4294967296)};
  }
  function sky(c,hour) {
    const {box,line,oval,spark}=brush(c), {mix,tint}=lightAt(hour), rng=random(55);
    const tones=[
      tint(0x519ce8,0x775ebb,0x10173d),tint(0x72c8fb,0xd486bd,0x272761),
      tint(0xa1e3ff,0xffb085,0x4b377b),tint(0xfff6cc,0xffe38f,0xc36a99)
    ];
    const gradient=c.createLinearGradient(0,0,0,78);
    tones.forEach((color,i)=>gradient.addColorStop(i/3,color));
    for(let y=0;y<81;y+=3)box(0,y,384,3,gradient);
    if(mix>1)for(let i=0;i<58;i++) {
      const x=rng(384),y=rng(56);
      if(i%12===0)spark(x,y,'#fff7d5',1);else box(x,y,1,1,'#fff7d59f');
    }
    const moon=mix>1.4;
    const x=moon?235:195+round(58*sin((hour-12)*.23)),y=moon?19:17+round(mix*16);
    for(let r=4;r>0;r--)oval(x,y,10+4*r,10+4*r,moon?'#adccff09':'#ffe78d13');
    oval(x,y,10,10,moon?'#ede5ff':'#fff8af');
    if(moon){
      oval(x-4,y+2,2,2,'#cdc8ef');oval(x+4,y-4,2,1,'#d5d0f7');box(x+1,y+5,2,2,'#cdc8ef');
    }else{
      oval(x,y-1,9,8,'#fffada');box(x-16,y+5,22,1,'#ffe2a2');box(x+1,y+8,21,1,'#ffe2a2');
    }
    const bottom=tint(0xb1ddf9,0xe58a9c,0x443c82),top=tint(0xfffcdf,0xffddaa,0x605698);
    for(const [cx,cy,n] of [[-3,28,9],[66,15,4],[127,46,8],[248,38,6],[319,22,8],[364,12,4]]){
      for(let i=0;i<n;i++){
        const a=rng(9)+5,b=rng(7)+2;
        oval(cx+i*8,cy,a,b,bottom);oval(cx+i*8,cy-2,a-1,b-1,top);
      }
      box(cx-12,cy,n*8+18,3,bottom);box(cx-21,cy+7,n*6,1,top);
    }
    for(let j=0;j<2;j++)for(let x=0;x<384;x+=2) {
      const y=round(46+j*9+5*sin(x*.04+j)+6*sin(x*.084)+2*sin(x*.23));
      box(x,y,2,83-y,j?tint(0x7cabcc,0xb46b94,0x36325f):tint(0x91c5e3,0xcd8595,0x484384));
    }
    // City blocks, rooftop antennas and lit window runs.
    for(let j=0;j<2;j++)for(let x=-8;x<384;) {
      const width=8+rng(13),height=9+rng(21)+j*4;
      const y=78-height, color=j?
        [tint(0x467198,0x715480,0x242849),tint(0x5887aa,0x906486,0x362657)][rng(2)]:
        tint(0x80aacb,0xb06c90,0x433769);
      box(x,y,width,height,color);
      box(x,y,3,height,'#201e452c');box(x+4,y-3,4,3,color);
      if(rng(2))box(x+6,y-7,1,6,color);
      if(j)box(x,y,width,1,tint(0xd6f4ff,0xffc48b,0x80689c));
      for(let u=4;u<width-2;u+=4)for(let v=y+3;v<76;v+=5){
        const bright=rng(8)<(1+mix*2);
        box(x+u,v,2,2,bright?['#ffdd88','#87f5f4','#ff9791'][rng(3)]:'#21274657');
      }
      x+=width+rng(4);
    }
    // Open lattice tower on the west bank.
    const tx=121,tower=tint(0x414969,0x552f60,0x251f45),edge=tint(0xff703a,0xff6e49,0xff5172);
    for(const side of [-1,1]){
      for(const dx of [0,1,2])line(tx+side*(3+dx),38,tx+side*(10+dx),76,dx===1?edge:tower);
      for(let j=0;j<5;j++){
        const y=40+j*7;
        line(tx+side*(4+j),y,tx-side*(5+j),y+7,tower);
        box(tx-5-j,y,11+j*2,1,edge);
      }
    }
    box(tx-1,10,3,18,tower);box(tx,7,1,11,edge);
    for(const y of [13,17,21])box(tx-2,y,5,1,paper);
    box(tx-5,22,11,18,tower);box(tx-8,25,17,11,tower);
    for(const y of [25,29,35,38])box(tx-7,y,15,2,edge);
    for(const y of [27,32])for(let j=-6;j<=6;j+=3)box(tx+j,y,2,2,'#fff08b');
    box(tx-3,41,7,18,tower);
    for(let j=0;j<4;j++)box(tx-1,42+j*4,3,2,'#ffe683');
    const wx=291,wy=45;
    for(let k=0;k<80;k++){
      const a=k*PI/40;
      for(const r of [23,25])line(wx+r*cos(a),wy+r*sin(a),wx+r*cos(a+.08),wy+r*sin(a+.08),r===25?'#ee4f76':'#ffac94');
    }
    for(const s of [-1,1])for(let d=0;d<4;d++)line(wx+s*d,wy,wx+s*(10+d),77,d%3?'#ffac88':tower);
    // Riverside expressway and arcade.
    box(0,76,384,24,tower);box(0,77,384,1,'#fde2b5');box(0,80,384,1,'#c88687');
    for(let i=0;i<384;i+=16) {
      box(i,82,15,12,'#2e2446');box(i+1,84,12,2,['#f05e70','#ffba66','#5edadd'][rng(3)]);
      for(let j=2;j<14;j+=4)box(i+j,87,3,5,j===6?'#956177':'#f7b576');
    }
    box(0,94,384,2,'#342947');
    for(let x=0;x<384;x+=34){
      box(x,66,1,10,tower);box(x-4,66,5,1,tower);box(x-4,67,3,1,paper);
    }
    const canal=c.createLinearGradient(0,95,0,152);
    canal.addColorStop(0,tint(0x52abc8,0xdf7e84,0x604379));
    canal.addColorStop(1,tint(0x1d749b,0x6b558a,0x143057));
    box(0,96,384,60,canal);
    for(let j=0;j<22;j++) {
      const x=rng(384),color=['#ffe79355','#ff976f55','#b7fff958'][rng(3)];
      for(let k=0;k<18;k++)box(x+rng(9)-4,96+rng(36),rng(9)+1,1,color);
    }
  }

  function moving(c,t,hour) {
    const {box,oval,line,spark}=brush(c);
    const dark=lightAt(hour).mix>1.3;
    for(let i=0;i<16;i++){
      const angle=t*.055+i*PI/8,x=291+round(25*cos(angle)),y=45+round(25*sin(angle));
      line(291,45,x,y,'#ff9995b5');
      box(x-2,y-1,5,4,ink);box(x-1,y,3,2,i%2?'#ff5176':'#ffad50');
      box(x-1,y,2,1,paper);
    }
    oval(291,45,4,4,'#f45171');oval(291,45,2,2,paper);
    if(floor(t*2)%2===1)spark(121,7,'#fff2a2');
    if(!dark)for(let i=0;i<5;i++){
      const x=floor((t*8+i*11)%470)-70,y=21+round(sin(t*.5+i)*5)+i*3;
      const dy=round(sin(t*3+i)*2);
      line(x-3,y+dy,x,y,dark?paper:ink);line(x,y,x+3,y+dy,dark?paper:ink);
    }
    for(let i=0;i<4;i++){
      const x=floor((t*24+i*116)%454)-38;
      c.save();if(i%2){c.translate(384,2);c.scale(-1,1)}
      box(x+3,69,14,5,ink);box(x,72,21,4,ink);
      box(x+5,70,5,2,'#699db4');box(x+11,70,5,2,'#bedfea');
      box(x+8,67,5,2,'#ffbd39');box(x,73,2,2,'#ff4859');
      box(x+19,73,2,2,paper);box(x+3,74,14,1,i%2?'#4b647e':'#e99846');
      for(const u of [4,15])box(x+u,75,2,2,'#161934');
      if(dark)box(x+21,74,7,1,'#ffeb8988');c.restore();
    }
    for(let i=0;i<100;i++){
      const x=(i*53+floor(sin(i+t*.8)*5)+384)%384,y=97+i*79%37;
      box(x,y,2+i%8,1,sin(i+t*2)>.72?'#fff6c8ae':'#28205447');
    }
    const bx=round(t*7%466)-58,by=107+round(1.1*sin(t*2));
    box(bx-4,by+6,42,2,'#bdf9ed');box(bx-9,by+8,19,1,'#bdf9ed');
    box(bx+5,by-4,25,7,ink);box(bx+3,by-5,29,2,'#ff6a50');
    for(let j=0;j<4;j++)box(bx+6+j*6,by-2,5,4,'#ffde87');
    box(bx+1,by+2,36,3,ink);box(bx+3,by+5,31,1,ink);box(bx+1,by+2,36,1,paper);
    box(bx+17,by-9,1,4,ink);box(bx+12,by-10,6,3,'#f3575f');
    if(dark){
      // Occasional passing meteor with a short, fading trail.
      const f=t%38;
      if(f<1.7){
        const x=70+floor(t/38)%4*51+f*27,y=f*10;
        for(let i=1;i<15;i+=2)box(x-i,y-i*.4,2,1,i<5?'#fff3ab':'#f8afd580');
        if(f<1.5)spark(x,y,paper,1);
      }
    }
  }

  function promenade(c,hour,quiet) {
    const {box,oval,line,stamp}=brush(c),{tint,mix}=lightAt(hour),rng=random(619);
    const shade=tint(0x886453,0x874d58,0x3e3450);
    box(0,137,384,79,shade);
    const tiles=[tint(0xe7b880,0xca8474,0x514965),tint(0xf1c28e,0xda9070,0x574c6a),
      tint(0xeebd88,0xd18a72,0x5c5071),tint(0xf3c28e,0xd58b70,0x54496a)];
    for(let j=0;j<13;j++)for(let i=-j%2*9;i<384;i+=18){
      const y=139+j*6;
      box(i,y,17,5,tiles[rng(4)]);
      if(rng(4)===0)box(i+1+rng(6),y+1,rng(6)+2,1,'#fff4ca44');
      if(rng(4)===0)box(i+1+rng(13),y+3,2,1,'#31264326');
    }
    for(let x=0;x<384;x+=11) {
      box(x,124,2,15,ink);box(x,125,1,14,'#725974');
      if(x%4===0){box(x-1,122,4,16,ink);box(x,123,2,14,'#8c6876');box(x-1,121,4,2,paper)}
    }
    for(const y of [125,133]){
      box(0,y,384,3,ink);box(0,y,384,1,'#ab8080');
    }
    box(0,138,384,2,shade);box(0,140,384,1,'#ffedb999');
    // Plane trees and low riverside planters.
    const leaves=[tint(0x1c5954,0x3d4a54,0x192b41),tint(0x338264,0x81634a,0x1e4450),
      tint(0x6db859,0xcb8749,0x2d6159),tint(0xb6de68,0xfbb854,0x49835d)];
    function tuft(x,y,r) {
      oval(x,y,r,r-1,leaves[0]);oval(x,y-2,r-1,r-2,leaves[1]);
      oval(x-1,y-3,r-2,r-3,leaves[2]);
      for(let i=0;i<r;i++){
        const u=rng(r*2-4)-r+2,v=rng(r)-r+1;
        if(u*u+v*v<=r*r)box(x+u,y+v,2+rng(3),1+rng(2),v<-r*.4?leaves[3]:leaves[1]);
      }
    }
    function tree(x,y,r){
      oval(x,y,r+6,4,'#321e4254');
      box(x-4,y-39,9,40,ink);box(x-3,y-36,5,36,'#824846');
      box(x-2,y-21,2,16,'#b6734f');box(x-7,y-2,15,3,ink);
      for(const s of [-1,1])for(let i=0;i<4;i++)line(x+i-2,y-14,x+s*r+i,y-31,'#663b41');
      for(const [a,b] of [[-1,0],[1,0],[0,0],[-.7,-.7],[.7,-.7],[0,-1.3],[-.2,-.7]])
        tuft(x+a*r,y-31+b*r,r);
    }
    tree(8,146,19);tree(377,146,19);
    if(!quiet){tree(94,142,13);tree(258,142,13)}
    function flowers(x,y,n) {
      box(x-3,y-4,n+6,7,ink);box(x-2,y-3,n+4,4,'#b8614e');box(x-2,y-4,n+4,1,'#f2995e');
      for(let i=0;i<n;i+=7)tuft(x+i,y-8,6);
      for(let i=0;i<n/2;i++){
        const u=x+rng(n),v=y-7-rng(6);
        box(u,v,2,2,[paper,'#ffb23a','#f4507b','#fa94b3'][rng(4)]);
      }
    }
    flowers(5,151,23);flowers(350,151,32);
    flowers(84,146,16);flowers(253,146,18);
    for(const x of [124,228]){
      oval(x+15,149,20,3,'#321e4244');
      for(const dx of [1,26])box(x+dx,137,3,13,ink);
      for(let j=0;j<3;j++){
        box(x,134+j*4,30,4,ink);box(x+1,134+j*4,28,3,'#ab5345');
        box(x+1,134+j*4,28,1,'#ffbc68');
      }
      box(x-2,143,34,2,'#ec8953');
    }
    const glow=(x,y,r)=>{
      for(let i=4;i>=1;i--)oval(x,y,r*i,r*i,'#ffd46c0c');
    };
    for(const x of [112,280]){
      oval(x,149,7,2,'#33234155');
      box(x-1,109,3,40,ink);box(x-3,144,7,5,ink);
      box(x-5,102,11,12,ink);box(x-3,103,7,9,mix>1?'#ffbb45':paper);
      box(x-2,104,4,7,paper);box(x,103,1,9,'#ad6741');box(x-6,101,13,2,ink);
      box(x-4,99,9,2,ink);box(x-1,97,3,3,ink);
      if(mix>1){glow(x,107,5);oval(x,151,20,6,'#fca6502a');oval(x,149,12,4,'#ffb5562a')}
    }
    if(quiet){
      // The promenade stays low in the ambient view to reveal the skyline.
      for(const x of [52,329]){
        flowers(x-17,146,34);
        for(const dx of [-18,18]){
          const u=x+dx;
          box(u-1,123,3,24,ink);box(u-3,121,7,7,ink);box(u-2,122,5,5,paper);
          box(u-2,125,5,2,'#ffb04a');box(u-1,120,3,1,ink);
          if(mix>1)glow(u,124,3)
        }
      }
    }else{
    // Takoyaki stand, with a tiny octopus on its red-and-cream awning.
    const red='#dd3544', orange='#fa6044',wood='#863c43', ochre='#e38340';
    oval(53,149,35,5,'#331c4355');
    box(25,109,55,41,ink);box(27,110,51,35,wood);box(30,116,45,18,'#ffc561');
    box(34,116,37,16,'#703348');box(36,116,33,16,'#ff944b');
    for(let i=0;i<4;i++){
      box(36+i*8,118,7,7,'#9d283a');box(39+i*8,120,2,3,paper);
    }
    box(23,132,58,5,ink);box(24,132,56,2,'#ffbe63');
    for(let x=28;x<77;x+=5)box(x,137,4,10,ochre);
    box(25,147,55,2,wood);box(28,138,48,1,'#fbab53');
    for(let x=32;x<73;x+=8){
      box(x,130,7,2,ink);oval(x+3,129,3,2,'#984027');box(x+2,127,3,1,paper);
    }
    for(const x of [26,78]) {
      box(x,115,1,10,ink);oval(x,125,4,6,ink);oval(x,125,3,5,red);
      box(x-2,122,2,5,'#ff9953');box(x-2,126,5,1,'#912338');
      if(mix>1)glow(x,125,3);
    }
    box(24,104,56,13,ink);box(21,111,62,4,ink);
    for(let i=0;i<10;i++){
      const x=22+i*6,color=i%2?paper:orange;
      box(x,110,6,7,color);box(25+i*5.4,105,6,5,color);
      box(x+1,117,4,1,i%2?'#ffbf69':red);box(x+1,116,4,1,i%2?'#ffdb90':red);
    }
    box(29,102,46,3,ink);box(30,102,44,1,red);
    oval(52,97,10,10,ink);oval(52,97,9,9,red);oval(52,95,8,7,orange);
    for(let x=44;x<=61;x+=5)oval(x,104,2,2,orange);
    for(const x of [48,55]){box(x,94,2,4,ink);box(x,94,1,1,paper)}
    oval(52,100,3,2,paper);box(51,99,3,2,red);box(46,91,5,1,'#ffba73');
    // Public restrooms.
    oval(330,149,34,5,'#33214655');
    box(301,108,56,42,ink);box(303,108,52,40,'#4e8c97');
    for(let x=304;x<356;x+=6)box(x,119,4,28,'#72b0aa');
    box(298,104,62,11,ink);box(300,105,58,8,'#278082');box(300,105,58,2,'#8fdbc5');
    box(304,101,50,3,ink);box(305,101,48,2,'#32797a');
    for(const x of [308,333]){
      box(x,119,17,30,ink);box(x+1,120,15,28,'#31647b');box(x+2,120,13,4,'#b8f4e2');
      box(x+13,134,2,2,paper);box(x+3,128,3,3,paper);
      box(x+3,132,3,5,paper);box(x+2,137,1,3,paper);box(x+6,137,1,3,paper);
      if(x>310)box(x+2,135,5,2,paper);
    }
    box(318,102,22,14,ink);box(319,103,20,12,'#176578');
    stamp(322,106,['#...#...###.','#...#..#...#','#...#..#....','#.#.#..#....','#.#.#..#...#','.#.#....###.'],{'#':paper});
    for(const x of [302,354])box(x,116,3,2,paper);
    if(mix>1)glow(328,109,3);
    }
    // Stone basin.
    oval(194,150,27,5,'#331c4355');oval(194,144,23,7,ink);box(171,139,47,6,ink);
    oval(194,143,22,6,'#647084');box(172,139,45,5,'#94a3a6');
    for(let j=0;j<8;j++)box(175+5*j,142,1,4,'#60627a');
    oval(194,140,23,6,'#ffe3b3');oval(194,140,21,5,'#1b608e');oval(194,141,20,4,'#45d2e3');
    oval(194,141,6,2,'#4284ac');box(191,131,7,10,ink);box(192,131,5,10,'#b1d0cd');
    oval(194,130,10,4,'#557891');oval(194,129,10,3,'#ffefc5');oval(194,129,8,2,'#33b4ca');
  }
  function sparkle(c,t,hour,quiet) {
    const {box,line,oval,spark}=brush(c);
    for(const side of [-1,1]){
      for(let k=0;k<15;k++){
        const u=(k/15+t*.93)%1,y=129-34*u*(1-u)+12*u*u;
        box(194+side*(8+9*u),y,2,2,k%3===0?'#81edff':'#e5ffff');
      }
      for(let k=0;k<15;k++){
        const u=(k/15+t*.8)%1;
        box(194+side*5*u,128-52*u*(1-u),2,2,k%3===1?'#f9ffff':'#6bdeff');
      }
      const dx=side*(15+sin(t*5));
      box(192+dx,141,5,1,'#ffffffba');box(194+dx,139+sin(t*6),2,1,paper);
      if(!quiet)for(let j=0;j<4;j++){
        const y=(t*5+3*j)%11;
        box(53+side*10+sin(t*5+j),127-y,2,2,'#fff4d661');
      }
    }
    for(let i=0;i<10;i++) {
      const x=(i*151+t*3)%384,y=93+sin(t*.5+i*13)*16;
      if(lightAt(hour).mix>1.1&&sin(t*3+i)>0){
        oval(x,y,2,2,'#ffdf4033');box(x,y,1,1,paper);
      }else if(i%3===0) {
        const v=(t*7+i*24)%75;
        box(x+4*cos(t+i),83+v,2,1,'#ffcf84');
      }
    }
    // Cat on the bench.
    const x=136;
    line(x+3,139,x+9,138,ink);line(x+9,138,x+11,134+sin(t*2)*2,ink);
    oval(x,139,5,3,ink);box(x-6,133,7,6,ink);box(x-6,131,2,2,ink);box(x-1,131,2,2,ink);
    if(t%5>.16)for(const dx of [-5,-2])box(x+dx,135,1,1,'#ffcf54');
    box(x-5,138,4,2,paper);
    if(sin(t*2)>.5)spark(196,115,'#edffff',1);
  }

  // Indigo, white, tailored navy, pumpkin, violet and a green hoodie.
  // The silhouette, hair and accessories also distinguish each driver.
  const crew=[
    ['#3387bd','#1b3a60','#2b263a','#4b4a65','#ffb578','#b8694a'],
    ['#fff5db','#89add1','#342535','#5a3840','#ffce99','#d1805c'],
    ['#37557e','#26324b','#352332','#744445','#efaf7c','#ab5c49'],
    ['#ed8043','#8e3840','#322239','#594155','#ffbd84','#c36a4b'],
    ['#a068ce','#4f365e','#271d35','#513743','#f6b881','#bb6849'],
    ['#51c492','#26625c','#2e223c','#52405f','#ffcb96','#cb7356']
  ];
  const bangs=[
    ['.....#...##.......','...##HH##HH#.#....','..#HHHLHHHHH#H#...','.#HHHHHHHLLHHHH#..',
      '#HHLLHHLLHHHHHHH#.','.HHHHHHHHHHHHHHLH#','#HHHHHHHHHHHHHHHH#','#HHH#HHH#HHHH#HHH#',
      '#HH#.HH#..#HH.#HH#','#HH..#......#..HH#','#H#............#H#'],
    ['.......####.......','....###HHHH###....','...#HHLHHHHHHH#...','..#HLLHHHLHHHHH#..',
      '.#HHHHHHHHHLLHHH#.','#HHHHHHHHHHHHHHHH#','#HHHHHHHHHHHHHHLH#','#HHHHHHHHHHHHHHHH#',
      '#HHH#HHH#HHHH#HHH#','#HH#.HH#.#HH#.#HH#','#HH..H....H....HH#'],
    ['.......##..##.....','....###HH##HH##...','..##HHHHHH#HHHH#..','.#HHHLLHHH#HLHHH#.',
      '.#HLLHHHH#.#HLLHH#','#HHHHHHH#...#HHHH#','#HLHHHH#.....#HHH#','#HHHHH#.......#HH#',
      '#HHH##.........#H#','#HH#...........#H#','#HH............#H#'],
    ['..................','.....########.....','...##HHHHHHHH##...','..#HLLHLHHLLHHH#..',
      '.#HHHHHHHHHHHHHH#.','#HHHHHHHHHHHHHHHH#','#HHHHHHHHHHHHHHHH#','#HHH#HHHHHHH##HHH#',
      '#HH#..###......HH#','#HH............HH#','#H#............#H#'],
    ['.......###........','....###CCCC###....','...#CCCCCCCBBB#...','..#CCWWCCCCCCBB#..',
      '.#CCCCCCCHCCCCBB#.','.#BCCCCCCCCCCCBB#.','.#BBBBBBBBBBBBBB##','#H#CCCCCCCCCCCCCCC',
      '#HH###############','#HH............HH#','#H#............#H#'],
    ['..........##......','.....#####HH#.....','...##HHHHHHHH##...','..#HHHHHHLLHHHH#..',
      '.#HHHHLLHHHHHHHH#.','#HHHLLHHHHHHHLHHH#','#HHHHHHHHHHHHHHHH#','#HHHHHHHHHHHHHHHH#',
      '#HHHHHHHHHHH##HHH#','#HHHHHHHHH#...#HH#','#HHHHH###......HH#','#HHH##.........#H#']
  ];
  const symbols={
    food:['....##....','...#ww#...','..#wwww#..','.#wwwwww#.','.#wwwwww#.','#ww####ww#','#ww####ww#','.########.'],
    water:['....bb....','....wb....','...wwbb...','..bwbbbb..','.bwbbbbbb.','.bwbbbbbb.','.bbbbbbbb.','..bbbbbb..','...bbbb...'],
    toilet:['#...#.###.','#...##...#','#...##....','#.#.##....','#.#.##...#','.#.#..###.'],
    clean:['......bb..','...w..bb..','..www.....','...w.wwww.','.....w..w.','.bbb.wwww.','bwwbb.....','bbbbb.....']
  };
  const dyes=[null,['#8a4228','#e38b53'],['#da7c19','#ffe785'],['#b62e67','#ff98ba'],
    ['#2867b5','#6ee3f5'],['#a3a6ce','#fff7e4']];
  const outfits=[null,['#e6454d','#912343'],['#2f98cd','#1d3a71'],['#72369a','#351e52'],
    ['#f7b149','#9b4433'],['#2c3551','#131827']];
  const bare=[0,0,0,0,0,0];
  function look(p){
    return Array.isArray(p?.style)?w.TNSalon?.clean(p.style)||bare:bare
  }
  function head(c,id,blink,weak,smile,p={},style=bare) {
    const {box,stamp,line,oval}=brush(c);
    const [hair,dye,,hat,eyes,extra]=style;
    const [H,L]=dyes[dye]||crew[id].slice(2,4);
    const S=p.zombie?'#9dc477':crew[id][4],D=p.zombie?'#417458':crew[id][5];
    const wide=id===3?1:0,slim=id===2?1:0,broken=(p.injury&2)!==0;
    if(broken){
      // A jagged cutout shows the actual background, never painted gore.
      c.save();c.beginPath();c.rect(-16,-10,32,14);
      for(let j=0;j<13;j++)c.rect(-16,4+j,16+[5,4,2,2,3,0,1,0,1,1,0,2,2][j],1);
      c.clip()
    }
    box(-8-wide,5,16+2*wide,9,ink);box(-7-wide,13,14+2*wide,3,ink);box(-5+slim,16,10-2*slim,1,ink);
    box(-7-wide,5,14+2*wide,8,D);box(-6-wide,12,12+2*wide,3,D);box(-5+slim,14,10-2*slim,2,D);
    box(-6,6,13,7,S);box(-5-wide,11,11+wide,4,S);
    for(const x of [-9,7]){
      box(x,10,2,4,ink);box(x+1,11,1,2,D);
    }
    const tint={'#':ink,H,L,C:'#f9d19c',B:'#b57659',W:paper};
    const cut=hair?[0,2,5,3,1,0][hair]:id===4&&(hat||dye)?0:id;
    stamp(-9,0,bangs[cut],tint);
    if(hair===1){
      stamp(-8,-3,['...##...##...##.','..#HH###HH###H#.','.#HLHHHLHHHHH#..','#HLHHHHHHHHHHH#.','.HHH#HHHH#HLHHH.'],tint)
    }else if(hair===2){
      stamp(-6,-3,['...########..','..#HHHHHHHH##','.#HLLLHHHHHHH','#HLHHHHHHHHH.','HHHHHHHHHH...'],tint)
    }else if(hair===3){
      stamp(-9,0,['.....########.....','...##LLLLLLHH##...','..#HHHLLLLHHHHH#..','.#LHHHHHHHHLLHHH#.'],tint);
      for(const u of [-8,7])box(u,6,2,3,H)
    }else if(hair===4){
      for(const [x,y] of [[-6,5],[-4,2],[0,3],[4,2],[6,5]]){
        oval(x,y,4,4,ink);oval(x,y,3,3,H);box(x-1,y-2,3,1,L)
      }
    }else if(hair===5){
      oval(-3,-2,4,3,ink);oval(-3,-2,3,2,H);box(-5,-3,4,1,L);
      box(-6,0,7,1,'#e65f42');box(-10,5,3,9,H);box(-9,6,1,5,L)
    }
    if(hat===1||hat===4){
      const k=hat===4?'#235591':'#af2349',d=hat===4?'#3392d1':'#ea4a54';
      oval(0,3,9,6,ink);oval(0,3,8,5,k);oval(-1,2,6,4,d);
      box(-9,3,19,4,ink);box(-8,4,17,2,k);
      if(hat===4){box(-2,-1,4,4,paper);box(-1,0,2,2,k);box(4,6,8,2,ink);box(5,6,6,1,d)}
      else{oval(0,-3,2,2,paper);for(let x=-7;x<=8;x+=3)box(x,4,1,2,'#ff8565')}
    }else if(hat===2){
      stamp(-7,-4,['#......#......#','#L#...#L#...#L#','#HH###HHH###HH#','#HLHHHHLHHHHHH#','#HH#HH#C#HH#HH#','#LLLLLLLLLLLLL#','###############'],
        {'#':ink,H:'#ec9c2d',L:'#ffee80',C:'#d22e54'})
    }else if(hat===3){
      for(const u of [-8,3])stamp(u,-4,['..#...','.#H#..','.#HH#.','#HLLH#','#HLLH#','#HHHHH'],{'#':ink,H,L:'#ff9393'})
    }else if(hat===5){
      box(-7,-5,14,9,ink);box(-6,-4,12,6,'#51436e');box(-5,-4,2,6,'#756995');
      box(-6,1,12,2,'#c83965');box(-10,3,20,2,ink);box(-8,3,4,1,paper)
    }
    if(id===4){
      if(cut===4)box(9,7,2,1,ink);
      box(-8,13,1,2,paper);
      box(-2,15,5,1,H);box(-1,14,3,1,H);
    }
    for(const s of [-1,1]){
      const x=s<0?-4:3;
      if(id===4&&!eyes){
        box(x-2,9,6,4,ink);box(x-1,10,4,2,'#8f503a');
        box(x-1,10,2,1,'#ffd275');box(0,10,2,1,ink);
      }else {
        if(id===0||id===2){box(x-1,9,3,1,H);box(x+(s<0?2:-2),10,1,1,H)}
        if(weak){box(x,10,2,1,ink);box(x+s,11,2,1,ink);box(x,12,2,1,ink)}
        else if(blink||smile){box(x-1,11,3,1,ink);if(smile)box(x,10,1,1,ink)}
        else {box(x,10,2,id===3?2:3,ink);box(x,10,1,1,paper)}
      }
      if(id!==2)box(s<0?-6:5,13,2,1,p.zombie?'#607746':'#e87c62');
      if(eyes===1){
        box(x-2,9,6,1,ink);box(x-2,13,6,1,ink);
        box(x-3,10,1,3,ink);box(x+3,10,1,3,ink);box(-1,10,2,1,ink);box(x-1,10,1,1,paper)
      }else if(eyes===2||eyes===4){
        box(-7,9,14,2,ink);box(x-2,10,6,3,ink);box(x-1,13,4,1,ink);
        box(x-1,10,4,1,eyes===4?'#4cece0':'#9366b3');box(x-1,11,2,1,paper)
      }else if(eyes===3&&s<0){
        line(-8,8,5,13,ink);oval(-4,11,3,2,ink);box(-5,10,2,1,L)
      }else if(eyes===5){
        box(x-2,10,6,2,'#ef9b22');box(x,8,2,6,'#ffcf54');box(x,10,2,2,paper);box(-1,10,2,1,'#ef9b22')
      }
      if(extra===1){
        const u=s<0?-11:8;box(u,8,4,6,ink);box(u+1,9,2,4,'#49c7d4');box(u+1,9,2,1,paper)
      }
    }
    if(id!==4){
      box(-1,14,3,1,'#863e40');
      if(id===5||smile){box(-2,13,5,1,'#92394a');box(-1,13,3,1,paper)}
      if(weak)box(0,13,1,1,'#863e40');
    }
    if(p.zombie){
      box(-6,9,5,4,'#31233d');box(-5,10,2,2,'#ffea49');box(-5,10,1,1,paper);
      box(-2,14,4,2,ink);box(-1,14,1,1,paper);box(-6,7,3,1,'#557b44')
    }
    if(broken){
      for(let j=0;j<13;j++)box([4,3,1,1,2,-1,0,-1,0,0,-1,1,1][j],4+j,1,1,ink);
      c.restore()
    }
  }
  // The six silhouettes are a palette, not an identity. A new neighbour
  // keeps their full member index for ownership, names and simulation.
  const spriteFor=id=>Number.isSafeInteger(id)&&id>=0?id%crew.length:0;
  function driver(c,p,member,t,selected) {
    if(p.below)return;
    const i=spriteFor(member);
    const style=look(p),[, ,dress,hat,,extra]=style;
    const {box,oval,line,stamp,spark}=brush(c),[coat,trim]=outfits[dress]||crew[i];
    const skin=p.zombie?'#86b26e':crew[i][4];
    const riding=p.vehicle&&!p.action&&!p.weak&&w.TNInteriors?.ride;
    const x=round(p.x),y=round(p.y)-(riding?3:0),clock=t+i*1.51;
    const weak=p.weak&&!p.walking, stride=p.walking&&!riding?round(2*sin(13*clock)):0;
    const bob=weak?5:p.walking?-abs(stride):sin(clock*2.5)>.48?-1:0;
    const caring=Object.hasOwn(symbols,p.action);
    c.save();c.translate(x,y);if(p.dir<0)c.scale(-1,1);
    if(extra===3){
      for(const s of [-1,1])for(let j=0;j<3;j++){
        line(3*s,-7-j*2,(8+j*2)*s,-8-j*4,'#5b8dac',3);
        line(3*s,-8-j*2,(8+j*2)*s,-9-j*4,paper,2)
      }
    }
    if(extra===5||p.zombie){
      for(let j=0;j<5;j++){
        const u=round(cos(clock+j*3)*13),v=-3-floor((clock*9+j*7)%29);
        spark(u,v,p.zombie?'#aff36d':'#ffce46',1)
      }
    }
    if(selected){
      oval(0,-1,15,5,'#ffd64555');oval(0,-1,13,4,'#fff48d');oval(0,-1,11,3,'#f99c35');
      if(sin(t*7)>.4)spark(12,-6,paper,1);
    }
    oval(0,-1,10,2,'#2d203580');
    for(const s of [-1,1]){
      const u=(s<0?-5:0)+s*stride,k=weak?1:Math.min(0,s*stride);
      box(u,-7,5,7+k,ink);box(u+1,-6,3,4+k,'#3c4765');box(u+1,-2+k,5,2,ink);
      box(u+2,-2+k,3,1,i===2?'#855757':paper);
    }
    c.translate(0,bob);
    const size=i===3?6:5;
    box(-size,-16,2*size,11,ink);box(-size+1,-15,2*size-2,9,trim);
    box(-size+2,-14,2*size-3,7,coat);
    if(dress===1){
      line(-4,-14,-1,-6,ink);line(3,-14,1,-6,ink);box(-4,-9,9,2,paper)
    }else if(dress===2){
      box(-4,-13,8,2,paper);box(0,-13,1,7,ink);box(-4,-8,8,1,trim)
    }else if(dress===3){
      line(-4,-14,1,-8,'#eea6ce',2);line(3,-14,-2,-8,paper);
      box(-5,-9,10,2,'#efa838');box(-3,-9,2,2,'#ec5c54')
    }else if(dress===4){
      box(-3,-12,6,7,'#346aa7');box(-3,-12,1,1,paper);box(2,-12,1,1,paper);
      box(-2,-9,4,2,'#212e59')
    }else if(dress===5){
      box(-2,-14,4,5,paper);box(-3,-13,6,2,'#e34d56');box(0,-8,1,1,'#ffc774')
    }else if(i===0){
      box(-3,-14,6,8,ink);line(-2,-13,0,-10,paper);line(2,-13,0,-10,paper);box(0,-9,1,1,paper);
    }else if(i===1){
      line(-4,-14,2,-6,ink);line(-3,-14,3,-6,ink);box(1,-9,4,3,'#5a4b51');
    }else if(i===2||i===3){
      box(-2,-14,5,5,i===2?paper:'#223149');box(-1,-11,3,5,i===2?paper:'#223149');
      box(0,-12,1,6,i===2?'#a82742':'#446582');
      if(i===2){box(-1,-13,3,2,'#dd4354');box(2,-10,2,1,paper)}
    }else if(i===4){
      box(-2,-13,5,6,ink);box(-1,-12,3,1,paper);box(0,-8,1,1,paper);
    }else {
      box(-7,-16,14,4,trim);box(-6,-15,12,2,coat);
      for(const x of [-2,2])box(x,-13,1,4,paper);
      box(-3,-8,6,2,trim);
    }
    if(extra===4){line(-5,-14,4,-6,'#59332e',2);box(1,-9,6,5,ink);box(2,-8,4,3,'#d1763d');box(3,-8,2,1,paper)}
    for(const s of [-1,1]) {
      const u=s<0?-size-2:size-1,v=s*stride;
      if(s<0&&(p.injury&1)){
        box(u,-14,4,4,ink);box(u+1,-13,2,2,trim);box(u,-11,2,1,paper);continue
      }
      box(u,-14,4,8+v,ink);box(u+1,-13,2,6+v,coat);
      box(u+1,-9+v,2,2,skin);
    }
    if(extra===2){
      box(-7,-15,13,3,'#ed344e');box(-4,-14,9,1,'#ffa36a');
      line(-5,-13,-10,-10+round(sin(t*7)*2),'#e83345',2)
    }
    c.save();c.translate(weak?2:0,-30+(weak?2:0));
    head(c,i,clock%3.6<.16,weak,caring,p,style);
    if(p.talking&&!weak&&!caring&&!p.zombie&&!p.injury&&sin(13*t)>.04){
      box(-1,13,3,2,'#732e48');box(0,14,2,1,'#f3888c')
    }
    c.restore();
    if(caring){
      const v=sin(clock*6)>.1?-16:-12;
      if(p.action==='food'){
        stamp(1,v,symbols.food,{'#':ink,w:paper});box(5,v+5,3,2,skin);
      }else if(p.action==='water'){
        box(2,v-1,3,2,paper);box(3,v+1,6,6,'#0d6cab');box(4,v+1,4,5,'#6ce2f6');box(5,v+2,3,2,paper);
      }else if(p.action==='toilet'){
        box(-10,-16,21,15,ink);box(-9,-15,19,13,'#2d797e');box(-9,-14,19,1,'#6fb3b5');
        box(-3,-10,6,5,paper);box(-2,-12,4,3,paper);box(-1,-11,2,1,'#2d797e');box(0,-8,1,2,ink);
      }else {
        for(let j=0;j<8;j++)oval(round(cos(j*3+t)*10),-5-floor((clock*18+j*9)%26),j%2+1,j%2+1,'#d5ffffdd');
      }
      spark(10,-24+round(sin(clock*6)*2),'#fff990',2);
      spark(-10,-16+round(cos(clock*6)*3),paper,1);
    }else if(weak){
      for(const u of [-4,2]) {
        box(u,-8,5,4,ink);box(u+1,-7,3,2,'#606986');box(u+1,-5,4,1,paper);
      }
      for(const s of [-1,1])spark(s*9,-29+round(sin(clock*6)*2*s),'#fff474',1);
      box(7,-20,2,3,'#5eeaff');
    }
    c.restore();
    if(riding)riding(c,p.vehicle,x,p.y,p.dir,p.walking?t*1000:0);
    if(p.labelled)return;
    if(p.online){
      const lv='Lv.'+Math.max(1,Math.min(999,Math.floor(Number(p.level)||1)));
      c.save();
      c.font='bold 9px system-ui,sans-serif';c.textBaseline='middle';c.textAlign='center';
      const u=Math.max(22,Math.min(362,x)),v=y-46-(hat||style[0]?5:0);
      box(u-20,v,40,13,ink);box(u-21,v+2,42,9,ink);box(u-19,v+1,38,1,'#4b917d');
      box(u-17,v+5,4,4,'#5dffc1');box(u-17,v+5,2,1,paper);
      c.fillStyle='#ceffeb';c.fillText(lv,u+4,v+6.5,28);
      c.restore()
    }else if(Object.hasOwn(symbols,p.need)&&!caring) {
      const v=y-45+round(sin(t*4))-(hat||style[0]?6:0);
      box(x-7,v,15,13,ink);box(x-8,v+1,17,11,ink);box(x-2,v+12,5,2,ink);box(x-1,v+14,3,1,ink);
      const color=weak?'#ff9b91':paper;
      box(x-6,v+1,13,11,color);box(x-7,v+2,15,9,color);box(x-1,v+11,3,2,color);
      stamp(x-5,v+(p.need==='toilet'?4:2),symbols[p.need],{'#':ink,b:'#278dda',w:p.need==='food'?'#fff':'#90dbf4'});
    }else if(selected){
      const v=y-38+bob+round(sin(t*5))-(hat||style[0]?5:0);
      for(let j=0;j<4;j++)box(x-4+j,v+j,9-2*j,1,ink);
      for(let j=0;j<3;j++)box(x-3+j,v+j,7-2*j,1,'#fff367');
    }
  }

  function foreground(c,t,hour) {
    const {box,oval,stamp}=brush(c),{mix,tint}=lightAt(hour);
    // Two little ducklings follow their mother along the curb.
    const phase=t%68;
    if(phase<27){
      c.save();
      if(floor(t/68)%2){c.translate(384,0);c.scale(-1,1)}
      for(let i=0;i<3;i++){
        const x=round(phase*17-21-i*15+sin(t*3+i)),y=206-i%2*2;
        const step=sin(i+t*12)>0;
        oval(x,y,i?4:7,1,'#3919324f');
        box(x+(step?0:-2),y-1,3,1,'#c75328');
        if(i) {
          stamp(x-3,y-6-(step?1:0),['...yy.','...yk.','y.yyyy','yyyyy.','.ooo..'],{k:ink,y:'#ffdc53',o:'#f68b28'});
        }else{
          stamp(x-6,y-9+(step?1:0),['.......ggg..','......gggkg.','......ggggoo','w.....gggg..','.wwwwwwwr...','.wbbbbrrr...','..wggbrr....','...wwww.....'],
            {k:ink,g:'#21584f',r:'#b24c2d',o:'#ffbe3c',b:'#7884a2',w:paper});
        }
      }
      c.restore();
    }
    for(let x=0;x<384;x+=19){
      box(x,210,18,6,'#362d4b');box(x,210,18,2,'#ac8377');box(x+1,210,16,1,'#ffd493');
    }
    const rng=random(37),base=tint(0x328469,0x71465d,0x1f3c59),top=tint(0x7ac559,0xd7744e,0x34756a);
    for(const [start,end] of [[0,49],[141,160],[235,253],[336,384]]) {
      for(let x=start;x<end;x+=6){
        const y=214-rng(4);
        oval(x,y,7,5,ink);oval(x,y,6,4,base);oval(x-1,y-2,5,3,top);
        box(x-2,y-4,2,1,mix>1?'#60a072':'#ffd451');
        box(x+1,y-2,2,2,[paper,'#f78595','#ffce53'][rng(3)]);
        box(x+2,y-3,2,1,'#fff3b0');
      }
    }
  }
  function surface(c) {
    const doc=c.canvas?.ownerDocument||w.document;
    const s=doc?.createElement?doc.createElement('canvas'):
      typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(384,216):null;
    if(!s)return null;
    s.width=384;s.height=216;
    return s.getContext('2d');
  }
  let cache;
  function draw(c,{people,now,hour,selected,behind,district,quiet=false}) {
    const h=floor(hour*12)/12,t=now/1000;
    const scene=w.TNScenery,id=scene?.key(district);
    if(!cache||cache.h!==h||cache.id!==id||cache.quiet!==quiet) {
      const back=surface(c),front=surface(c),frame=surface(c);
      if(back&&front&&frame){
        if(scene)scene.paint(back,id,h,lightAt(h));else sky(back,h);
        promenade(front,h,quiet);
        cache={back,front,frame,h,id,quiet};
      }else cache={h,id,quiet};
    }
    const canvas=cache.frame||c;
    c.save();c.imageSmoothingEnabled=false;
    if(cache.back)canvas.drawImage(cache.back.canvas,0,0);
    else if(scene)scene.paint(canvas,id,h,lightAt(h));else sky(canvas,h);
    if(scene)scene.animate(canvas,t,h,id,cache.back?.canvas);else moving(canvas,t,h);
    if(cache.front)canvas.drawImage(cache.front.canvas,0,0);else promenade(canvas,h,quiet);
    sparkle(canvas,t,h,quiet);
    behind?.(canvas,t);
    people.map((p,i)=>({p,i})).filter(({p})=>p).sort((a,b)=>a.p.y-b.p.y)
      .forEach(({p,i})=>driver(canvas,p,i,t,i===selected));
    foreground(canvas,t,h);
    if(cache.frame)c.drawImage(canvas.canvas,0,0);
    c.restore();
  }
  function icon(c,member,x=0,y=0,scale=1,p={}) {
    const index=spriteFor(member);
    c.save();c.translate(x,y);c.scale(scale,scale);
    const {box}=brush(c),style=look(p),[coat,trim]=outfits[style[2]]||crew[index];
    if(style[0]||style[3]){c.translate(2,4.5);c.scale(.81,.79)}
    box(4,15,14,7,ink);box(5,16,12,6,coat);box(9,16,4,5,index===2?paper:trim);
    if(index===2)box(11,16,1,6,'#dd4354');
    c.translate(11,1);head(c,index,false,false,false,p,style);c.restore();
  }
  w.TNTownArt=Object.freeze({draw,icon,driver,targets,bounds,lightAt});
})(window);

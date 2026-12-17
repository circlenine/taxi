// Original miniature illustrations for the garage, including historic Osaka designs.
// The shape and lettering face the camera even where real lamps face the kerb.
((root)=>{
  'use strict';
  const list=[
    ['milight','未来都','ffde43',1],['kankyo','関協タクシー','f7953b',1],
    ['625','625タクシー','ff8528',1],['daiichi','大阪第一交通','247ce8',1],
    ['hankyu','阪急タクシー','ab345c',2],['kintetsu','近鉄タクシー','4578c9',2],
    ['sogo','相互タクシー','ffdc35',1],['sakai','堺相互タクシー','f54537',2],
    ['nikkou','日本交通（大阪）','f54c2a',3],['tokyo','東京・日本交通','2e67ce',3],
    ['mk','大阪ＭＫ','ff5835',5],['daitaku','大タク（旧型）','e43138',4],
    ['umeda','梅田交通','f7b539',2],['daimaru','大丸タクシー','dd3836',2],
    ['daiya','ダイヤ交通','2a84ea',4],['tomoe','トモエタクシー','f04e3e',2],
    ['sakura','さくらタクシー（旧型）','ffd257',4],['kojin','個人タクシー','ffd642',5],
    ['kokusai','国際興業大阪','3ec58f',3],['tonbo','大阪トンボ交通','63c7ee',3],
    ['national','ナショナルタクシー（旧型）','ec5142',4],['toyo','東洋（旧型）','df342f',3]
  ].map(([style,name,color,tier])=>Object.freeze({style,name,color:'#'+color,tier}));
  const byStyle=new Map(list.map(item=>[item.style,item]));
  function draw(g,style,x=0,y=0,scale=1){
    const record=byStyle.get(style);
    if(!g||!record||!(scale>0))return false;
    g.save();
    try{
      g.translate(x,y);g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
      render(g,record);
    }finally{g.restore()}
    return true;
  }
  function render(g,record){
    const ink='#060d1d',paper='#fffef9',red='#c40f23',blue='#1045a7',wine='#7d1339';
    const fill=(p,c,s,w=1)=>{
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
    };
    const line=(d,c,s,w)=>fill(new Path2D(d),c,s,w);
    function oval(x,y,rx,ry,c,s,w){
      const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(p,c,s,w);
    }
    function box(x,y,w,h,r,c,s,t){
      const p=new Path2D();
      p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);
      p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();
      fill(p,c,s,t);
    }
    function word(s,x,y,h,c,w,stroke=0){
      g.textAlign='center';g.textBaseline='middle';
      g.font='900 '+h+'px Arial,"Hiragino Sans","Noto Sans CJK JP",sans-serif';
      g.fillStyle=c;g.fillText(s,x,y,w);
      if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.strokeText(s,x,y,w)}
    }
    function grad(a,b,...stops){
      const s=g.createLinearGradient(0,a,0,b);
      stops.forEach((c,i)=>s.addColorStop(i/(stops.length-1),c));return s;
    }
    function metal(w){
      const m=g.createLinearGradient(-w,0,w,0);
      ['#3e4e68','#e9fcff','#394661','#131a2b','#b2c1cd','#303950'].forEach((c,i)=>m.addColorStop(i/5,c));
      return m;
    }
    const white=grad(-60,-6,'#c5d8ef','#ffffff','#faffff','#f7fbff','#a5bdd8');
    const scarlet=grad(-59,-8,'#ffa55e','#ff5d34','#fa341a','#c6140c','#86141c');
    const lemon=grad(-59,-8,'#fff7c9','#fff357','#ffd42c','#e98704');
    const wall=grad(-59,-8,'#c6e4f5','#42556e','#202739','#0e1220','#364353');
    const dark=grad(-57,-7,'#0f4f98','#001b56','#000d36');
    const rim='#23334b';
    const glow=g.createRadialGradient(0,-31,7,0,-31,31);
    glow.addColorStop(0,record.color+'86');glow.addColorStop(.78,record.color+'44');glow.addColorStop(1,record.color+'00');
    g.save();g.translate(0,-2);g.scale(1.65,.93);g.fillStyle=glow;g.fillRect(-33,-62,66,62);g.restore();
    line('M-32-2L-26-13H26L32-2Z',metal(30),ink,1.3);
    box(-33,-4,66,4,1.8,ink);box(-30,-4,59,1,0,'#859ab0');
    const glint='M-21-43Q-9-64 17-50C4-54-12-51-21-38Z';
    function globe(c=white){
      oval(0,-32,27,27,c,rim,1.8);
      oval(0,-32,25.3,25.3,null,'#ffffff91',1.2);
    }
    function pill(w,bg=white,edge=rim){
      const r=w/2;
      box(-r,-57,w,49,16,bg,edge,2);
      box(1.5-r,-55,w-3,45,14,null,'#ffffff8c',1.2);
      line('M'+(8-r)+'-50q3-5 12-5h'+(w-39)+'q-8 4-22 4Z','#ffffffaa');
      mirror(()=>line('M'+(r-16)+'-55Q'+(r-.5)+'-55 '+(r-2)+'-36V-27',null,'#99b2cd66',2.4));
    }
    function mirror(fn){
      g.save();fn();g.scale(-1,1);fn();g.restore();
    }
    function classic(w,c,bevel=ink){
      oval(0,-33,w,25.7,c,bevel,2);
      oval(0,-33,w-2.4,23,null,'#ffffffac',1);
      g.save();g.scale(w/55,1);line('M-50-41Q-27-63 34-51Q-27-57-50-39Z','#ffffffad');g.restore();
    }
    switch(record.style){
      case 'milight':
        globe(lemon);
        oval(0,-32,21.7,21.7,grad(-54,-10,'#226ec6','#0449a1','#001b58'),'#fff9cc',1);
        word('未来都',0,-36,14,'#ffe95b',40,.55);
        line('M-17-29Q-1-27 17-29',null,'#ffe95b',1.2);
        word('MILIGHT',0,-23,7.5,paper,32);
        break;
      case '625':
        globe(grad(-59,-6,'#fff0cc','#ffab4d','#ff8b2a','#ff771b','#e04b0b'));
        oval(0,-32,24,24,null,'#3a1b23',1.55);
        word('MUJIKO',0,-50,4.2,ink,14);word('TAXI',0,-45,5.2,ink,13);
        g.save();g.translate(0,4.5);g.scale(1.13,1.11);
        line('M-8-41L-17-31C-22-19-4-20-6-31C-8-37-13-36-16-32M16-41H9L7-33C22-39 20-20 10-24L8-25',null,ink,4.4);
        line('M-5-32C-3-42 11-34 3-28L-5-19H6',null,ink,4.2);g.restore();
        break;
      case 'kankyo':
        box(-37,-25,74,22,4,white,ink,1.4);
        oval(0,-37,63,21.5,wall,ink,2);
        line('M-57-42 Q-26-65 47-49',null,'#edfbffb0',2);
        g.save();g.transform(1,0,-.16,1,0,0);
        word('Kankyo',-21,-36,22.5,paper,71,.45);g.restore();
        oval(36,-36,14.5,14,'#ff932e');
        for(let i=-9;i<=9;i+=3)box(32+Math.abs(i)*.6,-36+i,22-Math.abs(i),1.35,.45,'#273049');
        box(-34,-16,68,12,1.5,ink);
        word('5000円超 5割引',0,-9,8.5,'#ffdb94',62);return;
      case 'daiichi':
        globe(grad(-58,-8,'#7bcfff','#0579db','#024ba7','#091852'));
        word('第一',0,-31,22,paper,41,.5);break;
      case 'hankyu':
        pill(78);word('阪急',0,-32,30,wine,62,.9);return;
      case 'kintetsu':
        pill(82);word('近鉄',0,-36,27,blue,62,.8);
        line('M-27-20H-11M11-20H27',null,blue,2.2);
        word('大阪',0,-19,7,blue,15);return;
      case 'sogo':
        pill(77,lemon);word('相互',0,-32,31,red,63,1.2);return;
      case 'sakai':
        pill(88);word('堺',-27,-32,19,ink,18,.6);
        word('相互',10,-32,26,red,53,1);return;
      case 'nikkou':
        classic(52,scarlet);word('日交',0,-32,33,paper,68,1.2);return;
      case 'tokyo':
        globe();
        g.save();g.translate(0,-32);
        for(let i=0;i<5;i++){
          line('M0 1C-4 0-16-12-4-22L0-19L4-22C16-12 4 0 0 1Z',blue);
          g.rotate(2*Math.PI/5);
        }
        oval(0,0,13,13,blue);word('N',0,1,28,paper,24,1);g.restore();break;
      case 'mk':
        line('M0-7L-36-31C-62-52-20-71 0-49C20-71 62-52 36-31Z',scarlet,rim,2);
        mirror(()=>line('M0-10L34-33C55-51 20-67 0-45',null,'#ffd37b',2));
        word('MK',0,-35,29,paper,56,1.2);
        mirror(()=>{for(let i=0;i<5;i++)oval(4+i*3.3,-16-i*2.2,1,1,'#fff294')});
        return;
      case 'daitaku':
        line('M0-59L62-33L0-6L-62-33Z',scarlet,rim,1.5);
        line('M0-56L55-33L0-10L-55-33Z',null,paper,1.5);
        word('大タク',0,-33,20,paper,62,.65);return;
      case 'umeda':
        globe();oval(0,-32,21,21,null,'#ec8815',2.4);
        word('梅田',0,-35,18,'#be250f',36,.8);word('交通',0,-21,9,ink,19);break;
      case 'daimaru':
        pill(111);
        word('大丸',0,-37,26,red,64,1);word('タクシー',0,-18,11.5,ink,59);
        mirror(()=>line('M32-38H49M32-33H46',null,red,2.6));return;
      case 'daiya':
        globe();oval(0,-32,22.5,22.5,null,blue,2);
        word('ダイヤ',0,-40,12.5,red,34,.5);
        line('M-17-28L-11-34H11L17-28L0-14Z',blue);
        line('M-17-28H17M-11-33L0-14L11-33M-8-28L0-34L8-28',null,paper,1.1);break;
      case 'tomoe':
        pill(92);
        word('トモエ',0,-36,25,red,73,1);word('タクシー',0,-18,11,ink,48);return;
      case 'sakura':
        pill(111,wall);
        box(-51,-53,102,41,12,ink,'#ffcf49',2.4);
        word('さくら',0,-32,27,'#ffdd52',84,1.25);return;
      case 'kojin':
        box(-15,-59,30,10,2,metal(15),ink,1.2);
        box(-24,-53,48,44,14,lemon,ink,1.6);
        for(let i=-50;i<=-12;i+=3)line('M-20 '+i+'q20 -1 40 0',null,'#b4380c41',.75);
        word('個人',0,-33,20,'#032b70',43,.7);
        for(let i=-1;i<2;i++)word('★',i*9,-17,8,'#003ea9',8);return;
      case 'kokusai':
        classic(56,white);
        line('M-41-38Q0-58 41-38',null,'#008555',2);
        word('国際興業',0,-29,20,'#004d35',77,.6);return;
      case 'tonbo':
        pill(110);
        g.save();g.translate(-27,-32);
        mirror(()=>{
          line('M-1-2L-17-16L-18-6Z','#0093dc');line('M-1 0L-17 8L-14 14Z','#fc6237');
        });line('M0-9V15',null,ink,3);g.restore();
        word('トンボ',19,-36,17,'#153675',54,.7);word('大阪',19,-20,10,ink,26);return;
      case 'national':
        line('M-33-8V-58H-12L13-30V-58H33V-8H12L-13-36V-8Z',scarlet,ink,2);
        line('M-30-8V-55H-13L16-23V-55H30V-11H13L-16-43V-10H-30Z',null,paper,1.8);
        return;
      case 'toyo':
        globe(scarlet);word('東洋',0,-32,22,paper,45,1);break;
    }
    line(glint,'#ffffff70');
    line('M-19-18Q-5-1 17-15',null,'#ffffff4d',1);

  }
  const api=Object.freeze({list:Object.freeze(list),draw});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TNRoofSigns=api;
})(globalThis);

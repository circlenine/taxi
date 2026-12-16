/* District artwork is picked on this device. Coordinates represent public
   district centres, never a person's address. No GPS or driver is in a URL. */
(() => {
  'use strict';
  if (typeof bnArea!=='function'||typeof driveScene_!=='function') return;
  const areaBase=bnArea, sceneBase=driveScene_, plateBase=bnPlate_, captionBase=driveCaption_;
  // Public district illustrations. Radii are for artwork only, never for
  // navigating to an address or assigning a ride to a stand.
  const regions=[
    ['tennoden','天王田',34.6893,135.5514,760],
    ['hanaten','放出',34.6880,135.5630,1140],
    ['sekime','関目',34.7125,135.5468,810],
    ['noe','野江',34.7071,135.5433,780],
    ['kita-west','北新地・堂島',34.6957,135.4955,470],
    ['kita-east','北新地・曽根崎新地',34.6966,135.4991,460],
    ['tenma','天満',34.7049,135.5121,780],
    ['osaka','梅田',34.7031,135.4996,940],
    ['doton','道頓堀',34.6692,135.5026,490],
    ['namba','なんば・千日前',34.6659,135.5039,680],
    ['shinsaibashi','心斎橋',34.6734,135.5006,610],
    ['esaka','江坂',34.7587,135.4970,1050],
    ['kobe','神戸・ベイエリア',34.6826,135.1865,1600],
    ['kyoto','京都・東山',34.9985,135.7787,1450],
    ['nara','奈良公園',34.6854,135.8398,1650],
    ['kansai','関西空港',34.4347,135.2329,2500],
    ['shinosaka','新大阪',34.7338,135.5000,1100],
    ['expo','万博記念公園',34.8095,135.5314,1320],
    ['itami','大阪国際空港',34.7910,135.4425,2000],
    ['sakai','堺・旧港',34.5818,135.4625,1400],
    ['ama','尼崎・臨海部',34.6940,135.3954,2200],
    ['koshien','甲子園',34.7213,135.3616,1060],
    ['takarazuka','宝塚',34.8074,135.3471,1750],
    ['ashiya','芦屋',34.7344,135.3076,1700],
    // Approximate landmarks for the illustration only. These are not boarding directions.
    ['dojimahama','堂島浜',34.6956,135.5012,215],
    ['umeshin','梅田新道',34.6981,135.5021,158],
    ['midosuji','御堂筋・西天満',34.6971,135.5024,144],
    ['ekimae','大阪駅前第3ビル',34.6986,135.4992,152],
    ['bridge-west','道頓堀橋西側',34.6691,135.5001,106],
    ['ohatsu','お初天神',34.6992,135.5009,210],
    ['sennichi','千日前',34.6667,135.5035,170],
    ['dojima','堂島・四つ橋筋',34.6969,135.4940,192]
  ];
  const districts=[
    ['tennoden','天王田・鴫野',34.691,135.547,1100],['hanaten','放出',34.690,135.565,1550],
    ['imazato','今里',34.669,135.546,1470],['harukas','天王寺・阿倍野',34.6438,135.513,1540],
    ['noe','野江・都島',34.708,135.528,1800],['sekime','関目・森小路',34.716,135.549,1250],
    ['esaka','吹田',34.763,135.519,3100],['expo','千里',34.796,135.502,2950],
    ['itami','伊丹',34.780,135.417,2600],['ashiya','川西',34.828,135.413,2400],
    ['kobe','神戸・三宮',34.695,135.196,2200],['kyoto','京都市中心部',35.003,135.764,3200],
    ['nara','奈良市中心部',34.681,135.812,2300],['sakai','堺市中心部',34.574,135.485,2400],
    ['koshien','西宮',34.739,135.345,2200],['ama','尼崎',34.727,135.418,3700],
    ['namba','難波・日本橋',34.662,135.504,1250],['shinsaibashi','本町・心斎橋',34.682,135.501,1050],
    ['osaka','大阪駅周辺',34.7025,135.4959,1250],['tenma','天満・扇町',34.701,135.511,1210],
    ['tsutenkaku','新世界',34.652,135.506,810],['castle','大阪城・京橋',34.694,135.533,1250],
    ['tempozan','大阪港',34.654,135.434,1400]
  ];
  const catalog=new Set(regions.map(a=>a[0]));
  const stands=[
    [/^(?:(?:北?新地|北)\s*)?7(?:番|号|$|\s)/,'dojimahama'],
    [/^(?:(?:北?新地|北)\s*)?4(?:番|号|$|\s)/,'umeshin'],
    [/^(?:北?新地|北)\s*5(?!\d)/,'midosuji'],
    [/^(?:北?新地|北)\s*17(?!\d)/,'ekimae'],
    [/ガチマネ|マネープラザ|マネプラ/,'dojima'],
    [/^北?新地/,'kita-east'],[/天満|天神橋筋/,'tenma'],[/お初/,'ohatsu'],[/梅田|堂山/,'osaka'],
    [/(?:ドン|道頓堀|ミナミ|南地)\s*15(?!\d)/,'bridge-west'],
    [/ドン|道頓堀|法善寺|(?:ミナミ|南地)\s*2(?!\d)/,'doton'],
    [/アムザ|千日前/,'sennichi'],[/なんば|難波|マルイ/,'namba'],
    [/大丸|心斎橋/,'shinsaibashi'],[/江坂/,'esaka'],[/放出/,'hanaten'],[/新大阪/,'shinosaka'],
    [/関空|関西空港/,'kansai'],[/あべの|阿倍野|天王寺/,'harukas'],[/万博記念公園/,'expo']
  ];
  function standNearby(la,lo,acc){
    if(typeof placeFix==='undefined'||!placeFix||acc>80)return null;
    let nearest=null, distance=140;
    for(const pin of Object.values(placeFix)){
      if(!pin||!Number.isFinite(pin.lat)||!Number.isFinite(pin.lon))continue;
      const m=bnDistance_(la,lo,{la:pin.lat,lo:pin.lon});
      if(m+acc>140||m>=distance)continue;
      const name=String(pin.key||'').normalize('NFKC').trim();
      const hit=stands.find(([re])=>re.test(name));
      if(!hit)continue;
      // GPS cannot reliably distinguish opposite sides of a bridge if
      // the reported accuracy is wider than the road.
      if(/ドン|道頓堀|ミナミ|南地/.test(name)&&(acc>25||m>68))continue;
      const ref=regions.find(x=>x[0]===hit[1])||districts.find(x=>x[0]===hit[1]);
      if(!ref||bnDistance_(la,lo,{la:ref[2],lo:ref[3]})>2200)continue;
      distance=m;
      nearest={art:hit[1],n:name,near:true};
    }
    return nearest;
  }
  function nearest(points,la,lo,accuracy){
    let candidate=null,best=Infinity;
    for(const [art,n,y,x,r] of points){
      const d=bnDistance_(la,lo,{la:y,lo:x});
      if(d+accuracy<=r&&d<best){best=d;candidate={art,n,la:y,lo:x,r,near:true,d};}
    }
    return candidate;
  }
  bnArea=function(la,lo,accuracy=0){
    const area=areaBase(la,lo,accuracy);
    if(!Number.isFinite(area.la)||!Number.isFinite(area.lo)||!Number.isFinite(accuracy)||accuracy<0)return area;
    const pin=standNearby(la,lo,accuracy);
    const point=nearest(regions,la,lo,accuracy);
    const existing=area.landmark;
    // Keep the more general district view if the side of the bridge is unclear.
    if(!pin && point?.art==='bridge-west' && (accuracy>25||lo>=135.50032))
      return existing ? area : {...area,n:'道頓堀橋付近',far:false,landmark:{art:'doton',n:'道頓堀橋',near:true}};
    if(!pin&&existing&&(!point||bnDistance_(la,lo,existing)<point.d))return area;
    const ref=pin||point||nearest(districts,la,lo,accuracy);
    if(!ref)return area;
    return {...area,n:ref.n+'付近',far:false,landmark:ref};
  };
  driveScene_=function(area,sky){
    const art=area?.landmark?.art;
    if(!catalog.has(art))return sceneBase(area,sky);
    const night=['dawn','night','deep'].includes(sky.k);
    const picture={dojimahama:'kita-west',umeshin:'kita-east',midosuji:'kita-east',ekimae:'osaka','bridge-west':'doton',ohatsu:'kita-east',sennichi:'namba',dojima:'kita-west'}[art]||art;
    return {src:webAssetPath('img/area/'+picture+(night?'-n':'-d')+'.webp'),tint:({dawn:.28,morn:.07,eve:.25,deep:.20})[sky.k]||0};
  };
  bnPlate_=function(area,sky){
    if(!catalog.has(area.landmark?.art))return plateBase(area,sky);
    const src=driveScene_(area,sky).src;
    return '<div class="bnplate plain tn-region" aria-hidden="true"><img src="'+esc(src)+'" alt="" decoding="async"></div>';
  };
  driveCaption_=function(area){
    return area?.landmark?.near ? '周辺をイメージした風景' : captionBase(area);
  };
  document.addEventListener('error',e=>{
    const img=e.target;
    if(img?.matches?.('.tn-region img') && !img.dataset.fallback){
      img.dataset.fallback='1';
      img.src=driveAsset_('street-'+(/-n\.webp/.test(img.src)?'night':'day'));
      const cap=document.getElementById('bnSceneCaption');
      if(cap)cap.textContent='標準の街並み';
    }
  },true);
  const load=loadPlaces;
  loadPlaces=async function(...args){
    const v=await load.apply(this,args);
    if(tab==='in')refreshDriveSky_();
    return v;
  };
})();

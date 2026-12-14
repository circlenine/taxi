/* 国土数値情報を加工したオフライン地域図。詳しい出典は同じフォルダの SOURCE.txt。 */
const osakaMapSourceURL = new URL('SOURCE.txt', document.currentScript.src).href;
window.addOsakaReferenceMap = function (map) {
  const data = window.TAXI_OSAKA_MAP;
  if (!window.L || !data) throw new Error('大阪の地域図を読み込めません');
  const pane = 'osakaReference';
  if (!map.getPane(pane)) {
    const element = map.createPane(pane);
    element.style.zIndex = '230';
    element.style.pointerEvents = 'none';
  }
  const base = L.layerGroup().addTo(map);
  const names = L.layerGroup().addTo(base);
  const style = { pane, interactive:false };
  data.areas.forEach(([name, center, polygons], i) => {
    L.polygon(polygons, Object.assign({},style,{weight:1,color:'#787f85',opacity:.75,
      fillColor:['#e6e2d3','#e3e4d9','#e5dfd4','#e5e4dc'][i%4],fillOpacity:1})).addTo(base);
  });
  data.rail.forEach((lines, i) => {
    L.polyline(lines, Object.assign({},style,{color:['#637a87','#ab696b','#99754c'][i],
      opacity:.77,weight:i===0?2:1.4})).addTo(base);
  });
  const attribution = '<a href="' + osakaMapSourceURL + '" target="_blank" rel="noopener">国土数値情報（国土交通省）を加工</a>';
  if (map.attributionControl) map.attributionControl.addAttribution(attribution);
  const esc = n => n.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const label = function (point, name, station) {
    const css = station ? 'color:#2f4550;font:600 10px/14px system-ui;' : 'color:#4e514e;font:700 13px/18px system-ui;';
    const html = '<span style="display:inline-block;white-space:nowrap;text-shadow:0 0 2px #fff,0 1px 1px #fff,1px 0 1px #fff;'+css+'">'+
      (station?'● '+esc(name)+'駅':esc(name))+'</span>';
    L.marker(point,{pane,interactive:false,keyboard:false,icon:L.divIcon({className:'osaka-map-label',html,iconSize:[0,0],iconAnchor:[0,7]})}).addTo(names);
  };
  const update = function () {
    names.clearLayers();
    const zoom=map.getZoom(), bounds=map.getBounds(), occupied=[];
    function place(point,name,station){
      if (!bounds.contains(point)) return;
      const {x,y}=map.latLngToContainerPoint(point);
      const width=(name.length+(station?2:0))*(station?11:14);
      if(occupied.some(b=>x<=b.x+b.width+8 && x+width>=b.x-8 && Math.abs(y-b.y)<20)) return;
      occupied.push({x,y,width});label(point,name,station);
    }
    if(zoom<=14) data.areas.forEach(([name,point])=>place(point,name,false));
    if(zoom>=11) data.stations.forEach(([lat,lng,name])=>place([lat,lng],name,true));
  };
  map.on('zoomend moveend',update);
  base.on('remove',()=>{map.off('zoomend moveend',update);if(map.attributionControl)map.attributionControl.removeAttribution(attribution);});
  map.whenReady(update);
  return base;
};

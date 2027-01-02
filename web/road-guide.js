// 住吉・住之江警察署／住吉大社「令和9年 住吉大社初詣交通規制図」。
// The source is north-left. Both schematics below use north-up and omit side streets.
// The evergreen PDF URL changes each year. Keep a dated link beside the official one.
(function (w) {
  'use strict';
  const shrine = 'https://sumiyoshitaisha.net/newyear/';
  const yearMap = 'https://travel.watch.impress.co.jp/img/trw/docs/2168/272/html/02_o.jpg.html';
  const time = stamp => Date.parse(stamp + ':00+09:00');
  const parkingFrom = time('2026-12-31T00:00');
  const parkingUntil = time('2027-01-04T00:00');
  const windows = [
    {from:time('2026-12-31T23:00'), until:time('2027-01-01T19:00'), area:'wide',
      when:'12/31 23時〜1/1 19時頃', voice:'12月31日23時から1月1日19時ごろまで'},
    ...[2,3].map(d => ({from:time('2027-01-0' + d + 'T10:00'), until:time('2027-01-0' + d + 'T19:00'),
      area:'shrine', when:'1/' + d + ' 10時〜19時頃', voice:'1月' + d + '日10時から19時ごろまで'}))
  ];

  function card(now = Date.now()) {
    if (!(now >= parkingFrom && now < parkingUntil)) return null;
    // An approximate end never establishes that the police have reopened a road.
    const period = windows.find(p => now < p.until);
    const active = !!period && now >= period.from;
    const safety = '現地の標識と警察の誘導に従ってください。';
    const detail = period
      ? period.when + 'は指定区域で車両通行禁止の予定です。区域内の居住者用・事業所用車両などに例外があります。'
      : '1月3日の交通規制は19時頃までの予定です。実際の解除は未確認です。';
    return {
      kind:'road', guide:'sumiyoshi', area:period?.area || 'parking', urgent:active,
      label:active ? '規制予定時間内' : period ? '次の規制予定' : '初詣・駐車場',
      title:period ? '住吉大社周辺' : '住吉大社',
      meta:period?.when || '1/3まで駐車場閉鎖',
      note:period ? '区域内は原則通行禁止' : '道路の解除は未確認',
      line:period ? '駐車場は1/3まで閉鎖' : '現地の標識を確認',
      detail:detail + '神社駐車場の閉鎖は12月31日から1月3日まで。' + safety,
      url:shrine,
      speech:(period
        ? '住吉大社周辺。' + period.voice + '、指定区域は原則として車両通行禁止の予定です。'
        : '住吉大社の駐車場は1月3日まで閉鎖です。道路の規制解除は未確認です。') + safety
    };
  }

  // Draw only the features necessary for orientation. These are not routable polygons.
  const mark = (x,y,r=3.4) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#0d1c30" stroke="#d5ebff" stroke-width="2"/>';
  const text = (x,y,value,size=14,color='#e4f2ff') =>
    '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size +
    '" fill="' + color + '" stroke="#0a192c" stroke-width="3" paint-order="stroke">' + value + '</text>';
  const north = (x,y) => '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 -13L6 2L0 -1L-6 2Z" fill="#eff8ff"/>' +
    text(0,16,'北',12) + '</g>';
  function highlight(d, active) {
    return '<path d="' + d + '" fill="' + (active ? '#ff9856' : '#338276') +
      '" fill-opacity="' + (active ? '.29' : '.35') + '" stroke="' + (active ? '#ffbc71' : '#71cfba') +
      '" stroke-width="1.8"' + (active ? ' stroke-dasharray="5 3"' : '') + '/>';
  }
  function map(area, large) {
    const wide = area === 'wide', near = area === 'shrine';
    const label = wide ? '玉出・姫松・墨江一丁目・浜口を目印とする周辺の広域規制' :
      near ? '住吉大社境内周辺の規制' : '住吉大社の位置';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" class="rg-sketch" viewBox="0 0 320 ' +
      (large ? 304 : 112) + '" role="img" aria-label="' + label + 'の概略図。北が上。正確な範囲は原図で確認してください。">';
    if (!large) {
      return svg +
        '<path d="M32 0V112M0 89H320M0 13H232" stroke="#4d6481" stroke-width="5" fill="none"/>' +
        (wide ? highlight('M38 19H220L233 83H38Z',true) : '') +
        highlight('M121 31H194L208 38V65L197 72H121Z',near) +
        '<path d="M83 0V112M225 0L236 112" stroke="#9fb5cc" stroke-dasharray="3 3" stroke-width="2.6" fill="none"/>' +
        mark(83,53) + mark(229,40) + text(34,18,'国道26号',13) + text(67,43,'住吉大社駅') +
        text(260,30,'住吉東駅') + text(163,57,'住吉大社',17,'#ffdd95') +
        text(34,104,'浜口',13) + text(205,103,'国道479号',13) + north(300,57) + '</svg>';
    }
    return svg +
      '<path d="M42 0V304M0 266H320M0 49H125L215 30H320" stroke="#526b8c" stroke-width="6" fill="none"/>' +
      (wide ? highlight('M49 55H125L210 37L212 108L235 165L242 227L256 258H49Z',true) : '') +
      highlight('M125 163H200L213 169L215 192L207 204V221H137L125 211Z',near) +
      '<path d="M87 0V304M176 0L202 96L230 166V240L260 304" stroke="#9fb5cc" stroke-width="2.5" fill="none" stroke-dasharray="4 4"/>' +
      '<path d="M119 0V214L130 237V304" stroke="#73bbc8" stroke-width="2.5" fill="none" stroke-dasharray="2 3"/>' +
      mark(42,49)+mark(215,30)+mark(42,266)+mark(256,266) +
      mark(87,190)+mark(230,169)+mark(119,190)+mark(87,107)+
      text(40,38,'玉出')+text(216,19,'姫松')+text(128,27,'大阪港八尾線',12)+north(298,32)+
      text(42,80,'国道26号',13)+text(230,80,'南海高野線',13)+text(55,112,'粉浜駅')+
      text(86,145,'南海本線',13)+text(158,145,'阪堺線',13)+text(264,158,'住吉東駅')+
      text(43,185,'住吉大社駅')+text(171,191,'住吉大社',16,'#ffdf9e')+
      text(99,234,'住吉鳥居前',13)+text(41,290,'浜口')+text(151,286,'国道479号')+
      text(258,290,'墨江1丁目')+'</svg>';
  }

  function match(c) { return c?.kind === 'road' && c.guide === 'sumiyoshi'; }
  function mount(root,c) {
    const old = root.querySelector('.rg-preview');
    if (!match(c)) { old?.remove(); return; }
    const button = old || document.createElement('button');
    // The other announcements rotate independently. The map always identifies its own place and time.
    const slot = windows.find(x => x.when === c.meta && x.area === c.area);
    const caption = slot ? slot.when + ' 規制予定' : '1/3まで駐車場閉鎖';
    button.type = 'button';
    button.className = 'rg-preview';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label','住吉大社。' + caption + '。周辺図を拡大し、規制の原図を確認');
    button.innerHTML = '<span class="rg-caption"><span>住吉大社</span><span>' + caption +
      '</span></span><span class="rg-heading"><span>' +
      (c.area === 'parking' ? '周辺の目印' : '橙色は規制範囲の目安') +
      '</span><span>拡大・原図 ↗</span></span>' + map(c.area,false);
    button.onclick = () => root.querySelector('.air-more')?.click();
    if (!old) root.querySelector('.air-panel').after(button);
  }
  function detail(traffic,c) {
    if (!match(c)) return;
    const block = document.createElement('div');
    block.className = 'rg-expanded';
    block.innerHTML = '<div class="rg-heading"><span>' +
      (c.area === 'parking' ? '住吉大社の位置' : '橙色は規制範囲の目安') +
      '</span><button type="button" aria-pressed="false" class="rg-zoom">文字を拡大</button></div>' +
      '<div class="rg-view" tabindex="0" role="region" aria-label="周辺図。拡大時は左右に動かせます">' + map(c.area,true) + '</div>' +
      '<small>北を上にした略図です。進入の可否や一方通行は原図と現地の案内で確認してください。</small>' +
      '<a href="' + shrine + 'img/traffic_regulation.pdf" rel="noopener noreferrer" target="_blank">住吉大社の規制図（PDF）↗</a>' +
      '<a href="' + yearMap + '" rel="noopener noreferrer" target="_blank">令和9年の規制図（トラベル Watch 掲載）↗</a>';
    const zoom = block.querySelector('.rg-zoom'), view = block.querySelector('.rg-view');
    zoom.onclick = () => {
      const enlarged = view.toggleAttribute('data-zoom');
      zoom.setAttribute('aria-pressed', String(enlarged));
      zoom.textContent = enlarged ? '全体を表示' : '文字を拡大';
      view.scrollLeft = enlarged ? (view.scrollWidth - view.clientWidth) / 2 : 0;
    };
    traffic.append(block);
  }
  w.TNRoadGuide = Object.freeze({card, mount, detail});
})(window);

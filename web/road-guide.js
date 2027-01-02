// Special road notices use JST calendar dates, not the 16:00 ride boundary.
// Every notice carries its own source. Never borrow another date's image.
(function (w) {
  'use strict';
  const jst = t => new Date(t + 9 * 3600000).toISOString();
  const day = t => jst(t).slice(0,10);
  const md = t => jst(t).slice(5,10).replace('-','/');
  const hm = t => jst(t).slice(11,16);
  const speechTime = t => {
    const [m,d] = md(t).split('/'), [h,min] = hm(t).split(':');
    return +m + '月' + +d + '日' + +h + '時' + (+min ? +min + '分' : '');
  };
  function make(row, now) {
    const {from,until,title,hint,detail,publisher,original,image,url,id} = row;
    const active = now >= from, same = day(from) === day(until);
    const meta = row.start + '〜' + (same ? hm(until) : row.end);
    const label = active ? '規制予定時間内' : day(now) === day(from) ? '本日の規制予定' : '次の規制予定';
    const note = detail.split('。')[0];
    const safety = '実際の規制は現地の標識や警察の誘導を確認してください。';
    return {
      kind:'road', guide:id, from, until, label, title, meta, note, line:hint,
      detail:meta + 'の予定。' + detail + safety, urgent:active, url, publisher, original, image,
      speech:title + '。' + speechTime(from) + 'から' + speechTime(until) + 'ごろまでの予定です。' + note + '。' + safety
    };
  }
  function cards(now = Date.now()) {
    const source = w.TNRoad51;
    if (!Number.isFinite(now) || !source?.today) return [];
    const eligible = r => r.special && now < r.until && r.from < r.until;
    let rows = source.today(now).filter(eligible);
    // When today's last plan ends, label the next date explicitly.
    if (!rows.length) {
      const next = source.upcoming(now).filter(eligible);
      rows = next.filter(x => day(x.from) === day(next[0].from));
    }
    return rows.sort((a,b) => Number(a.from > now) - Number(b.from > now) ||
      (a.from > now ? a.from - b.from : a.until - b.until))
      .map(row => make(row,now));
  }
  const node = (tag,cls,text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if(text)el.textContent = text;
    return el;
  };
  const match = c => c?.kind === 'road' && c.guide && c.original;
  const pdf = c => /\.pdf(?:[?#]|$)/i.test(c.original);
  function sourceLink(c) {
    const link = node('a','rg-original', pdf(c) ? '規制の原本を開く（PDF）↗' : '規制の原本を開く ↗');
    link.href = c.original;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    return link;
  }
  function attachment(container,c,onError) {
    if (!c.image) return;
    const img = node('img','rg-sheet');
    img.alt = c.title + ' 交通規制図。' + c.line + '。出典 ' + c.publisher;
    img.decoding = 'async';
    img.onerror = () => {
      img.replaceWith(node('span','rg-missing','規制図を読み込めません。原本のリンクをご確認ください。'));
      onError?.();
    };
    img.src = c.image;
    container.append(img);
  }
  function mount(root, list, selected, open, failed) {
    root.querySelector('.rg-board')?.remove();
    if (!list.length && !failed) return;
    const board = node('section','rg-board');
    board.setAttribute('aria-label','交通規制の原本');
    if (failed) board.append(node('small','rg-missing',list.length ?
      '規制予定を更新できません。前回取得した原本を表示しています。' : '規制予定を取得できません。下の「詳しく」から道路情報を確認できます。'));
    root.querySelector('.air-panel').after(board);
    if (!list.length) return;
    const c = selected || list[0];
    const button = node('button','rg-preview');
    button.type = 'button';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label',c.title + '。' + c.label + '、' + c.meta + '。原本と詳細を確認');
    const caption = node('span','rg-caption');
    caption.append(node('span','',c.title), node('span','', c.meta + ' ' + c.label));
    const heading = node('span','rg-heading');
    heading.append(node('span','',c.line),node('span','rg-enlarge',c.image ? '拡大する ›' : '規制の詳細 ›'));
    button.append(caption,heading);
    attachment(button,c,()=>{heading.lastChild.textContent='規制の詳細 ›'});
    button.onclick = () => open(c);
    const credit = node('div','rg-credit');
    credit.append(node('span','','出典　'+c.publisher),sourceLink(c));
    board.append(button,credit);
    for (const other of list) {
      if (other === c) continue;
      const more = node('button','rg-other');
      more.type = 'button';
      more.setAttribute('aria-haspopup','dialog');
      more.append(node('span','',other.title + '　' + other.meta),node('span','','原本 ›'));
      more.onclick = () => open(other);
      board.append(more);
    }
  }
  function detail(traffic,c) {
    if (!match(c)) return;
    const block = node('div','rg-expanded');
    const heading = node('div','rg-heading');
    heading.append(node('span','',c.line));
    block.append(heading);
    if (c.image) {
      const zoom = node('button','rg-zoom','図を拡大');
      zoom.type = 'button';
      zoom.setAttribute('aria-pressed','false');
      heading.append(zoom);
      const view = node('div','rg-view');
      view.tabIndex=0;
      view.setAttribute('role','region');
      view.setAttribute('aria-label','交通規制図。拡大時は上下左右に動かせます');
      attachment(view,c,()=>{zoom.hidden=true});
      block.append(view);
      zoom.onclick = () => {
        const enlarged = view.toggleAttribute('data-zoom');
        zoom.setAttribute('aria-pressed', String(enlarged));
        zoom.textContent = enlarged ? '全体を表示' : '図を拡大';
        // Centre the date's printed zone, without rotating, redrawing or cropping the source.
        const [x,y] = c.guide === 'sumiyoshi-2027-days' ? [.77,.47] : [.5,.5];
        view.scrollLeft = enlarged ? view.scrollWidth*x - view.clientWidth/2 : 0;
        view.scrollTop = enlarged ? view.scrollHeight*y - view.clientHeight/2 : 0;
      };
    }
    block.append(node('small','','出典　'+c.publisher),sourceLink(c));
    traffic.append(block);
  }
  w.TNRoadGuide = Object.freeze({cards,mount,detail});
})(window);

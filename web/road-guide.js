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
  const published = new WeakSet();
  function make(row, now) {
    const {from,until,title,hint,detail,publisher,original,image,url,id} = row;
    const active = now >= from, same = day(from) === day(until);
    const meta = row.start + '〜' + (same ? hm(until) : row.end);
    const label = active ? '規制予定時間内' : day(now) === day(from) ? '本日の規制予定' : '次の規制予定';
    const note = detail.split('。')[0];
    const safety = '実際の規制は現地の標識や警察の誘導を確認してください。';
    const card = {
      kind:'road', guide:id, from, until, label, title, meta, note, line:hint,
      detail:meta + 'の予定。' + detail + safety, urgent:active, url, publisher, original, image,
      speech:title + '。' + speechTime(from) + 'から' + speechTime(until) + 'ごろまでの予定です。' + note + '。' + safety
    };
    if (url && original && publisher) published.add(Object.freeze(card));
    return card;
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
    root.querySelector('.air-panel').after(board);
    const button = node('button','rg-preview');
    button.type = 'button';
    button.setAttribute('aria-haspopup','dialog');
    if (!list.length) {
      const title = '規制予定を取得できません';
      const detail = '画面下の「詳しく」から道路情報を確認できます。';
      button.setAttribute('aria-label',title+'。確認方法を開く');
      button.append(node('span','rg-enlarge','規制情報\n取得失敗 ›'));
      button.onclick = () => open({kind:'road',label:'交通規制',title,detail,speech:title+'。'+detail});
      board.append(button);
      return;
    }
    const c = selected || list[0];
    button.setAttribute('aria-label',(failed ? '更新失敗。前回分。' : '') + c.title + '。' +
      c.label + '、' + c.meta + '。交通規制' + list.length + '件の原本と詳細を確認');
    const label = node('span','rg-enlarge');
    const shortLabel = image => failed ? '更新失敗\n前回分' :
      (image ? '規制図' : '規制') + '\n' + (list.length > 1 ? list.length + '件 ›' : image ? '拡大' : '原本 ›');
    label.textContent = shortLabel(c.image);
    button.append(label);
    if (!failed) attachment(button,c,()=>{label.textContent=shortLabel(false)});
    button.onclick = () => open(c);
    board.append(button);
  }
  function originalBlock(c) {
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
    return block;
  }
  function detail(traffic,c) {
    if (!match(c)) return;
    if (w.TNRoad51?.failed) traffic.append(node('small','rg-missing',
      '規制予定を更新できません。前回取得した原本を表示しています。'));
    traffic.append(originalBlock(c));
    const others = cards().filter(row => match(row) &&
      (row.guide !== c.guide || row.from !== c.from));
    if (!others.length) return;
    traffic.append(node('strong','rg-also','ほかの交通規制（'+others.length+'件）'));
    for (const row of others) {
      const more = node('details','rg-more');
      const summary = node('summary','',row.title);
      summary.append(node('span','',row.meta+' '+row.label));
      more.append(summary,node('p','',row.detail));
      // Keep extra full-size originals out of mobile downloads until requested.
      more.addEventListener('toggle',()=>{
        if (more.open && !more.querySelector('.rg-expanded')) more.append(originalBlock(row));
      });
      traffic.append(more);
    }
  }
  w.TNRoadGuide = Object.freeze({cards,mount,detail,isPublished:x=>published.has(x)});
})(window);

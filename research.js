(() => {
  const form = document.querySelector('form');
  const search = form.querySelector('input');
  const kind = document.getElementById('kind');
  const park = document.getElementById('park');
  const bar = document.querySelector('.result-bar');
  const status = bar.querySelector('output');
  const directory = document.getElementById('directory');
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s.・’'-]/g, '');
  const entries = [...document.querySelectorAll('.entry')].map(element => ({
    element,
    text: normalize([element.textContent, element.dataset.alias || ''].join(' ')),
    parks: element.dataset.park.split(' '),
    kind: element.dataset.kind,
    id: directory ? element.querySelector('a').hash.slice(1) : ''
  }));

  function filter() {
    const query = normalize(search.value);
    const visible = entries.filter(item => {
      const match = (!park.value || item.parks.includes(park.value)) &&
        (!kind.value || item.kind === kind.value) && item.text.includes(query);
      item.element.hidden = !match;
      if (item.element.classList.contains('book')) item.element.open = !!(match && query);
      return match;
    });
    status.textContent = visible.length ? visible.length + ' 件の項目' : '該当する項目がありません。条件を変えてください。';
    for (const section of document.querySelectorAll('.collection')) {
      section.hidden = !section.querySelector('.entry:not([hidden])');
    }
    return visible;
  }

  function archives() {
    const jump = bar.querySelector('a');
    const books = document.getElementById('bibliography');
    function update() {
      filter();
      jump.hidden = books.hidden;
    }
    function reveal() {
      const entry = document.getElementById(location.hash.slice(1));
      if (!entry?.matches('details.entry')) return;
      if (entry.hidden) form.reset();
      entry.open = true;
      entry.querySelector('summary').focus({preventScroll:true});
      entry.scrollIntoView({block:'start'});
    }
    window.addEventListener('hashchange', reveal);
    return {update, reveal};
  }

  function connections() {
    const network = document.getElementById('network');
    const frame = network.querySelector('.frame');
    const plot = frame.querySelector('.plot');
    const lines = plot.querySelector('svg');
    const hub = plot.querySelector('.hub');
    const mode = document.getElementById('mode');
    const notes = document.querySelector('.notes');
    const byId = new Map(entries.map(item => [item.id, item]));
    const narrow = matchMedia('(max-width: 699px)');
    let list = narrow.matches;
    let current = 'sea';
    let matches = entries;
    let zoom = 1, x = 0, y = 0, drag, dragged = false;

    function move(scale, dx, dy) {
      zoom = Math.max(.65, Math.min(2.2, scale));
      const limitX = plot.offsetWidth * zoom / 2;
      const limitY = plot.offsetHeight * zoom / 2;
      x = Math.max(-limitX, Math.min(limitX, dx));
      y = Math.max(-limitY, Math.min(limitY, dy));
      plot.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
    }

    function draw(note) {
      lines.replaceChildren();
      plot.querySelectorAll('a').forEach(link => link.remove());
      const neighbors = [...note.querySelectorAll('.neighbor')];
      hub.textContent = byId.get(note.id).element.dataset.short;
      // Place labels on opposing rails, with room for long Japanese names.
      const rows = Math.ceil(neighbors.length / 2);
      frame.style.height = Math.max(440, 106 * rows) + 'px';
      neighbors.forEach((link, i) => {
        const left = i % 2 === 0;
        const count = left ? rows : Math.floor(neighbors.length / 2);
        const top = (Math.floor(i / 2) + .5) / count;
        const side = narrow.matches ? .175 : .165 + Math.abs(top - .5) * .19;
        const at = left ? side : 1 - side;
        const line = document.createElementNS(lines.namespaceURI, 'line');
        for (const [key,value] of Object.entries({x1:400,y1:250,x2:at*800,y2:top*500})) {
          line.setAttribute(key, value);
        }
        lines.append(line);
        const node = link.cloneNode(false);
        const entry = byId.get(link.hash.slice(1));
        node.style.left = (at * 100) + '%';
        node.style.top = (top * 100) + '%';
        node.setAttribute('aria-label', link.textContent + '（' + link.nextElementSibling.textContent + '）');
        const caption = document.createElement('small');
        caption.textContent = entry.kind + ' · ' + link.nextElementSibling.textContent;
        node.append(caption, entry.element.dataset.short);
        node.addEventListener('focus', () => {
          if (node.matches(':focus-visible')) {
            const rect = node.getBoundingClientRect(), bounds = frame.getBoundingClientRect();
            if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top || rect.bottom > bounds.bottom) {
              move(zoom, (.5 - at) * plot.offsetWidth * zoom, (.5 - top) * plot.offsetHeight * zoom);
            }
          }
        });
        plot.append(node);
      });
      move(1, 0, 0);
    }

    function display() {
      const active = byId.get(current);
      const empty = !matches.length;
      network.hidden = list || empty;
      directory.hidden = empty;
      notes.hidden = empty;
      mode.hidden = empty;
      mode.textContent = list ? '相関図で見る' : '一覧で見る';
      document.body.classList.toggle('list', list);
      if (empty) return;
      const note = document.getElementById(current);
      const related = new Set([...note.querySelectorAll('.neighbor')].map(a => a.hash.slice(1)));
      for (const item of entries) {
        document.getElementById(item.id).hidden = item !== active;
        item.element.classList.toggle('related', related.has(item.id));
        const link = item.element.querySelector('a');
        if (item === active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      if (!list) draw(note);
    }

    function update() {
      matches = filter();
      if (matches.length && !matches.includes(byId.get(current))) current = matches[0].id;
      display();
      if (matches.length && !list) {
        status.textContent = '中心に選べる項目 ' + matches.length + ' 件';
      }
    }

    function reveal() {
      const id = location.hash.slice(1);
      if (id && !byId.has(id)) return;
      current = id || 'sea';
      if (!matches.includes(byId.get(current))) form.reset();
      display();
      if (id) {
        const target = list ? document.getElementById(current) : frame;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      }
    }

    window.addEventListener('hashchange', reveal);
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const id = link.hash.slice(1);
      if (!byId.has(id)) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      reveal();
    });
    mode.addEventListener('click', () => { list = !list; update(); });
    narrow.addEventListener('change', () => { list = narrow.matches; update(); });
    const [minus, plus, reset] = network.querySelectorAll('button');
    minus.onclick = () => move(zoom / 1.2, x, y);
    plus.onclick = () => move(zoom * 1.2, x, y);
    reset.onclick = () => move(1, 0, 0);
    const keys = {ArrowLeft:[40,0], ArrowRight:[-40,0], ArrowUp:[0,40], ArrowDown:[0,-40]};
    frame.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const delta = keys[event.key];
      if (delta) move(zoom, x+delta[0], y+delta[1]);
      else if (event.key === '+') plus.click();
      else if (event.key === '-') minus.click();
      else if (event.key === '0') reset.click();
      else return;
      event.preventDefault();
    });
    frame.addEventListener('pointerdown', event => {
      if (event.button || !event.isPrimary) return;
      dragged = false;
      drag = {id:event.pointerId, startX:event.clientX, startY:event.clientY, x, y};
      event.target.setPointerCapture(event.pointerId);
    });
    frame.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      move(zoom, drag.x + dx, drag.y + dy);
    });
    frame.addEventListener('dragstart', event => event.preventDefault());
    frame.addEventListener('click', event => {
      if (dragged && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    frame.addEventListener('lostpointercapture', () => { drag = null; });
    return {update, reveal};
  }

  const view = directory ? connections() : archives();
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', view.update);
  form.addEventListener('reset', () => {
    search.value = park.value = kind.value = '';
    view.update();
  });
  form.hidden = bar.hidden = false;
  document.body.classList.add('enhanced');
  view.update();
  view.reveal();
})();

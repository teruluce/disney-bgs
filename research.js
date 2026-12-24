(() => {
  const form = document.querySelector('form');
  const search = form?.querySelector('input');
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
    const nodes = [...plot.querySelectorAll('a')];
    const edges = [...lines.querySelectorAll('g')].map(group => ({
      group, pair: group.dataset.pair.split(' ')
    }));
    const mode = document.getElementById('mode');
    const notes = document.querySelector('.notes');
    const byId = new Map(entries.map(item => [item.id, item]));
    const narrow = matchMedia('(max-width: 699px)');
    let list = narrow.matches;
    let current = 'sea';

    let zoom = 1, x = 0, y = 0, drag, dragged = false;

    function move(scale, dx, dy) {
      zoom = Math.max(.65, Math.min(4, scale));
      const limitX = plot.offsetWidth * zoom / 2;
      const limitY = plot.offsetHeight * zoom / 2;
      x = Math.max(-limitX, Math.min(limitX, dx));
      y = Math.max(-limitY, Math.min(limitY, dy));
      plot.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
    }

    function highlight(id) {
      const near = new Set([id]);
      for (const {group, pair} of edges) {
        const direct = pair.includes(id);
        group.classList.toggle('direct', direct);
        if (direct) pair.forEach(key => near.add(key));
      }
      for (const {group, pair} of edges) {
        group.classList.toggle('distant', !!id && !pair.some(key => near.has(key)));
      }
      for (const node of nodes) {
        node.classList.toggle('distant', !!id && !near.has(node.hash.slice(1)));
      }
    }

    for (const node of nodes) {
      const preview = () => highlight(node.hash.slice(1));
      node.addEventListener('pointerenter', event => {
        if (!drag && event.pointerType !== 'touch') preview();
      });
      node.addEventListener('pointerleave', () => highlight(''));
      node.addEventListener('blur', () => highlight(''));
      node.addEventListener('focus', () => {
        preview();
        if (!node.matches(':focus-visible')) return;
        const rect = node.getBoundingClientRect();
        const bounds = frame.getBoundingClientRect();
        if (rect.left < bounds.left || rect.right > bounds.right ||
            rect.top < bounds.top || rect.bottom > bounds.bottom) {
          move(zoom, (plot.offsetWidth / 2 - node.offsetLeft) * zoom,
            (plot.offsetHeight / 2 - node.offsetTop) * zoom);
        }
      });
    }

    function display() {
      const active = byId.get(current);
      network.hidden = list;
      mode.textContent = list ? '相関図で見る' : '一覧で見る';
      document.body.classList.toggle('list', list);
      status.textContent = list ? '項目一覧' : nodes.length + ' records / ' + edges.length + ' connections';
      const note = document.getElementById(current);
      const related = new Set([...note.querySelectorAll('.neighbor')].map(a => a.hash.slice(1)));
      for (const item of entries) {
        document.getElementById(item.id).hidden = item !== active;
        item.element.classList.toggle('related', related.has(item.id));
        const link = item.element.querySelector('a');
        if (item === active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      for (const node of nodes) {
        node.classList.toggle('selected', node.hash === '#' + current);
      }
    }

    function reveal() {
      const id = location.hash.slice(1);
      if (id && !byId.has(id)) return;
      current = id || 'sea';

      display();
      if (id) {
        const target = document.getElementById(current);
        highlight('');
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
    mode.addEventListener('click', () => { list = !list; display(); });
    narrow.addEventListener('change', () => { list = narrow.matches; display(); });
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
    return {update: display, reveal};
  }

  const view = directory ? connections() : archives();
  if (form) {
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', view.update);
    form.addEventListener('reset', () => {
      search.value = park.value = kind.value = '';
      view.update();
    });
    form.hidden = false;
  }
  bar.hidden = false;
  document.body.classList.add('enhanced');
  view.update();
  view.reveal();
})();

(() => {
  const form = document.querySelector('form[role=search]');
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
    const tabs = document.querySelectorAll('[data-view]');
    const tree = document.getElementById('tree');
    const depth = tree.querySelector('select');
    const guide = document.querySelector('dialog');
    document.getElementById('guide').onclick = () => guide.showModal();
    depth.onchange = display;
    const notes = document.querySelector('.notes');
    const byId = new Map(entries.map(item => [item.id, item]));
    const narrow = matchMedia('(max-width: 699px)');
    let view = narrow.matches ? 'list' : 'network';
    let current = 'sea';

    let zoom = 1, x = 0, y = 0, drag, pinch, dragged = false, moved = false;
    const pointers = new Map();
    const fit = () => Math.min(1, frame.clientWidth / plot.offsetWidth, frame.clientHeight / plot.offsetHeight);
    const clamp = scale => Math.max(Math.min(.65, fit()), Math.min(4, scale));

    function move(scale, dx, dy) {
      zoom = clamp(scale);
      const limitX = plot.offsetWidth * zoom / 2;
      const limitY = plot.offsetHeight * zoom / 2;
      x = Math.max(-limitX, Math.min(limitX, dx));
      y = Math.max(-limitY, Math.min(limitY, dy));
      plot.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
    }

    // Narrow screens open at a readable size; wider ones show the whole chart.
    function home() {
      moved = false;
      move(narrow.matches ? 1 : fit(), 0, 0);
    }

    // Zoom about the middle of the frame, so the current view does not drift.
    function scaleBy(factor) {
      const next = clamp(zoom * factor);
      moved = true;
      move(next, x * next / zoom, y * next / zoom);
    }

    function pan(dx, dy) {
      moved = true;
      move(zoom, dx, dy);
    }

    function fingers() {
      const [a, b] = [...pointers.values()];
      const bounds = frame.getBoundingClientRect();
      return {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        x: (a.x + b.x) / 2 - bounds.left - bounds.width / 2,
        y: (a.y + b.y) / 2 - bounds.top - bounds.height / 2
      };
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
          pan((plot.offsetWidth / 2 - node.offsetLeft) * zoom,
            (plot.offsetHeight / 2 - node.offsetTop) * zoom);
        }
      });
    }

    function display() {
      const active = byId.get(current);
      network.hidden = view !== 'network';
      tree.hidden = view !== 'tree';
      for (const tab of tabs) {
        if (tab.dataset.view === view) tab.setAttribute('aria-current', 'page');
        else tab.removeAttribute('aria-current');
      }
      document.body.classList.toggle('list', view === 'list');
      const matches = new Set(filter().map(item => item.id));
      if (matches.size) status.textContent = matches.size + ' / ' + entries.length + ' 項目 · ' + edges.length + ' のつながり';
      if (!tree.hidden) {
        const branch = (id, ancestors) => {
          const row = document.createElement('li');
          const link = byId.get(id).element.querySelector('a').cloneNode(true);
          link.classList.toggle('unmatched', !matches.has(id));
          row.append(link);
          if (ancestors.length < Number(depth.value)) {
            const children = document.createElement('ul');
            for (const neighbor of document.getElementById(id).querySelectorAll('.neighbor')) {
              const key = neighbor.hash.slice(1);
              if (!ancestors.includes(key)) children.append(branch(key, [...ancestors, id]));
            }
            if (children.childElementCount) row.append(children);
          }
          return row;
        };
        const root = document.createElement('ul');
        root.append(branch(current, []));
        tree.querySelector('div').replaceChildren(root);
      }
      for (const hub of document.querySelectorAll('.hubs a')) {
        if (hub.hash === '#' + current) hub.setAttribute('aria-current', 'true');
        else hub.removeAttribute('aria-current');
      }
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
        node.classList.toggle('unmatched', !matches.has(node.hash.slice(1)));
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
        if (matchMedia('(min-width: 1024px)').matches) {
          notes.scrollTop = 0;
          notes.scrollIntoView({block:'nearest'});
        } else target.scrollIntoView({block:'start'});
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
    for (const tab of tabs) {
      tab.onclick = () => {
        view = tab.dataset.view;
        display();
      };
    }
    const [minus, plus, reset] = network.querySelectorAll('button');
    minus.onclick = () => scaleBy(1 / 1.2);
    plus.onclick = () => scaleBy(1.2);
    reset.onclick = home;
    const keys = {ArrowLeft:[40,0], ArrowRight:[-40,0], ArrowUp:[0,40], ArrowDown:[0,-40]};
    frame.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const delta = keys[event.key];
      if (delta) pan(x+delta[0], y+delta[1]);
      else if (event.key === '+') plus.click();
      else if (event.key === '-') minus.click();
      else if (event.key === '0') reset.click();
      else return;
      event.preventDefault();
    });
    frame.addEventListener('pointerdown', event => {
      if (event.button) return;
      if (event.isPrimary) {
        pointers.clear();
        dragged = false;
      }
      pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
      event.target.setPointerCapture(event.pointerId);
      if (pointers.size === 1) {
        drag = {id:event.pointerId, startX:event.clientX, startY:event.clientY, x, y};
      } else if (pointers.size === 2) {
        drag = null;
        dragged = true;
        pinch = {...fingers(), zoom, offsetX:x, offsetY:y};
      }
    });
    frame.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
      if (pinch && pointers.size === 2) {
        const now = fingers();
        const next = clamp(pinch.zoom * now.distance / pinch.distance);
        moved = true;
        move(next, now.x - (pinch.x - pinch.offsetX) * next / pinch.zoom,
          now.y - (pinch.y - pinch.offsetY) * next / pinch.zoom);
        return;
      }
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      pan(drag.x + dx, drag.y + dy);
    });
    frame.addEventListener('dragstart', event => event.preventDefault());
    frame.addEventListener('click', event => {
      if (dragged && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    frame.addEventListener('lostpointercapture', event => {
      pointers.delete(event.pointerId);
      drag = pinch = null;
    });
    // Runs when the chart first appears and whenever its frame changes size.
    new ResizeObserver(() => {
      if (!frame.clientWidth) return;
      if (moved) move(zoom, x, y);
      else home();
    }).observe(frame);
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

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
    const guide = document.querySelector('dialog');
    document.getElementById('guide').onclick = () => guide.showModal();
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

    const root = tree.querySelector('select');
    const canvas = tree.querySelector('.layers');
    const viewport = canvas.parentElement;
    const depthButtons = tree.querySelectorAll('[data-depth]');
    let depth = 1;
    let scale = 1;
    let diagramWidth = 0;
    for (const item of entries) {
      root.add(new Option(item.element.dataset.short, item.id));
    }

    function centerOn(id) {
      root.value = id;
      view = 'tree';
      if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
      current = id;
      display();
      notes.scrollTop = 0;
      tree.scrollIntoView({block:'nearest'});
      root.focus({preventScroll:true});
    }

    root.onchange = () => centerOn(root.value);
    for (const button of depthButtons) {
      button.onclick = () => {
        depth = Number(button.dataset.depth);
        display();
      };
    }
    for (const item of entries) {
      const button = document.createElement('button');
      button.className = 'center-on';
      button.textContent = '階層図の中心にする';
      button.onclick = () => centerOn(item.id);
      document.getElementById(item.id).querySelector('h2').after(button);
    }

    function resizeDiagram(next) {
      if (!viewport.clientWidth) return;
      scale = next ?? Math.max(.78, Math.min(1, viewport.clientWidth / diagramWidth));
      canvas.style.zoom = scale;
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    }
    tree.querySelector('.smaller').onclick = () => resizeDiagram(Math.max(.3, scale / 1.2));
    tree.querySelector('.larger').onclick = () => resizeDiagram(Math.min(2, scale * 1.2));
    tree.querySelector('.fit').onclick = () => resizeDiagram(Math.min(1, viewport.clientWidth / diagramWidth));
    new ResizeObserver(() => resizeDiagram()).observe(viewport);

    viewport.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a')) return;
      const left = viewport.scrollLeft;
      const top = viewport.scrollTop;
      viewport.setPointerCapture(event.pointerId);
      viewport.onpointermove = move => {
        viewport.scrollLeft = left + event.clientX - move.clientX;
        viewport.scrollTop = top + event.clientY - move.clientY;
      };
      viewport.onlostpointercapture = () => { viewport.onpointermove = null; };
    });

    function drawTree(matches) {
      for (const button of depthButtons) {
        button.setAttribute('aria-pressed', Number(button.dataset.depth) === depth);
      }
      const layers = [[root.value]];
      const seen = new Set(layers[0]);
      for (let level = 1; level <= depth; level++) {
        const row = [];
        for (const parent of layers[level - 1]) {
          for (const link of document.getElementById(parent).querySelectorAll('.neighbor')) {
            const id = link.hash.slice(1);
            if (seen.has(id)) continue;
            seen.add(id);
            row.push(id);
          }
        }
        if (!row.length) break;
        layers.push(row);
      }
      diagramWidth = Math.max(280, ...layers.map(row => row.length * 166 + 20));
      canvas.style.width = diagramWidth + 'px';
      canvas.style.height = layers.length * 135 + 'px';
      const positions = new Map();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      canvas.replaceChildren(svg);
      const labels = ['中心項目', '直接の関連', '二次的な関連'];
      layers.forEach((row, level) => {
        const y = 70 + level * 135;
        const label = document.createElement('div');
        label.className = 'layer-label';
        label.style.top = (y - 66) + 'px';
        label.textContent = labels[level] + '（' + row.length + '）';
        canvas.append(label);
        row.forEach((id, index) => {
          const step = Math.min(260, diagramWidth / row.length);
          const x = diagramWidth / 2 + (index - (row.length - 1) / 2) * step;
          positions.set(id, {x, y, level});
          const item = byId.get(id);
          const card = document.createElement('a');
          card.href = '#' + id;
          card.dataset.level = level;
          card.style.left = x + 'px';
          card.style.top = y + 'px';
          const kind = document.createElement('small');
          kind.textContent = item.kind;
          card.append(kind, item.element.dataset.short);
          card.classList.toggle('unmatched', !matches.has(id));
          card.ondblclick = () => centerOn(id);
          canvas.append(card);
        });
      });
      for (const {pair} of edges) {
        const [a,b] = pair.map(id => positions.get(id));
        if (!a || !b || a.level === b.level) continue;
        const mid = (a.y + b.y) / 2;
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', `M${a.x} ${a.y} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`);
        svg.append(path);
      }
      resizeDiagram();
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
        const key = [root.value, depth, ...matches].join(',');
        if (canvas.dataset.key !== key) {
          drawTree(matches);
          canvas.dataset.key = key;
        }
        for (const card of canvas.querySelectorAll('a')) {
          if (card.hash === '#' + current) card.setAttribute('aria-current', 'true');
          else card.removeAttribute('aria-current');
        }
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
        if (view === 'tree') root.value = current;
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

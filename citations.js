// Native anchors remain available without modal support.
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const dialog = one('.cite-dialog');
  if (dialog.showModal) for (const link of all('.cite-ref')) {
    link.onclick = event => {
      event.preventDefault();
      const note = document.getElementById(link.hash.slice(1));
      one('.cite-dialog-body').replaceChildren(...[...note.children].map(el => el.cloneNode(true)));
      dialog.showModal();
    };
  }
  dialog.addEventListener('click', e => {
    if (e.target.closest('a')) dialog.close();
  });
})();

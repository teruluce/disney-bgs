// Open the source before the browser follows the original fragment link.
document.addEventListener('click', event => {
  const link = event.target.closest('.cite-ref');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const note = document.getElementById(link.hash.slice(1));
  const sources = note?.closest('details');
  if (sources) sources.open = true;
});

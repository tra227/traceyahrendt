(() => {
  const dialog = document.querySelector('#photo-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const links = [...document.querySelectorAll('[data-view-photo]')];
  const boxes = [...document.querySelectorAll('[data-print-photo]')];
  const image = dialog.querySelector('.viewer-image');
  const title = dialog.querySelector('#viewer-title');
  const position = dialog.querySelector('#viewer-position');
  const select = dialog.querySelector('.viewer-select');
  const download = dialog.querySelector('.viewer-download');
  const previous = dialog.querySelector('.viewer-prev');
  const next = dialog.querySelector('.viewer-next');
  const close = dialog.querySelector('.viewer-close');
  const error = dialog.querySelector('.viewer-error');
  let index = 0;
  let opener;
  let touchStart;

  function syncSelection() {
    select.setAttribute('aria-pressed', String(boxes[index].checked));
    select.textContent = boxes[index].checked ? '✓ Selected for print' : 'Select for print';
  }
  function showPhoto(value) {
    index = Math.max(0, Math.min(links.length - 1, value));
    error.hidden = true;
    image.src = links[index].href;
    download.href = links[index].href;
    download.download = boxes[index].dataset.printPhoto;
    download.setAttribute('aria-label', `Download ${boxes[index].dataset.printPhoto}`);
    image.alt = links[index].querySelector('img').alt;
    title.textContent = boxes[index].dataset.printPhoto;
    position.textContent = `Photo ${index + 1} of ${links.length}`;
    previous.disabled = index === 0;
    next.disabled = index === links.length - 1;
    syncSelection();
  }
  links.forEach((link, photoIndex) => link.addEventListener('click', event => {
    // Preserve open-in-new-tab and other standard link gestures.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    opener = link;
    showPhoto(photoIndex);
    dialog.showModal();
    document.body.classList.add('viewer-open');
    close.focus();
  }));
  boxes.forEach(box => box.addEventListener('change', () => { if (dialog.open) syncSelection(); }));
  select.addEventListener('click', () => {
    boxes[index].checked = !boxes[index].checked;
    boxes[index].dispatchEvent(new Event('change', {bubbles:true}));
  });
  previous.addEventListener('click', () => showPhoto(index - 1));
  next.addEventListener('click', () => showPhoto(index + 1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('viewer-open');
    opener?.focus();
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  image.addEventListener('error', () => { error.hidden = false; });
  image.addEventListener('touchstart', event => { touchStart = event.touches[0]?.clientX; }, {passive:true});
  image.addEventListener('touchend', event => {
    const end = event.changedTouches[0]?.clientX;
    if (touchStart !== undefined && end !== undefined && Math.abs(end - touchStart) > 60) showPhoto(index + (end < touchStart ? 1 : -1));
    touchStart = undefined;
  }, {passive:true});
})();

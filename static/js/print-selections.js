(() => {
  const form = document.querySelector('#print-selections');
  if (!form) return;
  const boxes = [...form.querySelectorAll('[data-print-photo]')];
  const selections = form.querySelector('[name="selected-photos"]');
  const status = form.querySelector('[data-selection-status]');
  const button = form.querySelector('button[type="submit"]');
  function update() {
    const selected = boxes.filter(box => box.checked).map(box => box.dataset.printPhoto);
    selections.value = selected.join('\n');
    status.textContent = `${selected.length} photo${selected.length === 1 ? '' : 's'} selected`;
    button.disabled = selected.length === 0;
    return selected.length;
  }
  boxes.forEach(box => box.addEventListener('change', update));
  window.addEventListener('pageshow', update);
  form.addEventListener('submit', event => {
    if (!update()) {
      event.preventDefault();
      status.textContent = 'Select at least one photo before sending.';
      boxes[0]?.focus();
    }
  });
  update();
})();

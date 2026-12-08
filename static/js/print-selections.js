(() => {
  const form = document.querySelector('#print-selections');
  const dialog = document.querySelector('#print-options');
  if (!form || !dialog) return;
  const boxes = [...form.querySelectorAll('[data-print-photo]')];
  const selections = form.querySelector('[name="selected-photos"]');
  const status = form.querySelector('[data-selection-status]');
  const button = form.querySelector('button[type="submit"]');
  const review = form.querySelector('#print-review');
  const optionsForm = dialog.querySelector('form');
  const quantities = [...dialog.querySelectorAll('[data-print-size]')];
  const error = dialog.querySelector('#print-options-error');
  const remove = dialog.querySelector('.print-options-remove');
  const choices = new Map();
  let current = 0;
  let applying = false;
  const describe = prints => prints.map(p => `${p.size.replace('x', ' × ')} inches: ${p.quantity}`).join('; ');

  function update() {
    const lines = [];
    review.replaceChildren();
    boxes.forEach((box, index) => {
      const prints = choices.get(index);
      box.checked = Boolean(prints);
      const summary = form.querySelector(`[data-print-summary="${index}"]`);
      const edit = form.querySelector(`[data-edit-prints="${index}"]`);
      summary.hidden = edit.hidden = !prints;
      summary.textContent = prints ? describe(prints) : '';
      if (prints) {
        const line = `${box.dataset.printPhoto} — ${describe(prints)}`;
        lines.push(line);
        const item = document.createElement('li');
        item.textContent = line;
        review.append(item);
      }
    });
    selections.value = lines.join('\n');
    status.textContent = `${lines.length} photo${lines.length === 1 ? '' : 's'} selected`;
    button.disabled = lines.length === 0;
    return lines.length;
  }
  function notify(index) {
    applying = true;
    boxes[index].dispatchEvent(new Event('change', {bubbles:true}));
    applying = false;
  }
  function open(index) {
    current = index;
    const saved = choices.get(index) || [];
    dialog.querySelector('#print-options-photo').textContent = boxes[index].dataset.printPhoto;
    quantities.forEach(input => { input.value = String(saved.find(p => p.size === input.dataset.printSize)?.quantity || 0); });
    error.hidden = true;
    remove.hidden = !saved.length;
    dialog.showModal();
    document.body.classList.add('print-options-open');
    quantities[0].focus();
  }
  boxes.forEach((box, index) => {
    box.addEventListener('change', () => {
      if (applying) return;
      if (box.checked) {
        box.checked = choices.has(index);
        open(index);
      } else {
        choices.delete(index);
        update();
      }
    });
    box.addEventListener('editprints', () => open(index));
    form.querySelector(`[data-edit-prints="${index}"]`).addEventListener('click', () => open(index));
  });
  optionsForm.addEventListener('submit', event => {
    event.preventDefault();
    const prints = quantities.map(input => ({size:input.dataset.printSize, quantity:Number(input.value)}));
    if (prints.some(p => !Number.isInteger(p.quantity) || p.quantity < 0 || p.quantity > 99) || !prints.some(p => p.quantity > 0)) {
      error.hidden = false;
      return;
    }
    choices.set(current, prints.filter(p => p.quantity > 0));
    update();
    notify(current);
    dialog.close();
  });
  remove.addEventListener('click', () => {
    choices.delete(current);
    update();
    notify(current);
    dialog.close();
  });
  dialog.querySelectorAll('.print-options-cancel').forEach(control => control.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.classList.remove('print-options-open'); });
  window.addEventListener('pageshow', update);
  form.addEventListener('submit', event => {
    if (!update()) {
      event.preventDefault();
      status.textContent = 'Choose print sizes for at least one photo before sending.';
      boxes[0]?.focus();
    }
  });
  update();
})();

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
  const finish = dialog.querySelector('#print-finish');
  const remove = dialog.querySelector('.print-options-remove');
  const totalField = form.querySelector('[name="print-total"]');
  const totalBar = form.querySelector('#print-total-bar');
  const totalReview = form.querySelector('#print-total-review');
  const photoSubtotal = dialog.querySelector('#print-photo-subtotal');
  const draftTotal = dialog.querySelector('#print-draft-total');
  const choices = new Map();
  let current = 0;
  let applying = false;
  const money = cents => `$${(cents / 100).toFixed(2)}`;
  const subtotal = prints => prints.reduce((sum, p) => sum + p.quantity * p.cents, 0);
  const total = () => [...choices.values()].reduce((sum, prints) => sum + subtotal(prints), 0);
  const describe = prints => `${prints[0].finish === 'matte' ? 'Matte' : 'Gloss'} finish; ` + prints.map(p => `${p.size.replace('x', ' × ')} inches: ${p.quantity} × ${money(p.cents)} = ${money(p.quantity * p.cents)}`).join('; ');
  const readPrints = () => quantities.map(input => ({size:input.dataset.printSize, quantity:input.value.trim() === '' ? NaN : Number(input.value), cents:Number(input.dataset.priceCents), finish:finish.value}));
  const invalid = prints => prints.some(p => !Number.isInteger(p.quantity) || p.quantity < 0 || p.quantity > 99);
  function updateDraft() {
    const prints = readPrints();
    prints.forEach(p => {
      dialog.querySelector(`[data-line-total="${p.size}"]`).textContent = Number.isInteger(p.quantity) && p.quantity >= 0 && p.quantity <= 99 ? money(p.quantity * p.cents) : '—';
    });
    if (invalid(prints)) {
      photoSubtotal.textContent = 'Enter valid quantities to see totals.';
      draftTotal.textContent = '';
      return;
    }
    const photoTotal = subtotal(prints);
    photoSubtotal.textContent = `This photo: ${money(photoTotal)}`;
    draftTotal.textContent = `Print total: ${money(total() - subtotal(choices.get(current) || []) + photoTotal)} USD`;
  }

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
        const line = `${box.dataset.printPhoto} — ${describe(prints)} — subtotal ${money(subtotal(prints))}`;
        lines.push(line);
        const item = document.createElement('li');
        item.textContent = line;
        review.append(item);
      }
    });
    selections.value = lines.join('\n');
    status.textContent = `${lines.length} photo${lines.length === 1 ? '' : 's'} selected`;
    button.disabled = lines.length === 0;
    totalField.value = `${money(total())} USD`;
    totalBar.textContent = `${money(total())} total`;
    totalReview.textContent = `Print total: ${money(total())} USD`;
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
    finish.value = saved[0]?.finish || '';
    quantities.forEach(input => { input.value = String(saved.find(p => p.size === input.dataset.printSize)?.quantity || 0); });
    error.hidden = true;
    updateDraft();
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
  quantities.forEach(input => input.addEventListener('input', updateDraft));
  optionsForm.addEventListener('submit', event => {
    event.preventDefault();
    const prints = readPrints();
    if (!['matte', 'gloss'].includes(finish.value) || invalid(prints) || !prints.some(p => p.quantity > 0)) {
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

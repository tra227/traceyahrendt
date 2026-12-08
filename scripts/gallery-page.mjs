const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const printSizes = [
  {size:'4x6', cents:1000}, {size:'5x7', cents:1500},
  {size:'8x10', cents:2500}, {size:'11x14', cents:4500},
  {size:'16x20', cents:8500},
];
const money = cents => `$${(cents / 100).toFixed(2)}`;

export function galleryPage(slug, title, photos) {
  const cards = photos.map((photo, index) => `
    <article class="photo-card">
      <a class="photo-preview" href="${escape(encodeURIComponent(photo.name))}" data-view-photo="${index}" aria-label="View photo ${index + 1}: ${escape(photo.name)}">
        <img src="${escape(encodeURIComponent(photo.name))}" alt="${escape(title)} — photo ${index + 1}" loading="lazy" decoding="async">
        <span class="preview-hint" aria-hidden="true">View photo</span>
      </a>
      <label class="photo-choice"><input type="checkbox" data-print-photo="${escape(photo.name)}"><span><strong>Select for print</strong><span class="filename">${escape(photo.name)}</span></span></label>
      <p class="print-summary" data-print-summary="${index}" hidden></p>
      <button class="edit-prints" type="button" data-edit-prints="${index}" hidden>Edit print sizes</button>
      <a class="photo-download" href="${escape(encodeURIComponent(photo.name))}" download="${escape(photo.name)}" aria-label="Download ${escape(photo.name)}">Download photo <span aria-hidden="true">↓</span></a>
    </article>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>${escape(title)} | Tracey Ahrendt</title>
  <link rel="stylesheet" href="/css/client-gallery.css">
  <script src="/js/print-selections.js" defer></script>
  <script src="/js/gallery-viewer.js" defer></script>
</head>
<body>
<header class="gallery-header">
  <a class="wordmark" href="/">Tracey Ahrendt <span>Photographic Artist</span></a>
  <p class="eyebrow">Your private gallery · ${photos.length} photo${photos.length === 1 ? '' : 's'}</p>
  <h1>${escape(title)}</h1>
  <p>Explore your photos. Open any image for a closer look, download photos, or select your favorites for print.</p>
</header>
<main>
  <form id="print-selections" name="print-selections" method="POST" action="/print-requests/thank-you/" data-netlify="true" netlify-honeypot="bot-field">
    <input type="hidden" name="form-name" value="print-selections">
    <input type="hidden" name="gallery" value="${escape(slug)}">
    <input type="hidden" name="gallery-title" value="${escape(title)}">
    <input type="hidden" name="selected-photos">
    <input type="hidden" name="print-total" value="$0.00 USD">
    <p hidden><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="selection-bar"><div><p data-selection-status role="status" aria-live="polite">0 photos selected</p><p id="print-total-bar" class="print-total-bar" aria-live="polite">$0.00 total</p></div><a class="button button-outline" href="#print-request">Review &amp; send selections <span aria-hidden="true">↓</span></a></div>
    <div class="photos">${cards}</div>
    <section class="request" id="print-request">
      <div><p class="eyebrow">Your favorites, in print</p><h2>Send your selections</h2><p>Review your photo sizes and quantities, then add any notes or questions below. Tracey will follow up to confirm your request.</p><p class="session-note">Print prices are in USD. Tracey will confirm any applicable tax or delivery charges. No payment is taken here.</p></div>
      <div class="request-fields">
        <ul id="print-review" class="print-review" aria-label="Your print selections"></ul>
        <p id="print-total-review" class="print-total-review" aria-live="polite">Print total: $0.00 USD</p>
        <noscript><p>Please enable JavaScript to use the viewer and send print selections.</p></noscript>
        <label for="client-name">Your name</label><input id="client-name" name="name" autocomplete="name" required maxlength="200">
        <label for="client-email">Your email</label><input id="client-email" name="email" type="email" autocomplete="email" required maxlength="254">
        <label for="print-notes">Special size requests or notes (optional)</label><textarea id="print-notes" name="notes" maxlength="5000" placeholder="Looking for a different print size? Add your request or any other notes here."></textarea>
        <button class="button" type="submit" disabled>Send print selections</button>
      </div>
    </section>
  </form>
</main>
<dialog id="photo-viewer" aria-labelledby="viewer-title">
  <div class="viewer-shell">
    <div class="viewer-top"><div><p class="eyebrow" id="viewer-position" aria-live="polite"></p><h2 id="viewer-title"></h2></div><button type="button" class="viewer-close" aria-label="Close photo viewer">Close <span aria-hidden="true">×</span></button></div>
    <div class="viewer-stage"><button class="viewer-prev" type="button" aria-label="Previous photo">‹</button><img class="viewer-image" alt=""><button class="viewer-next" type="button" aria-label="Next photo">›</button></div>
    <p class="viewer-error" role="alert" hidden>Photo could not load. Close this viewer and try signing in again.</p>
    <div class="viewer-bottom"><p>Use arrow keys or swipe to browse. Press Esc to close.</p><div class="viewer-actions"><a class="button viewer-download" href="${escape(encodeURIComponent(photos[0].name))}" download="${escape(photos[0].name)}">Download photo <span aria-hidden="true">↓</span></a><button class="button viewer-select" type="button" aria-pressed="false">Select for print</button></div></div>
  </div>
</dialog>
<dialog id="print-options" aria-labelledby="print-options-title" aria-describedby="print-options-help">
  <form id="print-options-form" novalidate>
    <div class="print-options-heading"><h2 id="print-options-title">Choose your prints</h2><button type="button" class="print-options-cancel" aria-label="Close print options">×</button></div>
    <p id="print-options-photo" class="filename"></p>
    <p id="print-options-help">Choose Color or Black &amp; white, then enter Matte and Gloss quantities. You can order both versions. All sizes are in inches; prices are the same for either version.</p>
    <div class="print-version-tabs" role="tablist" aria-label="Print version">
      ${[['color','Color'],['bw','Black &amp; white']].map(([variant,label],i) => `<button type="button" role="tab" id="print-tab-${variant}" aria-controls="print-panel-${variant}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-print-tab="${variant}">${label} <span data-version-count="${variant}"></span></button>`).join('')}
    </div>
    ${[['color','Color'],['bw','Black &amp; white']].map(([variant,label],i) => `<div role="tabpanel" id="print-panel-${variant}" aria-labelledby="print-tab-${variant}" data-print-panel="${variant}"${i ? ' hidden' : ''}>
      <table class="print-size-table" aria-label="${label} print quantities">
        <thead><tr><th scope="col">Size / each</th><th scope="col">Matte qty</th><th scope="col">Gloss qty</th><th scope="col">Subtotal</th></tr></thead>
        <tbody>${printSizes.map(({size,cents}) => `<tr><th scope="row">${size.replace('x', ' × ')} inches<small>${money(cents)} each</small></th>${['matte', 'gloss'].map(finish => `<td><input type="number" data-print-size="${size}" data-price-cents="${cents}" data-print-finish="${finish}" data-print-version="${variant}" aria-label="${variant === 'color' ? 'Color' : 'Black and white'} ${finish} quantity for ${size.replace('x', ' by ')} inches" min="0" max="99" step="1" value="0" inputmode="numeric" required></td>`).join('')}<td data-line-total="${variant}:${size}">$0.00</td></tr>`).join('')}</tbody>
      </table>
    </div>`).join('')}
    <div class="print-options-totals" aria-live="polite"><p id="print-photo-subtotal">This photo: $0.00</p><p id="print-draft-total">Print total: $0.00 USD</p></div>
    <p id="print-options-error" role="alert" hidden>Choose at least one print in either finish. Quantities must be whole numbers from 0 to 99.</p>
    <div class="print-options-actions"><button type="button" class="button button-outline print-options-remove" hidden>Remove photo</button><button class="button" type="submit">Save print choices</button><button type="button" class="print-options-cancel text-button">Cancel</button></div>
  </form>
</dialog>
</body>
</html>`;
}

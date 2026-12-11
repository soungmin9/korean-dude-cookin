/* Small UI helpers: dialogs and toasts. */

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function toast(text, kind = '') {
  const box = document.getElementById('toasts');
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = text;
  box.append(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 6000 : 3500);
}

/**
 * A dialog with text fields. Resolves to { name: value, … } on OK, { extra: true } for the extra
 * button, or null when cancelled.
 */
export function ask({ title, text = '', fields = [], okText = '확인', cancelText = '취소', extraButton = null, html = '', okClass = 'primary' }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.innerHTML = `
      <form method="dialog">
        <h3>${esc(title)}</h3>
        ${text ? `<p>${esc(text)}</p>` : ''}
        ${html}
        ${fields
          .map(
            (f, i) => `<div class="field">
              <label for="dlg-${i}">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}</label>
              ${f.desc ? `<div class="desc">${esc(f.desc)}</div>` : ''}
              <input id="dlg-${i}" type="text" name="${esc(f.name)}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}" ${f.required ? 'required' : ''} autocomplete="off" />
            </div>`,
          )
          .join('')}
        <div class="actions">
          ${extraButton ? `<button type="button" class="btn ${extraButton.danger ? 'danger' : ''}" data-extra style="margin-right:auto">${esc(extraButton.text)}</button>` : ''}
          ${cancelText ? `<button type="button" class="btn" data-cancel>${esc(cancelText)}</button>` : ''}
          <button type="submit" class="btn ${okClass}">${esc(okText)}</button>
        </div>
      </form>`;
    // closing a dialog re-focuses what had focus before; for the story editor that would
    // throw the cursor to the top, so let go of focus first (the editor restores its own cursor)
    document.activeElement?.blur?.();
    document.body.append(d);
    let result = null;
    const form = d.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      result = Object.fromEntries(new FormData(form).entries());
      d.close();
    });
    d.querySelector('[data-cancel]')?.addEventListener('click', () => d.close());
    d.querySelector('[data-extra]')?.addEventListener('click', () => {
      result = { extra: true };
      d.close();
    });
    d.addEventListener('close', () => {
      d.remove();
      resolve(result);
    });
    d.showModal();
    d.querySelector('input')?.focus();
  });
}

export async function confirmBox(title, text, okText = '확인', { danger = false, html = '' } = {}) {
  const r = await ask({ title, text, okText, html, okClass: danger ? 'primary' : 'go' });
  return !!r;
}

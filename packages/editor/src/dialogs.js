import { debounce } from './util.js';

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

export function createDialogs(editor) {
  const t = editor.t;
  const root = editor.container;

  const dialog = el('dialog', 'nce-dialog');
  const form = el('div', 'nce-dialog__form');
  const title = el('h2', 'nce-dialog__title');
  const body = el('div', 'nce-dialog__body');
  const actions = el('div', 'nce-dialog__actions');

  const primary = el('button', 'nce-button nce-button--primary', t('Insert'));
  primary.type = 'button';
  const secondary = el('button', 'nce-button', t('Cancel'));
  secondary.type = 'button';
  const remove = el('button', 'nce-button nce-button--danger', t('Remove link'));
  remove.type = 'button';

  actions.appendChild(remove);
  actions.appendChild(secondary);
  actions.appendChild(primary);
  form.appendChild(title);
  form.appendChild(body);
  form.appendChild(actions);
  dialog.appendChild(form);
  root.appendChild(dialog);

  const state = { mode: '', element: null, item: null, onInsert: null };

  const field = (labelText, input) => {
    const wrapper = el('label', 'nce-field');
    wrapper.appendChild(el('span', 'nce-field__label', labelText));
    wrapper.appendChild(input);
    return wrapper;
  };

  const address = el('input', 'nce-input');
  address.type = 'text';
  address.spellcheck = false;
  const label = el('input', 'nce-input');
  label.type = 'text';

  const search = el('input', 'nce-input');
  search.type = 'search';
  search.placeholder = t('Find a page');
  const results = el('ul', 'nce-results');
  const searchWrap = el('div', 'nce-dialog__search');
  searchWrap.appendChild(field(t('Find a page'), search));
  searchWrap.appendChild(results);

  const close = () => {
    dialog.close();
    state.onInsert = null;
    state.element = null;
    state.item = null;
  };

  secondary.addEventListener('click', close);

  const query = debounce(async () => {
    const settings = editor.options.linkSearch;
    if (!settings || !settings.url) {
      return;
    }
    const value = search.value.trim();
    const separator = settings.url.includes('?') ? '&' : '?';
    try {
      const response = await fetch(settings.url + separator + 'q=' + encodeURIComponent(value), {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      });
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      results.textContent = '';
      for (const page of data.pages ?? []) {
        const item = el('li', 'nce-results__item');
        const button = el('button', 'nce-results__button');
        button.type = 'button';
        button.appendChild(el('span', 'nce-results__title', page.title || page.slug));
        button.appendChild(el('span', 'nce-results__slug', page.slug));
        button.addEventListener('click', () => {
          address.value = (settings.base ?? '/') + page.slug;
          if (label.value === '') {
            label.value = page.title || page.slug;
          }
          results.textContent = '';
        });
        item.appendChild(button);
        results.appendChild(item);
      }
    } catch (error) {
      results.textContent = '';
    }
  }, 250);

  search.addEventListener('input', query);

  const showLink = (element) => {
    state.mode = 'link';
    state.element = element ?? null;
    state.onInsert = () => {
      const target = address.value.trim();
      if (target === '') {
        address.classList.add('nce-input--invalid');
        address.focus();
        return;
      }
      editor.insertLink(target, label.value.trim(), state.element);
      close();
    };
    primary.hidden = false;
    primary.textContent = t('Insert');
    remove.hidden = !state.element;
    title.textContent = t('Link');
    body.textContent = '';
    address.value = '';
    label.value = '';
    address.classList.remove('nce-input--invalid');
    search.value = '';
    results.textContent = '';

    if (state.element) {
      const target = state.element.getAttribute('data-nce-target') ?? state.element.getAttribute('data-nce-url') ?? '';
      address.value = target;
      label.value = state.element.textContent ?? '';
    } else {
      const selection = document.getSelection();
      if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
        label.value = selection.toString();
      }
    }

    body.appendChild(field(t('Link address'), address));
    body.appendChild(field(t('Link text'), label));
    if (editor.options.linkSearch?.url) {
      body.appendChild(searchWrap);
    }
    dialog.showModal();
    address.focus();
  };

  const showImage = (element) => {
    state.mode = 'image';
    state.element = element ?? null;
    const alt = el('input', 'nce-input');
    alt.type = 'text';
    alt.value = element?.getAttribute('alt') ?? '';
    address.value = element?.getAttribute('data-nce-src') ?? '';
    address.classList.remove('nce-input--invalid');

    state.onInsert = () => {
      const src = address.value.trim();
      if (src === '') {
        address.classList.add('nce-input--invalid');
        address.focus();
        return;
      }
      editor.insertImage(src, alt.value.trim(), state.element);
      close();
    };

    primary.hidden = false;
    primary.textContent = t('Insert');
    remove.hidden = true;
    title.textContent = t('Image');
    body.textContent = '';
    body.appendChild(field(t('Image address'), address));
    body.appendChild(field(t('Image description'), alt));
    dialog.showModal();
    address.focus();
  };

  const showDirective = (item) => {
    if (!item) {
      return;
    }
    state.mode = 'directive';
    state.item = item;
    const raw = el('input', 'nce-input');
    raw.type = 'text';
    raw.value = '@' + item.name + (item.args ? '|' + item.args : '');

    state.onInsert = () => {
      editor.updateDirective(item, raw.value);
      close();
    };

    primary.hidden = false;
    primary.textContent = t('Insert');
    remove.hidden = true;
    title.textContent = t('Directive');
    body.textContent = '';
    body.appendChild(field(t('Directive'), raw));
    dialog.showModal();
    raw.focus();
  };

  primary.addEventListener('click', () => {
    if (state.onInsert) {
      state.onInsert();
    }
  });

  remove.addEventListener('click', () => {
    if (state.mode === 'link') {
      editor.removeLink(state.element);
      close();
    }
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  return { showLink, showImage, showDirective, close };
}

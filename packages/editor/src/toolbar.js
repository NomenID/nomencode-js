import { icon } from './icons.js';
import { createDialogs } from './dialogs.js';
import { closestElement } from './util.js';

const LANGUAGES = [
  '', 'bash', 'c', 'cpp', 'css', 'go', 'html', 'java', 'javascript', 'json',
  'markdown', 'php', 'python', 'rust', 'sql', 'typescript', 'xml', 'yaml',
];

export function createToolbar(editor) {
  const t = editor.t;
  const element = document.createElement('div');
  element.className = 'nce-toolbar';
  element.setAttribute('role', 'toolbar');

  const dialogs = createDialogs(editor);
  const buttons = new Map();

  const group = (className = '') => {
    const wrapper = document.createElement('div');
    wrapper.className = 'nce-toolbar__group' + (className ? ' ' + className : '');
    element.appendChild(wrapper);
    return wrapper;
  };

  const button = (parent, name, iconName, command, label) => {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'nce-tool';
    control.setAttribute('data-nce-command', command);
    control.setAttribute('title', label);
    control.setAttribute('aria-label', label);
    control.appendChild(icon(iconName));
    control.addEventListener('mousedown', (event) => {
      event.preventDefault();
      editor.rememberRange();
    });
    control.addEventListener('click', () => {
      run(command);
    });
    parent.appendChild(control);
    buttons.set(command, control);
    return control;
  };

  const keepSelection = (control, callback) => {
    control.addEventListener('mousedown', () => editor.rememberRange());
    control.addEventListener('change', () => {
      const range = editor.pendingRange;
      if (range) {
        const selection = document.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      callback(control.value);
      editor.clearRange();
    });
  };

  const select = (parent, className, options) => {
    const control = document.createElement('select');
    control.className = className;
    for (const option of options) {
      const item = document.createElement('option');
      item.value = option.value;
      item.textContent = option.label;
      control.appendChild(item);
    }
    parent.appendChild(control);
    return control;
  };

  const blockSelect = select(group('nce-toolbar__group--blocks'), 'nce-select nce-block-select', [
    { value: 'paragraph', label: t('Paragraph') },
    { value: 'heading2', label: 'H2' },
    { value: 'heading3', label: 'H3' },
    { value: 'heading4', label: 'H4' },
    { value: 'heading5', label: 'H5' },
    { value: 'heading6', label: 'H6' },
    { value: 'quote', label: t('Quote') },
    { value: 'code', label: t('Code block') },
    { value: 'ul', label: t('Bulleted list') },
    { value: 'ol', label: t('Numbered list') },
    { value: 'table', label: t('Table') },
    { value: 'hr', label: t('Divider') },
  ]);
  blockSelect.setAttribute('aria-label', t('Paragraph'));
  keepSelection(blockSelect, (value) => {
    editor.setBlockType(value);
  });

  const format = group('nce-toolbar__group--format');
  button(format, 'bold', 'bold', 'bold', t('Bold'));
  button(format, 'italic', 'italic', 'italic', t('Italic'));
  button(format, 'underline', 'underline', 'underline', t('Underline'));
  button(format, 'strike', 'strike', 'strike', t('Strikethrough'));
  button(format, 'code', 'code', 'code', t('Inline code'));
  button(format, 'link', 'link', 'link', t('Link'));
  button(format, 'image', 'image', 'image', t('Image'));
  button(format, 'unlink', 'unlink', 'unlink', t('Remove link'));

  const more = group('nce-toolbar__group--more');
  const moreButton = document.createElement('button');
  moreButton.type = 'button';
  moreButton.className = 'nce-tool';
  moreButton.setAttribute('title', t('Clear formatting'));
  moreButton.setAttribute('aria-label', t('Clear formatting'));
  moreButton.appendChild(icon('more'));
  more.appendChild(moreButton);

  const menu = document.createElement('div');
  menu.className = 'nce-menu';
  menu.hidden = true;
  const menuItems = [
    ['sub', t('Subscript')],
    ['sup', t('Superscript')],
    ['mark', t('Highlight')],
    ['clear', t('Clear formatting')],
  ];
  for (const [command, labelText] of menuItems) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'nce-menu__item';
    item.textContent = labelText;
    item.addEventListener('mousedown', (event) => {
      event.preventDefault();
      editor.rememberRange();
    });
    item.addEventListener('click', () => {
      menu.hidden = true;
      run(command);
    });
    menu.appendChild(item);
  }
  more.appendChild(menu);
  moreButton.addEventListener('mousedown', (event) => {
    event.preventDefault();
    editor.rememberRange();
  });
  moreButton.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
  });
  element.addEventListener('focusout', (event) => {
    if (!more.contains(event.relatedTarget)) {
      menu.hidden = true;
    }
  });

  const tableGroup = group('nce-toolbar__group--table');
  tableGroup.hidden = true;
  button(tableGroup, 'add-row', 'rowAdd', 'table-add-row', t('Add row'));
  button(tableGroup, 'delete-row', 'rowDelete', 'table-delete-row', t('Delete row'));
  button(tableGroup, 'add-column', 'columnAdd', 'table-add-column', t('Add column'));
  button(tableGroup, 'delete-column', 'columnDelete', 'table-delete-column', t('Delete column'));
  button(tableGroup, 'align', 'align', 'table-align', t('Alignment'));
  button(tableGroup, 'delete-table', 'hr', 'table-delete', t('Delete table'));

  const codeGroup = group('nce-toolbar__group--code');
  codeGroup.hidden = true;
  const languageSelect = select(codeGroup, 'nce-select nce-language-select', LANGUAGES.map((value) => ({
    value,
    label: value === '' ? t('Plain text') : value,
  })));
  languageSelect.setAttribute('aria-label', t('Language'));
  keepSelection(languageSelect, (value) => {
    editor.setCodeLanguage(value);
  });

  const historyGroup = group('nce-toolbar__group--history');
  button(historyGroup, 'undo', 'undo', 'undo', t('Undo'));
  button(historyGroup, 'redo', 'redo', 'redo', t('Redo'));
  button(historyGroup, 'source', 'source', 'source', t('Edit source'));

  function run(command) {
    switch (command) {
      case 'bold':
      case 'italic':
      case 'underline':
      case 'strike':
      case 'code':
      case 'mark':
      case 'sub':
      case 'sup':
      case 'clear':
        editor.exec(command);
        break;
      case 'link': {
        const node = document.getSelection()?.anchorNode;
        const existing = node ? closestElement(node, '[data-nce-target], [data-nce-url]') : null;
        dialogs.showLink(existing);
        break;
      }
      case 'unlink': {
        const node = document.getSelection()?.anchorNode;
        const existing = node ? closestElement(node, '[data-nce-target], [data-nce-url]') : null;
        if (existing) {
          editor.removeLink(existing);
        }
        break;
      }
      case 'image':
        dialogs.showImage(null);
        break;
      case 'undo':
        editor.undo();
        break;
      case 'redo':
        editor.redo();
        break;
      case 'source':
        editor.toggleSource();
        break;
      case 'table-add-row':
      case 'table-delete-row':
      case 'table-add-column':
      case 'table-delete-column':
      case 'table-align':
      case 'table-delete':
        editor.tableCommand(command.replace('table-', ''));
        break;
      default:
        break;
    }
    updateContext();
  }

  function updateContext() {
    const context = editor.getContext();
    const sourceButton = buttons.get('source');
    if (sourceButton) {
      const label = editor.isSourceMode() ? t('Visual editor') : t('Edit source');
      sourceButton.setAttribute('title', label);
      sourceButton.setAttribute('aria-label', label);
      sourceButton.classList.toggle('is-active', editor.isSourceMode());
    }

    const undo = buttons.get('undo');
    const redo = buttons.get('redo');
    if (undo) {
      undo.disabled = editor.historyIndex <= 0;
    }
    if (redo) {
      redo.disabled = editor.historyIndex >= editor.history.length - 1;
    }

    if (context.type === 'heading') {
      blockSelect.value = 'heading' + Math.min(6, Math.max(2, context.level || 2));
    } else if (context.type === 'list') {
      blockSelect.value = context.inList ? 'ul' : 'ul';
    } else if (['paragraph', 'quote', 'code', 'table', 'hr'].includes(context.type)) {
      blockSelect.value = context.type;
    } else {
      blockSelect.value = 'paragraph';
    }

    for (const [name, state] of Object.entries(context.marks)) {
      const control = buttons.get(name);
      if (control) {
        control.classList.toggle('is-active', Boolean(state));
      }
    }
    const linkButton = buttons.get('link');
    if (linkButton) {
      linkButton.classList.toggle('is-active', context.inLink);
    }

    tableGroup.hidden = !context.inTable;
    codeGroup.hidden = !context.inCode;
    if (context.inCode) {
      languageSelect.value = context.language || '';
    }
  }

  return {
    element,
    updateContext,
    openLinkDialog: (link) => dialogs.showLink(link),
    openImageDialog: (image) => dialogs.showImage(image),
    openDirectiveDialog: (item) => dialogs.showDirective(item),
  };
}

import { parseDocument } from 'nomencode';
import { renderBlock, serializeBlock } from './blocks.js';
import { domToSource, parseInline, nodesToDom } from './inline.js';
import { highlight } from './highlight.js';
import { createToolbar } from './toolbar.js';
import {
  closestBlock, closestCell, closestElement, debounce, isCollapsed,
  nodeAtOffset, placeCaret, placeCaretAtEnd, textOffset,
} from './util.js';

let nextId = 1;

const MODE_KEY = 'nomencode-editor-mode';

function blankItem(raw) {
  return { id: nextId++, type: 'blank', raw, hadNewline: raw.endsWith('\n'), start: 0, end: 0 };
}

function assignIds(items) {
  return items.map((item) => ({ ...item, id: nextId++ }));
}

function itemSource(item, raw) {
  const bare = String(raw ?? '').replace(/\n+$/, '');
  return bare + (item.hadNewline === false ? '' : '\n');
}

export class NomenCodeEditor {
  constructor(textarea, options = {}) {
    this.textarea = textarea;
    this.options = options;
    this.t = typeof options.t === 'function' ? options.t : (key) => key;
    this.items = assignIds(parseDocument(textarea.value || '').items);
    this.ensureEditable();
    this.wrappers = new Map();
    this.history = [];
    this.historyIndex = 0;
    this.composing = false;
    this.sourceMode = false;
    this.dirty = false;
    this.submitting = false;
    this.initialSource = textarea.value || '';
    this.pending = new Set();
    this.pendingRange = null;
    this.commitPending = debounce(() => this.flushPending(), 250);
    this.highlightPending = debounce(() => this.highlightActiveCode(), 350);

    this.build();
  }

  build() {
    const doc = this.textarea.ownerDocument;
    this.container = doc.createElement('div');
    this.container.className = 'nce';
    this.container.setAttribute('data-nce-root', '');
    if (this.options.className) {
      this.container.className += ' ' + this.options.className;
    }

    this.modeTabs = {};
    this.modeBar = doc.createElement('div');
    this.modeBar.className = 'nce-modes';
    this.modeBar.setAttribute('role', 'tablist');
    this.modeBar.appendChild(this.modeTab('visual', this.t('Visual editor')));
    this.modeBar.appendChild(this.modeTab('source', this.t('Edit source')));

    this.toolbar = createToolbar(this);
    this.surface = doc.createElement('div');
    this.surface.className = 'nce-surface';
    this.surface.setAttribute('role', 'textbox');
    this.surface.setAttribute('aria-multiline', 'true');

    this.sourceEditor = doc.createElement('textarea');
    this.sourceEditor.className = 'nce-source-editor';
    this.sourceEditor.spellcheck = false;
    this.sourceEditor.hidden = true;

    this.container.appendChild(this.modeBar);
    this.container.appendChild(this.toolbar.element);
    this.container.appendChild(this.surface);
    this.container.appendChild(this.sourceEditor);

    this.textarea.hidden = true;
    this.textarea.parentNode.insertBefore(this.container, this.textarea.nextSibling);

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onInput = this.handleInput.bind(this);
    this.onPaste = this.handlePaste.bind(this);
    this.onClick = this.handleClick.bind(this);
    this.onSelectionChange = this.handleSelectionChange.bind(this);
    this.onCompositionStart = () => { this.composing = true; };
    this.onCompositionEnd = () => { this.composing = false; this.commitActive(); };
    this.onBlur = this.handleBlur.bind(this);
    this.onSubmit = () => {
      this.submitting = true;
      this.commitAll();
      this.dirty = false;
      this.syncTextarea();
    };
    this.onBeforeUnload = (event) => {
      if (!this.dirty || this.submitting) {
        return;
      }
      this.syncTextarea();
      event.preventDefault();
      event.returnValue = '';
    };

    this.surface.addEventListener('keydown', this.onKeyDown);
    this.surface.addEventListener('input', this.onInput);
    this.surface.addEventListener('paste', this.onPaste);
    this.surface.addEventListener('click', this.onClick);
    this.surface.addEventListener('compositionstart', this.onCompositionStart);
    this.surface.addEventListener('compositionend', this.onCompositionEnd);
    this.surface.addEventListener('blur', this.onBlur, true);
    this.sourceEditor.addEventListener('input', () => {
      this.dirty = this.sourceEditor.value !== this.initialSource;
      this.emitChange();
    });
    document.addEventListener('selectionchange', this.onSelectionChange);

    const form = this.textarea.closest('form');
    if (form) {
      form.addEventListener('submit', this.onSubmit);
    }
    window.addEventListener('beforeunload', this.onBeforeUnload);

    this.render();
    if (this.options.startSource === true || this.storedMode() === 'source') {
      this.toggleSource({ focus: false });
    } else {
      this.updateModeBar();
    }
  }

  modeTab(mode, label) {
    const button = this.textarea.ownerDocument.createElement('button');
    button.type = 'button';
    button.className = 'nce-mode';
    button.setAttribute('role', 'tab');
    button.textContent = label;
    button.addEventListener('click', () => {
      if ((mode === 'source') !== this.sourceMode) {
        this.toggleSource();
      }
    });
    this.modeTabs[mode] = button;
    return button;
  }

  modeStorage() {
    try {
      return this.textarea.ownerDocument.defaultView?.localStorage ?? null;
    } catch (error) {
      return null;
    }
  }

  storedMode() {
    try {
      const value = this.modeStorage()?.getItem(MODE_KEY);
      return value === 'source' || value === 'visual' ? value : null;
    } catch (error) {
      return null;
    }
  }

  storeMode() {
    try {
      this.modeStorage()?.setItem(MODE_KEY, this.sourceMode ? 'source' : 'visual');
    } catch (error) {
      // Storage may be unavailable; then the mode just isn't remembered.
    }
  }

  updateModeBar() {
    this.container.dataset.mode = this.sourceMode ? 'source' : 'visual';
    for (const [mode, tab] of Object.entries(this.modeTabs)) {
      const selected = (mode === 'source') === this.sourceMode;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  destroy() {
    document.removeEventListener('selectionchange', this.onSelectionChange);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    const form = this.textarea.closest('form');
    if (form) {
      form.removeEventListener('submit', this.onSubmit);
    }
    this.container.remove();
    this.textarea.hidden = false;
  }

  emitChange() {
    this.container.dispatchEvent(new CustomEvent('nce:change', {
      bubbles: true,
      detail: { source: this.sourceMode ? this.sourceEditor.value : this.source() },
    }));
  }

  ensureEditable() {
    const hasEditable = this.blocks().some((item) => (
      ['paragraph', 'heading', 'list', 'quote', 'code', 'table', 'html', 'rawhtml'].includes(item.type)
    ));
    if (hasEditable) {
      return;
    }
    const last = this.items[this.items.length - 1];
    if (!last || last.type !== 'blank') {
      this.items.push(blankItem('\n'));
    }
    this.items.push({
      id: nextId++,
      type: 'paragraph',
      raw: '',
      hadNewline: false,
      start: 0,
      end: 0,
    });
  }

  blocks() {
    return this.items.filter((item) => item.type !== 'blank');
  }

  item(id) {
    return this.items.find((item) => item.id === Number(id)) ?? null;
  }

  source() {
    return this.items.map((item) => item.raw).join('');
  }

  getSource() {
    if (this.sourceMode) {
      return this.sourceEditor.value;
    }
    this.commitAll();
    return this.source();
  }

  setSource(source, { render = true, keepInitial = false } = {}) {
    this.items = assignIds(parseDocument(String(source ?? '')).items);
    this.ensureEditable();
    if (!keepInitial) {
      this.initialSource = String(source ?? '');
      this.dirty = false;
    }
    if (render && !this.sourceMode) {
      this.render();
    }
    if (this.sourceMode) {
      this.sourceEditor.value = this.source();
    }
    this.syncTextarea();
    this.emitChange();
  }

  syncTextarea() {
    this.textarea.value = this.sourceMode ? this.sourceEditor.value : this.source();
  }

  render() {
    const doc = this.textarea.ownerDocument;
    const scrollTop = this.surface.scrollTop;
    this.surface.textContent = '';
    this.wrappers.clear();

    for (const item of this.items) {
      if (item.type === 'blank') {
        continue;
      }
      const wrapper = renderBlock(item, doc, this.options);
      this.surface.appendChild(wrapper);
      this.wrappers.set(item.id, wrapper);
    }

    if (this.surface.children.length === 0) {
      const empty = blankItem('');
      empty.type = 'paragraph';
      empty.raw = '';
      empty.hadNewline = false;
      this.items = [empty];
      this.render();
      return;
    }

    this.surface.scrollTop = scrollTop;
    this.syncTextarea();
    for (const wrapper of this.wrappers.values()) {
      const code = wrapper.querySelector('pre.nce-code code');
      if (code) {
        this.highlightCode(code);
      }
    }
    this.toolbar.updateContext();
  }

  wrapper(id) {
    return this.wrappers.get(Number(id)) ?? null;
  }

  activeWrapper() {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return null;
    }
    return closestBlock(selection.getRangeAt(0).startContainer);
  }

  editableRoot(wrapper) {
    if (!wrapper) {
      return null;
    }
    const type = wrapper.getAttribute('data-nce-type');
    if (type === 'paragraph' || type === 'heading') {
      return wrapper.querySelector('.nce-text');
    }
    if (type === 'list') {
      return wrapper.querySelector('.nce-lists');
    }
    if (type === 'quote') {
      return wrapper.querySelector('blockquote');
    }
    if (type === 'code') {
      return wrapper.querySelector('code');
    }
    if (type === 'table') {
      return wrapper.querySelector('.nce-table');
    }
    if (type === 'html' || type === 'rawhtml') {
      return wrapper.querySelector('.nce-html-source');
    }
    return null;
  }

  commitBlock(wrapper) {
    if (!wrapper) {
      return;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item || item.type === 'directive' || item.type === 'hr') {
      return;
    }
    if (!item.hadNewline) {
      item.hadNewline = true;
    }
    const root = this.editableRoot(wrapper);
    if (!root) {
      return;
    }
    const raw = serializeBlock(item, root);
    item.raw = itemSource(item, raw);
    const parsed = parseDocument(item.raw).items.find((entry) => entry.type !== 'blank');
    if (parsed) {
      for (const key of ['body', 'text', 'lang', 'entries', 'level', 'name', 'args', 'tag']) {
        if (parsed[key] !== undefined) {
          item[key] = parsed[key];
        }
      }
    }
    this.dirty = this.source() !== this.initialSource;
    this.syncTextarea();
    this.emitChange();
  }

  commitActive() {
    const wrapper = this.activeWrapper();
    if (wrapper) {
      this.commitBlock(wrapper);
    }
  }

  commitAll() {
    if (this.sourceMode) {
      return;
    }
    for (const wrapper of this.wrappers.values()) {
      this.commitBlock(wrapper);
    }
  }

  handleInput(event) {
    if (this.composing) {
      return;
    }
    const wrapper = closestBlock(event.target);
    if (wrapper) {
      this.pending.add(wrapper);
    }
    this.commitPending();
    this.highlightPending();
  }

  flushPending() {
    for (const wrapper of this.pending) {
      if (wrapper.isConnected) {
        this.commitBlock(wrapper);
      }
    }
    this.pending.clear();
  }

  handleBlur(event) {
    const wrapper = closestBlock(event.target);
    if (!wrapper) {
      return;
    }
    this.commitBlock(wrapper);
  }

  handleSelectionChange() {
    if (!this.container.contains(document.activeElement) && !this.container.contains(document.getSelection()?.anchorNode ?? null)) {
      this.toolbar.updateContext();
      return;
    }
    this.toolbar.updateContext();
  }

  focusBlock(id, where = 'start', force = false) {
    const wrapper = this.wrapper(id);
    if (!wrapper) {
      return;
    }
    const root = this.editableRoot(wrapper);
    if (!root) {
      return;
    }
    const target = root.isContentEditable ? root : root.querySelector('[contenteditable="true"]') ?? root;
    target.focus();
    if (where === 'end') {
      placeCaretAtEnd(target);
    } else if (typeof where === 'number') {
      const position = nodeAtOffset(target, where);
      placeCaret(position.node, position.offset);
    } else {
      const first = target.firstChild;
      if (first) {
        placeCaret(first, 0);
      } else {
        placeCaretAtEnd(target);
      }
    }
    if (force) {
      this.surface.scrollTop = wrapper.offsetTop - 24;
    }
  }

  handleKeyDown(event) {
    if (event.isComposing) {
      return;
    }
    const meta = event.metaKey || event.ctrlKey;
    const key = event.key;

    if (meta && !event.shiftKey && !event.altKey) {
      const command = { b: 'bold', i: 'italic', u: 'underline', k: 'link' }[key.toLowerCase()];
      if (command) {
        event.preventDefault();
        if (command === 'link') {
          this.openLinkDialog();
        } else {
          this.exec(command);
        }
        return;
      }
      if (key.toLowerCase() === 's') {
        const form = this.textarea.closest('form');
        if (form) {
          event.preventDefault();
          this.syncTextarea();
          form.requestSubmit();
        }
        return;
      }
    }

    if (meta && event.shiftKey && key.toLowerCase() === 'x') {
      event.preventDefault();
      this.exec('strike');
      return;
    }

    if (meta && event.altKey && /^[0-6]$/.test(key)) {
      event.preventDefault();
      this.setBlockType(key === '0' ? 'paragraph' : 'heading' + Math.max(2, Number(key)));
      return;
    }

    if (meta && event.shiftKey && (key === '7' || key === '8' || key === '9')) {
      event.preventDefault();
      this.setBlockType(key === '7' ? 'ol' : key === '8' ? 'ul' : 'quote');
      return;
    }

    const wrapper = closestBlock(event.target);
    if (!wrapper) {
      return;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));

    if (key === 'Tab') {
      event.preventDefault();
      if (closestCell(event.target)) {
        this.moveCell(event.shiftKey ? -1 : 1);
        return;
      }
      if (closestElement(event.target, 'li')) {
        this.indentItem(event.shiftKey ? -1 : 1);
        return;
      }
      this.insertText(event.shiftKey ? '' : '  ');
      return;
    }

    if (key === 'Enter') {
      if (event.shiftKey) {
        event.preventDefault();
        document.execCommand('insertLineBreak');
        this.commitPending();
        return;
      }
      if (closestCell(event.target)) {
        event.preventDefault();
        this.moveCell(1);
        return;
      }
      if (closestElement(event.target, 'pre.nce-code')) {
        event.preventDefault();
        this.insertText('\n');
        this.commitPending();
        return;
      }
      event.preventDefault();
      if (closestElement(event.target, 'li')) {
        this.splitListItem();
      } else if (closestElement(event.target, '.nce-directive, .nce-html-source')) {
        this.commitPending();
      } else {
        this.splitTextBlock();
      }
      return;
    }

    if (key === 'Backspace') {
      if (this.handleBackspace(event)) {
        return;
      }
      return;
    }

    if (key === 'Delete') {
      if (this.handleDeleteForward(event)) {
        return;
      }
      return;
    }

    if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (this.handleArrow(event)) {
        return;
      }
    }

    if (key === 'Escape') {
      event.target.blur();
    }
  }

  caretAtStart(root) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return false;
    }
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
      return false;
    }
    return textOffset(root, range.startContainer, range.startOffset) === 0;
  }

  caretAtEnd(root) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return false;
    }
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
      return false;
    }
    const total = (root.textContent ?? '').length;
    return textOffset(root, range.startContainer, range.startOffset) >= total;
  }

  handleBackspace(event) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) {
      return false;
    }
    if (closestCell(event.target) || closestElement(event.target, 'pre.nce-code')) {
      return false;
    }

    const wrapper = closestBlock(event.target);
    if (!wrapper) {
      return false;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return false;
    }
    const root = closestElement(event.target, '.nce-text, li');
    if (!root || !this.caretAtStart(root)) {
      return false;
    }

    if (item.type === 'list') {
      event.preventDefault();
      this.handleListBackspace(root);
      return true;
    }

    if (item.type === 'heading') {
      event.preventDefault();
      this.setBlockType('paragraph');
      return true;
    }

    if (item.type === 'quote') {
      event.preventDefault();
      const previous = this.previousTextBlock(item.id);
      const text = domToSource(root);
      if (previous) {
        this.mergeBlocks(previous, item, text);
      } else {
        this.setBlockType('paragraph');
      }
      return true;
    }

    if (item.type === 'paragraph') {
      const previous = this.previousTextBlock(item.id);
      if (!previous) {
        return false;
      }
      event.preventDefault();
      this.mergeBlocks(previous, item, domToSource(root));
      return true;
    }

    return false;
  }

  handleDeleteForward(event) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) {
      return false;
    }
    if (closestCell(event.target) || closestElement(event.target, 'pre.nce-code')) {
      return false;
    }

    const wrapper = closestBlock(event.target);
    if (!wrapper) {
      return false;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item || !['paragraph', 'heading', 'quote'].includes(item.type)) {
      return false;
    }
    const root = closestElement(event.target, '.nce-text');
    if (!root || !this.caretAtEnd(root)) {
      return false;
    }
    const next = this.nextTextBlock(item.id);
    if (!next) {
      return false;
    }

    event.preventDefault();
    this.pushHistory();
    this.commitBlock(wrapper);
    const currentRoot = this.editableRoot(wrapper);
    const nextRoot = this.editableRoot(this.wrapper(next.id));
    item.type = 'paragraph';
    item.raw = itemSource(item, (currentRoot ? domToSource(currentRoot) : '') + (nextRoot ? domToSource(nextRoot) : ''));
    this.removeItem(next.id);
    this.render();
    this.focusBlock(item.id, 'end', true);
    return true;
  }

  handleArrow(event) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) {
      return false;
    }
    const wrapper = closestBlock(event.target);
    if (!wrapper) {
      return false;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return false;
    }
    const root = closestElement(event.target, '.nce-text, li, code, .nce-html-source');
    if (!root) {
      return false;
    }

    const blocks = this.blocks();
    const index = blocks.findIndex((entry) => entry.id === item.id);

    if (event.key === 'ArrowUp' && this.caretAtStart(root)) {
      const previous = index > 0 ? blocks[index - 1] : null;
      if (previous) {
        event.preventDefault();
        this.focusBlock(previous.id, 'end');
        return true;
      }
    }

    if (event.key === 'ArrowDown' && this.caretAtEnd(root)) {
      const next = index >= 0 && index + 1 < blocks.length ? blocks[index + 1] : null;
      if (next) {
        event.preventDefault();
        this.focusBlock(next.id, 'start');
        return true;
      }
    }

    return false;
  }

  handleListBackspace(root) {
    this.pushHistory();
    const list = closestElement(root, 'ul, ol');
    if (!list) {
      return;
    }
    const wrapper = closestBlock(list);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    const entries = this.listEntries(list);
    const li = closestElement(root, 'li');
    const index = Array.from(list.querySelectorAll('li')).indexOf(li);

    if (index === -1) {
      return;
    }

    const entry = entries[index];
    if (!entry) {
      return;
    }

    if (entry.text === '' && entries.length > 1) {
      entries.splice(index, 1);
      this.replaceList(item, entries);
      this.render();
      this.focusBlock(item.id, index > 0 ? 'end' : 'start');
      return;
    }

    if (entry.depth > 1) {
      entry.depth--;
      this.replaceList(item, entries);
      this.render();
      this.focusBlock(item.id, 'start');
      return;
    }

    entries.splice(index, 1);
    const paragraphText = entry.text;
    if (entries.length === 0) {
      item.type = 'paragraph';
      item.raw = itemSource(item, paragraphText);
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    this.replaceList(item, entries);
    const listIndex = this.items.indexOf(item);
    const newItem = {
      id: nextId++,
      type: 'paragraph',
      raw: itemSource({ hadNewline: true }, paragraphText),
      hadNewline: true,
      start: 0,
      end: 0,
    };
    this.items.splice(listIndex, 0, newItem, blankItem('\n'));
    this.render();
    this.focusBlock(newItem.id, 'end');
  }

  listEntries(list) {
    const entries = [];
    const walk = (element, depth) => {
      for (const li of element.children) {
        if (li.tagName !== 'LI') {
          continue;
        }
        const clone = li.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach((nested) => nested.remove());
        entries.push({ depth, ordered: element.tagName === 'OL', text: domToSource(clone).trim() });
        for (const nested of li.children) {
          if (nested.tagName === 'UL' || nested.tagName === 'OL') {
            walk(nested, depth + 1);
          }
        }
      }
    };
    walk(list, 1);
    return entries;
  }

  replaceList(item, entries) {
    item.entries = entries;
    item.type = 'list';
    item.raw = itemSource(item, '::* placeholder');
  }

  splitListItem() {
    this.pushHistory();
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    const range = selection.getRangeAt(0);
    const li = closestElement(range.startContainer, 'li');
    const list = closestElement(range.startContainer, 'ul, ol');
    if (!li || !list) {
      return;
    }
    const wrapper = closestBlock(li);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return;
    }
    const entries = this.listEntries(list);
    const index = Array.from(list.querySelectorAll('li')).indexOf(li);
    const entry = entries[index];
    if (!entry) {
      return;
    }

    const nested = Array.from(li.children).find((child) => child.tagName === 'UL' || child.tagName === 'OL');
    const endOffset = nested ? Array.prototype.indexOf.call(li.childNodes, nested) : li.childNodes.length;
    const headRange = document.createRange();
    headRange.setStart(li, 0);
    headRange.setEnd(range.startContainer, range.startOffset);
    const tailRange = document.createRange();
    tailRange.setStart(range.startContainer, range.startOffset);
    tailRange.setEnd(li, endOffset);
    const head = rangeSource(headRange);
    const tail = rangeSource(tailRange);

    if (head === '' && tail === '') {
      if (entry.depth > 1) {
        entry.depth--;
      } else {
        entries.splice(index, 1);
        if (entries.length === 0) {
          item.type = 'paragraph';
          item.raw = itemSource(item, '');
          this.render();
          this.focusBlock(item.id, 'start');
          return;
        }
        this.replaceList(item, entries);
        const listIndex = this.items.indexOf(item);
        const paragraph = {
          id: nextId++,
          type: 'paragraph',
          raw: itemSource({ hadNewline: true }, ''),
          hadNewline: true,
          start: 0,
          end: 0,
        };
        this.items.splice(listIndex + 1, 0, blankItem('\n'), paragraph);
        this.render();
        this.focusBlock(paragraph.id, 'start');
        return;
      }
      this.replaceList(item, entries);
      this.render();
      this.focusBlock(item.id, 'start');
      return;
    }

    entry.text = head;
    entries.splice(index + 1, 0, { depth: entry.depth, ordered: entry.ordered, text: tail });
    this.replaceList(item, entries);
    this.render();
    this.focusBlock(item.id, 'start');
  }

  splitTextBlock() {
    this.pushHistory();
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    const range = selection.getRangeAt(0);
    const root = closestElement(range.startContainer, '.nce-text');
    if (!root) {
      return;
    }
    const wrapper = closestBlock(root);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return;
    }

    if (item.type === 'quote') {
      const fragment = range.extractContents();
      const paragraph = document.createElement('p');
      paragraph.className = 'nce-text';
      paragraph.setAttribute('contenteditable', 'true');
      paragraph.appendChild(fragment);
      if (paragraph.textContent === '' && !paragraph.querySelector('img, br')) {
        paragraph.appendChild(document.createElement('br'));
      }
      root.after(paragraph);
      this.commitBlock(wrapper);
      paragraph.focus();
      placeCaret(paragraph, 0);
      return;
    }

    const tail = rangeSource(endRange(range, root));
    const head = rangeSource(startRange(range, root));

    const newItem = {
      id: nextId++,
      type: 'paragraph',
      raw: itemSource({ hadNewline: true }, tail),
      hadNewline: true,
      start: 0,
      end: 0,
    };

    item.raw = itemSource(item, head);
    item.type = item.type === 'heading' ? 'paragraph' : item.type;

    const index = this.items.indexOf(item);
    const nextItem = this.items[index + 1];
    const inserts = [];
    if (nextItem && nextItem.type !== 'blank') {
      inserts.push(blankItem('\n'));
    }
    inserts.push(newItem);
    this.items.splice(index + 1, 0, ...inserts);

    this.render();
    this.focusBlock(newItem.id, 'start', true);
  }

  previousTextBlock(id) {
    const blocks = this.blocks();
    const index = blocks.findIndex((item) => item.id === Number(id));
    for (let cursor = index - 1; cursor >= 0; cursor--) {
      if (['paragraph', 'heading', 'quote'].includes(blocks[cursor].type)) {
        return blocks[cursor];
      }
    }
    return null;
  }

  nextTextBlock(id) {
    const blocks = this.blocks();
    const index = blocks.findIndex((item) => item.id === Number(id));
    for (let cursor = index + 1; cursor < blocks.length; cursor++) {
      if (['paragraph', 'heading', 'quote'].includes(blocks[cursor].type)) {
        return blocks[cursor];
      }
    }
    return null;
  }

  mergeBlocks(previous, current, currentText) {
    this.pushHistory();
    this.commitBlock(this.wrapper(previous.id));
    const previousWrapper = this.wrapper(previous.id);
    const previousRoot = this.editableRoot(previousWrapper);
    const previousText = previousRoot ? domToSource(previousRoot) : '';
    const mergedText = previousText + currentText;
    previous.raw = itemSource(previous, mergedText);
    if (previous.type === 'heading') {
      previous.type = 'paragraph';
    }
    this.removeItem(current.id);
    this.render();
    this.focusBlock(previous.id, 'end', true);
  }

  removeItem(id) {
    const index = this.items.findIndex((item) => item.id === Number(id));
    if (index === -1) {
      return;
    }
    this.items.splice(index, 1);
    if (this.items[index] && this.items[index].type === 'blank') {
      this.items.splice(index, 1);
    } else if (this.items[index - 1] && this.items[index - 1].type === 'blank') {
      this.items.splice(index - 1, 1);
    }
  }

  removeBlock(id) {
    this.removeItem(id);
  }

  insertBlockAfter(id, raw, type = 'paragraph') {
    const index = this.items.findIndex((item) => item.id === Number(id));
    if (index === -1) {
      return null;
    }
    const parsed = assignIds(parseDocument(raw).items).filter((item) => item.type !== 'blank');
    const block = parsed[0] ?? {
      id: nextId++, type, raw: itemSource({ hadNewline: true }, raw), hadNewline: true, start: 0, end: 0,
    };
    const next = this.items[index + 1];
    const inserts = next && next.type !== 'blank' ? [blankItem('\n'), block] : [block];
    this.items.splice(index + 1, 0, ...inserts);
    return block;
  }

  insertText(text) {
    document.execCommand('insertText', false, text);
    this.commitPending();
  }

  exec(command) {
    const map = { bold: 'bold', italic: 'italic', underline: 'underline', strike: 'strikeThrough' };
    if (map[command]) {
      document.execCommand(map[command], false);
    } else if (command === 'code') {
      this.wrapSelection('code');
    } else if (command === 'mark') {
      this.wrapSelection('mark');
    } else if (command === 'sub') {
      this.wrapSelection('sub');
    } else if (command === 'sup') {
      this.wrapSelection('sup');
    } else if (command === 'clear') {
      document.execCommand('removeFormat');
      this.unwrapSelection(['span']);
    }
    this.commitPending();
    this.toolbar.updateContext();
  }

  wrapSelection(tag) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    const range = selection.getRangeAt(0);
    if (range.collapsed) {
      return;
    }
    const element = document.createElement(tag);
    try {
      range.surroundContents(element);
    } catch (error) {
      element.appendChild(range.extractContents());
      range.insertNode(element);
    }
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  unwrapSelection(tags) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    let node = selection.getRangeAt(0).startContainer;
    while (node && node !== this.surface) {
      if (node.nodeType === 1 && tags.includes(node.tagName.toLowerCase())) {
        const parent = node.parentNode;
        while (node.firstChild) {
          parent.insertBefore(node.firstChild, node);
        }
        parent.removeChild(node);
        return;
      }
      node = node.parentNode;
    }
  }

  setBlockType(type) {
    const wrapper = this.activeWrapper();
    if (!wrapper) {
      return;
    }
    this.commitBlock(wrapper);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return;
    }
    const root = this.editableRoot(wrapper) ?? closestElement(document.getSelection()?.anchorNode, '.nce-text, li');
    let text = '';
    if (item.type === 'list' && root) {
      const li = root.querySelector('li');
      if (li) {
        const clone = li.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach((nested) => nested.remove());
        text = domToSource(clone).trim();
      }
    } else if (item.type === 'table' && root) {
      const cell = root.querySelector('th, td');
      text = cell ? domToSource(cell).trim() : '';
    } else if (item.type === 'quote' && root) {
      const paragraph = root.querySelector('p');
      text = paragraph ? domToSource(paragraph).trim() : '';
    } else if (root) {
      text = domToSource(root).trim();
    }
    this.pushHistory();

    if (type === 'paragraph' || type.startsWith('heading')) {
      item.type = type === 'paragraph' ? 'paragraph' : 'heading';
      item.level = type === 'paragraph' ? undefined : Math.min(6, Math.max(2, Number(type.replace('heading', '')) || 2));
      item.raw = itemSource(item, text);
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    if (type === 'ul' || type === 'ol') {
      item.type = 'list';
      item.entries = [{ depth: 1, ordered: type === 'ol', text }];
      item.raw = itemSource(item, '::' + (type === 'ol' ? '#' : '*') + ' ' + text);
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    if (type === 'quote') {
      item.type = 'quote';
      item.body = text;
      item.raw = itemSource(item, text === '' ? '::> ' : '::> ' + text);
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    if (type === 'code') {
      item.type = 'code';
      item.lang = '';
      item.body = text;
      item.raw = itemSource(item, '::code\n' + text + '\n::end');
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    if (type === 'table') {
      item.type = 'table';
      const cells = text === '' ? ['', ''] : [text, ''];
      item.body = '| ' + cells.join(' | ') + ' |\n| --- | --- |\n|  |  |';
      item.raw = itemSource(item, '::table\n' + item.body + '\n::end');
      this.render();
      this.focusBlock(item.id, 'end');
      return;
    }

    if (type === 'hr') {
      item.type = 'hr';
      item.raw = itemSource(item, '::---');
      this.render();
    }
  }

  indentItem(delta) {
    this.pushHistory();
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    const li = closestElement(selection.getRangeAt(0).startContainer, 'li');
    const list = closestElement(li, 'ul, ol');
    if (!li || !list) {
      return;
    }
    const wrapper = closestBlock(li);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    const entries = this.listEntries(list);
    const index = Array.from(list.querySelectorAll('li')).indexOf(li);
    const entry = entries[index];
    if (!entry) {
      return;
    }
    const depth = Math.max(1, Math.min(64, entry.depth + delta));
    if (depth === entry.depth) {
      return;
    }
    entry.depth = depth;
    this.replaceList(item, entries);
    this.render();
    this.focusBlock(item.id, 'start');
  }

  moveCell(delta) {
    const selection = document.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }
    const cell = closestCell(selection.getRangeAt(0).startContainer);
    if (!cell) {
      return;
    }
    const table = cell.closest('table');
    const cells = Array.from(table.querySelectorAll('th, td'));
    const index = cells.indexOf(cell);
    const next = cells[index + delta];
    if (next) {
      next.focus();
      placeCaretAtEnd(next);
      return;
    }
    if (delta > 0) {
      this.tableCommand('add-row');
    }
  }

  tableCommand(command, value) {
    const selection = document.getSelection();
    const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
    const cell = closestCell(node);
    if (!cell) {
      return;
    }
    const table = cell.closest('table');
    const row = cell.closest('tr');
    const wrapper = closestBlock(table);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    if (!item) {
      return;
    }

    this.pushHistory();
    const cells = Array.from(row.children);
    const column = cells.indexOf(cell);

    if (command === 'add-row') {
      const newRow = document.createElement('tr');
      const sourceRow = row.parentElement.tagName === 'THEAD' ? table.querySelector('tbody tr') ?? row : row;
      const width = table.querySelector('thead th') ? table.querySelectorAll('thead th').length : cells.length;
      for (let index = 0; index < width; index++) {
        const td = document.createElement('td');
        td.setAttribute('contenteditable', 'true');
        td.appendChild(document.createElement('br'));
        newRow.appendChild(td);
      }
      if (row.parentElement.tagName === 'THEAD') {
        table.querySelector('tbody').insertBefore(newRow, table.querySelector('tbody').firstChild);
      } else {
        row.parentElement.insertBefore(newRow, row.nextSibling);
      }
      const targetCell = newRow.children[Math.min(column, newRow.children.length - 1)];
      const focusIndex = Array.from(table.querySelectorAll('th, td')).indexOf(targetCell);
      this.commitBlock(wrapper);
      this.render();
      this.focusCell(item.id, focusIndex);
      return;
    }

    if (command === 'delete-row') {
      if (table.querySelectorAll('tr').length <= 2) {
        this.setBlockType('paragraph');
        return;
      }
      row.remove();
      this.commitBlock(wrapper);
      this.render();
      this.focusCell(item.id, Math.max(0, column));
      return;
    }

    if (command === 'add-column') {
      const width = table.querySelectorAll('thead th').length || cells.length;
      for (const tr of table.querySelectorAll('tr')) {
        const reference = tr.children[Math.min(column, tr.children.length - 1)];
        const created = document.createElement(reference?.tagName === 'TH' ? 'th' : 'td');
        created.setAttribute('contenteditable', 'true');
        created.appendChild(document.createElement('br'));
        tr.insertBefore(created, reference ? reference.nextSibling : null);
      }
      const target = Array.from(table.querySelectorAll('tr')).map((tr) => tr.children[column + 1]).filter(Boolean);
      const focusIndex = target.length > 0 ? Array.from(table.querySelectorAll('th, td')).indexOf(target[0]) : 0;
      this.commitBlock(wrapper);
      this.render();
      this.focusCell(item.id, focusIndex + (table.querySelector('thead th') ? 0 : 0));
      return;
    }

    if (command === 'delete-column') {
      const width = row.children.length;
      if (width <= 2) {
        this.setBlockType('paragraph');
        return;
      }
      for (const tr of table.querySelectorAll('tr')) {
        if (tr.children[column]) {
          tr.children[column].remove();
        }
      }
      this.commitBlock(wrapper);
      this.render();
      this.focusCell(item.id, Math.max(0, column - 1));
      return;
    }

    if (command === 'delete-table') {
      this.setBlockType('paragraph');
      return;
    }

    if (command === 'align') {
      const current = cell.getAttribute('data-nce-align') ?? '';
      const next = current === '' ? 'left' : current === 'left' ? 'center' : current === 'center' ? 'right' : '';
      for (const tr of table.querySelectorAll('tr')) {
        const target = tr.children[column];
        if (!target) {
          continue;
        }
        if (next === '') {
          target.removeAttribute('data-nce-align');
          target.style.textAlign = '';
        } else {
          target.setAttribute('data-nce-align', next);
          target.style.textAlign = next;
        }
      }
      this.commitBlock(wrapper);
      this.render();
      this.focusCell(item.id, Array.from(table.querySelectorAll('th, td')).indexOf(cell));
      return;
    }

    if (command === 'language') {
      return;
    }
  }

  focusCell(id, index) {
    const wrapper = this.wrapper(id);
    const cells = wrapper ? wrapper.querySelectorAll('th, td') : [];
    const cell = cells[Math.max(0, Math.min(index, cells.length - 1))];
    if (cell) {
      cell.focus();
      placeCaretAtEnd(cell);
      cell.scrollIntoView({ block: 'nearest' });
    }
  }

  setCodeLanguage(lang) {
    this.pushHistory();
    const wrapper = this.activeWrapper();
    if (!wrapper) {
      return;
    }
    const code = wrapper.querySelector('code');
    if (!code) {
      return;
    }
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    item.lang = lang;
    if (lang === '') {
      code.removeAttribute('data-nce-lang');
    } else {
      code.setAttribute('data-nce-lang', lang);
    }
    this.commitBlock(wrapper);
    this.highlightCode(code);
  }

  highlightCode(code) {
    if (!code || this.composing) {
      return;
    }
    const lang = code.getAttribute('data-nce-lang') ?? '';
    const text = code.textContent ?? '';
    if (text === '') {
      return;
    }
    const html = highlight(text, lang);
    if (html === code.innerHTML) {
      return;
    }
    const selection = document.getSelection();
    let caret = null;
    let anchor = null;
    if (selection && selection.rangeCount > 0 && code.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      caret = textOffset(code, range.endContainer, range.endOffset);
      anchor = textOffset(code, range.startContainer, range.startOffset);
    }
    code.innerHTML = html;
    if (caret !== null) {
      const start = nodeAtOffset(code, Math.min(anchor, caret));
      const end = nodeAtOffset(code, Math.max(anchor, caret));
      const range = document.createRange();
      range.setStart(start.node, start.offset);
      range.setEnd(end.node, end.offset);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  highlightActiveCode() {
    const wrapper = this.activeWrapper();
    const code = wrapper ? wrapper.querySelector('code') : null;
    if (code && !this.composing) {
      this.highlightCode(code);
    }
  }

  handlePaste(event) {
    const selection = document.getSelection();
    const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
    const inCode = closestElement(node, 'pre.nce-code');
    const inCell = closestCell(node);
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (text === '') {
      return;
    }

    if (inCode || inCell) {
      event.preventDefault();
      document.execCommand('insertText', false, inCell ? text.replace(/\n+/g, ' ') : text);
      this.commitPending();
      return;
    }

    if (!text.includes('\n')) {
      return;
    }

    event.preventDefault();
    const wrapper = closestBlock(node);
    if (!wrapper) {
      return;
    }
    this.pushHistory();
    this.commitBlock(wrapper);
    const item = this.item(wrapper.getAttribute('data-nce-block'));
    const root = closestElement(node, '.nce-text');
    const range = selection.getRangeAt(0);
    const tail = root ? rangeSource(endRange(range, root)) : '';
    const head = root ? rangeSource(startRange(range, root)) : '';

    item.raw = itemSource(item, head);
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
    const newItems = [];
    for (const line of lines) {
      newItems.push({
        id: nextId++,
        type: 'paragraph',
        raw: itemSource({ hadNewline: true }, line),
        hadNewline: true,
        start: 0,
        end: 0,
      });
    }
    if (tail !== '') {
      newItems.push({
        id: nextId++,
        type: 'paragraph',
        raw: itemSource({ hadNewline: true }, tail),
        hadNewline: true,
        start: 0,
        end: 0,
      });
    }

    const index = this.items.indexOf(item);
    const inserts = [];
    newItems.forEach((entry, position) => {
      inserts.push(entry);
      if (position < newItems.length - 1) {
        inserts.push(blankItem('\n'));
      }
    });
    const next = this.items[index + 1];
    if (next && next.type !== 'blank') {
      inserts.push(blankItem('\n'));
    }
    this.items.splice(index + 1, 0, ...inserts);
    this.render();
    const focus = newItems[newItems.length - 1];
    if (focus) {
      this.focusBlock(focus.id, 'end', true);
    }
  }

  handleClick(event) {
    const action = event.target.closest('[data-nce-action]');
    if (action && action.getAttribute('data-nce-action') === 'edit-directive') {
      event.preventDefault();
      const wrapper = closestBlock(action);
      const item = this.item(wrapper.getAttribute('data-nce-block'));
      this.openDirectiveDialog(item);
      return;
    }
    if (event.target.classList.contains('nce-image')) {
      event.preventDefault();
      this.openImageDialog(event.target);
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      const link = event.target.closest('[data-nce-target], [data-nce-url]');
      if (link) {
        event.preventDefault();
        this.openLinkDialog(link);
      }
    }
  }

  getContext() {
    const selection = document.getSelection();
    const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
    const wrapper = node ? closestBlock(node) : null;
    const type = wrapper?.getAttribute('data-nce-type') ?? '';
    const cell = node ? closestCell(node) : null;
    const code = node ? closestElement(node, 'pre.nce-code') : null;
    const link = node ? closestElement(node, '[data-nce-target], [data-nce-url]') : null;
    const item = wrapper ? this.item(wrapper.getAttribute('data-nce-block')) : null;
    let marks = { bold: false, italic: false, underline: false, strike: false };
    try {
      marks = {
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
      };
    } catch (error) {
      marks = { bold: false, italic: false, underline: false, strike: false };
    }

    return {
      type,
      level: item?.level ?? 0,
      inTable: Boolean(cell),
      inCode: Boolean(code),
      inList: Boolean(node && closestElement(node, 'li')),
      inQuote: type === 'quote',
      inLink: Boolean(link),
      inImage: Boolean(node && closestElement(node, '.nce-image')),
      language: code?.getAttribute('data-nce-lang') ?? '',
      marks,
    };
  }

  toggleSource({ focus = true } = {}) {
    if (!this.sourceMode) {
      this.commitAll();
      this.sourceEditor.value = this.source();
      this.sourceMode = true;
      this.surface.hidden = true;
      this.sourceEditor.hidden = false;
      this.sourceEditor.style.height = Math.max(320, this.surface.offsetHeight) + 'px';
      if (focus) {
        this.sourceEditor.focus();
      }
    } else {
      this.setSource(this.sourceEditor.value, { keepInitial: true });
      this.sourceMode = false;
      this.sourceEditor.hidden = true;
      this.surface.hidden = false;
      this.render();
      this.focusBlock(this.blocks()[0]?.id, 'start');
    }
    this.storeMode();
    this.updateModeBar();
    this.toolbar.updateContext();
  }

  isSourceMode() {
    return this.sourceMode;
  }

  pushHistory() {
    this.commitAll();
    const source = this.source();
    if (this.history[this.historyIndex] === source) {
      return;
    }
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(source);
    this.historyIndex = this.history.length - 1;
    if (this.history.length > 80) {
      this.history.shift();
      this.historyIndex--;
    }
  }

  undo() {
    if (this.sourceMode) {
      return;
    }
    this.commitAll();
    const current = this.source();
    if (this.history.length === 0) {
      this.history = [current];
      this.historyIndex = 0;
      return;
    }
    if (this.history[this.historyIndex] !== current) {
      this.history = this.history.slice(0, this.historyIndex + 1);
      this.history.push(current);
      this.historyIndex++;
    }
    if (this.historyIndex <= 0) {
      return;
    }
    this.historyIndex--;
    this.applyHistory(this.history[this.historyIndex]);
  }

  redo() {
    if (this.sourceMode) {
      return;
    }
    this.commitAll();
    if (this.historyIndex >= this.history.length - 1) {
      return;
    }
    this.historyIndex++;
    this.applyHistory(this.history[this.historyIndex]);
  }

  applyHistory(source) {
    const active = this.activeWrapper();
    const id = active ? Number(active.getAttribute('data-nce-block')) : null;
    this.items = assignIds(parseDocument(source).items);
    this.ensureEditable();
    this.dirty = this.source() !== this.initialSource;
    this.render();
    if (id !== null && this.wrapper(id)) {
      this.focusBlock(id, 'start');
    } else {
      const first = this.blocks()[0];
      if (first) {
        this.focusBlock(first.id, 'start');
      }
    }
    this.syncTextarea();
    this.emitChange();
  }

  openLinkDialog(element = null) {
    this.toolbar.openLinkDialog(element);
  }

  openImageDialog(element = null) {
    this.toolbar.openImageDialog(element);
  }

  openDirectiveDialog(item) {
    this.toolbar.openDirectiveDialog(item);
  }

  updateDirective(item, raw) {
    const match = /^@([a-z][a-z0-9_.-]*)(?:\|(.*))?$/i.exec(raw.trim());
    if (!match) {
      return;
    }
    this.pushHistory();
    item.name = match[1].toLowerCase();
    item.args = match[2] ?? '';
    item.raw = itemSource(item, '@' + item.name + (item.args ? '|' + item.args : ''));
    this.render();
  }

  insertLink(target, label, existing = null) {
    const range = this.savedRange();
    if (!range) {
      return;
    }
    this.pushHistory();
    const span = document.createElement('span');
    span.className = 'nce-link';
    const internal = !/^[a-z][a-z0-9+.-]*:/i.test(target);
    if (internal) {
      span.setAttribute('data-nce-target', target);
    } else {
      span.className += ' nce-link--url';
      span.setAttribute('data-nce-url', target);
    }
    span.setAttribute('contenteditable', 'true');

    if (existing) {
      while (existing.firstChild) {
        span.appendChild(existing.firstChild);
      }
      existing.replaceWith(span);
      if (label !== '') {
        span.textContent = label;
      }
    } else if (!range.collapsed) {
      const fragment = range.extractContents();
      span.appendChild(fragment);
      range.insertNode(span);
      if (label !== '' && !fragment.textContent) {
        span.textContent = label;
      }
    } else {
      span.textContent = label || target;
      range.insertNode(span);
    }

    const after = document.createRange();
    after.setStartAfter(span);
    after.collapse(true);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(after);
    this.commitBlock(closestBlock(span));
  }

  removeLink(element) {
    if (!element) {
      return;
    }
    this.pushHistory();
    const wrapper = closestBlock(element);
    const parent = element.parentNode;
    while (element.firstChild) {
      parent.insertBefore(element.firstChild, element);
    }
    parent.removeChild(element);
    this.commitBlock(wrapper);
  }

  insertImage(src, alt, existing = null) {
    const range = this.savedRange();
    if (!range) {
      return;
    }
    this.pushHistory();
    const image = document.createElement('img');
    image.className = 'nce-image';
    image.setAttribute('data-nce-src', src);
    image.setAttribute('src', src);
    image.setAttribute('alt', alt);
    image.setAttribute('contenteditable', 'false');
    image.setAttribute('draggable', 'false');
    if (existing) {
      existing.replaceWith(image);
    } else {
      range.deleteContents();
      range.insertNode(image);
    }
    this.commitBlock(closestBlock(image));
  }

  savedRange() {
    const selection = document.getSelection();
    if (selection && selection.rangeCount > 0 && this.surface.contains(selection.anchorNode)) {
      return selection.getRangeAt(0).cloneRange();
    }
    if (this.pendingRange && this.surface.contains(this.pendingRange.startContainer)) {
      return this.pendingRange;
    }
    const active = this.activeWrapper() ?? this.wrapper(this.blocks()[0]?.id);
    const root = active ? this.editableRoot(active) : null;
    if (!root) {
      return null;
    }
    const range = document.createRange();
    range.selectNodeContents(root);
    range.collapse(false);
    return range;
  }

  rememberRange() {
    const selection = document.getSelection();
    this.pendingRange = selection && selection.rangeCount > 0 && this.surface.contains(selection.anchorNode)
      ? selection.getRangeAt(0).cloneRange()
      : null;
  }

  clearRange() {
    this.pendingRange = null;
  }
}

function endRange(range, root) {
  const tail = range.cloneRange();
  tail.setEnd(root, root.childNodes.length);
  return tail;
}

function startRange(range, root) {
  const head = range.cloneRange();
  head.setStart(root, 0);
  head.setEnd(range.startContainer, range.startOffset);
  return head;
}

function rangeSource(range) {
  const fragment = range.cloneContents();
  const temp = document.createElement('div');
  temp.appendChild(fragment);
  return domToSource(temp).trim();
}

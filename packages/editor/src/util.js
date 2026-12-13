export function closestBlock(node) {
  let element = node && node.nodeType === 3 ? node.parentElement : node;
  while (element && !(element instanceof Element && element.hasAttribute('data-nce-block'))) {
    element = element ? element.parentElement : null;
  }
  return element;
}

export function closestCell(node) {
  let element = node && node.nodeType === 3 ? node.parentElement : node;
  while (element && !(element instanceof Element && (element.tagName === 'TD' || element.tagName === 'TH'))) {
    element = element ? element.parentElement : null;
  }
  return element;
}

export function isEditableElement(node) {
  return node instanceof Element && (node.isContentEditable || node.hasAttribute('contenteditable'));
}

export function textOffset(root, node, offset) {
  let total = 0;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(candidate) {
      if (candidate.nodeType === 3) {
        return candidate.parentElement && candidate.parentElement.tagName === 'BR' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
      return candidate.tagName === 'BR' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === 3) {
      if (current === node) {
        return total + offset;
      }
      total += current.nodeValue.length;
    } else if (current.tagName === 'BR') {
      if (current === node) {
        return total + offset;
      }
      total += 1;
    }
    current = walker.nextNode();
  }

  return total;
}

export function nodeAtOffset(root, target) {
  let total = 0;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
  let last = null;
  let current = walker.nextNode();

  while (current) {
    if (current.nodeType === 3) {
      const length = current.nodeValue.length;
      if (target <= total + length) {
        return { node: current, offset: Math.max(0, target - total) };
      }
      total += length;
      last = current;
    } else if (current.tagName === 'BR') {
      if (target <= total + 1) {
        return { node: current.parentNode, offset: Array.prototype.indexOf.call(current.parentNode.childNodes, current) + 1 };
      }
      total += 1;
    }
    current = walker.nextNode();
  }

  if (last) {
    return { node: last, offset: last.nodeValue.length };
  }
  return { node: root, offset: root.childNodes.length };
}

export function placeCaret(node, offset) {
  const selection = node.ownerDocument.getSelection();
  if (!selection) {
    return;
  }
  const range = node.ownerDocument.createRange();
  range.setStart(node, Math.min(offset ?? 0, node.nodeType === 3 ? node.nodeValue.length : node.childNodes.length));
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function placeCaretAtEnd(element) {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = element.ownerDocument.getSelection();
  if (selection) {
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

export function isCollapsed() {
  const selection = document.getSelection();
  return !selection || selection.rangeCount === 0 || selection.isCollapsed;
}

export function closestElement(node, selector) {
  let element = node && node.nodeType === 3 ? node.parentElement : node;
  while (element && !(element instanceof Element && element.matches(selector))) {
    element = element ? element.parentElement : null;
  }
  return element;
}

export function isInCode(element) {
  return Boolean(closestElement(element, 'pre.nce-code'));
}

export function debounce(fn, delay) {
  let timer = null;
  const wrapped = (...args) => {
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, delay);
  };
  wrapped.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return wrapped;
}

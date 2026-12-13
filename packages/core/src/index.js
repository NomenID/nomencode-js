import {
  createRenderer,
  outline,
  parse,
  redirect,
  render,
  renderDetailed,
  renderText,
  sanitizeHtml,
} from './renderer.js';

export {
  createRenderer,
  outline,
  parse,
  redirect,
  render,
  renderDetailed,
  renderText,
  sanitizeHtml,
};

export { block, sanitize, tag } from './html.js';
export { parseDocument, rawHtmlBlock, sourceFromItems, startsBlock } from './document.js';
export { defaultPolicy, normalizePolicy } from './policy.js';
export { TemplateError } from './templates.js';

export const languageVersion = '3.0';
export const version = '0.1.0';

export default {
  render,
  renderDetailed,
  renderText,
  parse,
  outline,
  redirect,
  sanitizeHtml,
  createRenderer,
  languageVersion,
  version,
};

"use strict";
var NomenCode = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/core/src/index.js
  var index_exports = {};
  __export(index_exports, {
    TemplateError: () => TemplateError,
    block: () => block,
    createRenderer: () => createRenderer,
    default: () => index_default,
    defaultPolicy: () => defaultPolicy,
    languageVersion: () => languageVersion,
    normalizePolicy: () => normalizePolicy,
    outline: () => outline,
    parse: () => parse,
    parseDocument: () => parseDocument,
    rawHtmlBlock: () => rawHtmlBlock,
    redirect: () => redirect,
    render: () => render,
    renderDetailed: () => renderDetailed,
    renderText: () => renderText,
    sanitize: () => sanitize,
    sanitizeHtml: () => sanitizeHtml,
    sourceFromItems: () => sourceFromItems,
    startsBlock: () => startsBlock,
    tag: () => tag,
    version: () => version
  });

  // packages/core/src/escape.js
  var NAMED_ENTITIES = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: "\xA0",
    copy: "\xA9",
    reg: "\xAE",
    trade: "\u2122",
    hellip: "\u2026",
    mdash: "\u2014",
    ndash: "\u2013",
    lsquo: "\u2018",
    rsquo: "\u2019",
    ldquo: "\u201C",
    rdquo: "\u201D",
    laquo: "\xAB",
    raquo: "\xBB",
    times: "\xD7",
    divide: "\xF7",
    deg: "\xB0",
    middot: "\xB7",
    bull: "\u2022",
    euro: "\u20AC",
    pound: "\xA3",
    yen: "\xA5",
    sect: "\xA7",
    para: "\xB6"
  };
  var HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  };
  var encoder = typeof TextEncoder === "function" ? new TextEncoder() : null;
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
  }
  function utf8Length(value) {
    if (encoder) {
      return encoder.encode(value).length;
    }
    let length = 0;
    for (const char of String(value)) {
      const code = char.codePointAt(0);
      length += code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    }
    return length;
  }
  function decodeEntities(value) {
    const text = String(value);
    let out = "";
    let index = 0;
    while (index < text.length) {
      const amp = text.indexOf("&", index);
      if (amp === -1) {
        out += text.slice(index);
        break;
      }
      out += text.slice(index, amp);
      const semi = text.indexOf(";", amp + 1);
      if (semi === -1 || semi - amp > 32) {
        out += "&";
        index = amp + 1;
        continue;
      }
      const body = text.slice(amp + 1, semi);
      let decoded = null;
      if (body.startsWith("#")) {
        const hex = body[1] === "x" || body[1] === "X";
        const digits = body.slice(hex ? 2 : 1);
        const valid = hex ? /^[0-9a-fA-F]+$/.test(digits) : /^[0-9]+$/.test(digits);
        if (valid) {
          const code = parseInt(digits, hex ? 16 : 10);
          if (code > 0 && code <= 1114111 && !(code >= 55296 && code <= 57343)) {
            decoded = String.fromCodePoint(code);
          }
        }
      } else if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, body)) {
        decoded = NAMED_ENTITIES[body];
      }
      if (decoded === null) {
        out += "&";
        index = amp + 1;
        continue;
      }
      out += decoded;
      index = semi + 1;
    }
    return out;
  }
  function stripTags(value) {
    return String(value).replace(/<[^>]*>/g, "");
  }

  // packages/core/src/policy.js
  var DEFAULT_TAGS = [
    "a",
    "abbr",
    "b",
    "bdi",
    "blockquote",
    "br",
    "caption",
    "cite",
    "code",
    "col",
    "colgroup",
    "data",
    "dd",
    "del",
    "details",
    "dfn",
    "div",
    "dl",
    "dt",
    "em",
    "figcaption",
    "figure",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "i",
    "img",
    "ins",
    "kbd",
    "li",
    "mark",
    "ol",
    "p",
    "pre",
    "q",
    "s",
    "samp",
    "small",
    "span",
    "strong",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "time",
    "tr",
    "u",
    "ul",
    "var"
  ];
  var DEFAULT_DROP_TAGS = [
    "audio",
    "base",
    "button",
    "canvas",
    "embed",
    "form",
    "iframe",
    "input",
    "link",
    "math",
    "meta",
    "noscript",
    "object",
    "option",
    "script",
    "select",
    "source",
    "style",
    "svg",
    "template",
    "textarea",
    "track",
    "video"
  ];
  var DEFAULT_VOID_TAGS = ["br", "col", "hr", "img"];
  var DEFAULT_BLOCK_TAGS = [
    "blockquote",
    "caption",
    "col",
    "colgroup",
    "dd",
    "details",
    "div",
    "dl",
    "dt",
    "figcaption",
    "figure",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "li",
    "ol",
    "p",
    "pre",
    "summary",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "ul"
  ];
  var DEFAULT_GLOBAL_ATTRS = ["class", "dir", "id", "lang", "style", "title"];
  var DEFAULT_ARIA_ATTRS = [
    "aria-controls",
    "aria-describedby",
    "aria-expanded",
    "aria-hidden",
    "aria-label",
    "aria-labelledby",
    "aria-level",
    "role"
  ];
  var DEFAULT_TAG_ATTRS = {
    a: ["href"],
    blockquote: ["cite"],
    col: ["span"],
    colgroup: ["span"],
    data: ["value"],
    details: ["open"],
    img: ["alt", "height", "src", "width"],
    ol: ["start", "type"],
    q: ["cite"],
    td: ["align", "colspan", "rowspan", "scope"],
    th: ["align", "colspan", "rowspan", "scope"],
    time: ["datetime"]
  };
  var DEFAULT_STYLE_PROPS = [
    "background",
    "background-color",
    "border",
    "border-collapse",
    "border-color",
    "border-style",
    "border-width",
    "clear",
    "color",
    "float",
    "font-size",
    "font-style",
    "font-weight",
    "line-height",
    "margin",
    "max-width",
    "min-width",
    "padding",
    "text-align",
    "vertical-align",
    "white-space",
    "width"
  ];
  var DEFAULT_SCHEMES = ["http", "https", "mailto"];
  var DEFAULT_IMAGE_SCHEMES = ["http", "https"];
  function list(value) {
    if (value === void 0 || value === null) {
      return [];
    }
    return Array.isArray(value) ? value : [value];
  }
  function addAll(set, values) {
    for (const value of list(values)) {
      set.add(String(value).toLowerCase());
    }
  }
  function applyAttributes(target, source) {
    if (source === void 0 || source === null) {
      return;
    }
    if (Array.isArray(source) || typeof source === "string") {
      addAll(target.global, source);
      return;
    }
    for (const [tag2, attrs] of Object.entries(source)) {
      if (tag2 === "*") {
        addAll(target.global, attrs);
        continue;
      }
      const key = tag2.toLowerCase();
      if (!target.byTag.has(key)) {
        target.byTag.set(key, /* @__PURE__ */ new Set());
      }
      addAll(target.byTag.get(key), attrs);
    }
  }
  function attributeSets() {
    const byTag = /* @__PURE__ */ new Map();
    for (const [tag2, attrs] of Object.entries(DEFAULT_TAG_ATTRS)) {
      byTag.set(tag2, new Set(attrs));
    }
    return {
      global: new Set(DEFAULT_GLOBAL_ATTRS),
      aria: new Set(DEFAULT_ARIA_ATTRS),
      byTag
    };
  }
  function normalizePolicy(options = {}) {
    const source = options.html;
    if (source === false || source && source.enabled === false) {
      return { ...defaultPolicy, enabled: false };
    }
    const html = source === void 0 || source === true ? {} : source || {};
    const tags = new Set(DEFAULT_TAGS);
    if (html.onlyTags !== void 0) {
      tags.clear();
    }
    addAll(tags, html.allowTags ?? html.tags);
    addAll(tags, html.onlyTags);
    for (const tag2 of list(html.denyTags)) {
      tags.delete(String(tag2).toLowerCase());
    }
    const dropTags = new Set(DEFAULT_DROP_TAGS.map((tag2) => tag2.toLowerCase()));
    addAll(dropTags, html.dropTags);
    for (const tag2 of tags) {
      dropTags.delete(tag2);
    }
    const blockTags = new Set(DEFAULT_BLOCK_TAGS.map((tag2) => tag2.toLowerCase()));
    addAll(blockTags, html.allowBlockTags ?? html.blockTags);
    for (const tag2 of list(html.denyBlockTags)) {
      blockTags.delete(String(tag2).toLowerCase());
    }
    const voidTags = new Set(DEFAULT_VOID_TAGS.map((tag2) => tag2.toLowerCase()));
    addAll(voidTags, html.allowVoidTags);
    for (const tag2 of list(html.denyVoidTags)) {
      voidTags.delete(String(tag2).toLowerCase());
    }
    const attrs = attributeSets();
    if (html.onlyAttributes !== void 0) {
      attrs.global.clear();
      attrs.aria.clear();
      attrs.byTag.clear();
    }
    applyAttributes(attrs, html.allowAttributes);
    applyAttributes(attrs, html.onlyAttributes);
    for (const name of list(html.denyAttributes)) {
      const key = String(name).toLowerCase();
      attrs.global.delete(key);
      attrs.aria.delete(key);
      for (const set of attrs.byTag.values()) {
        set.delete(key);
      }
    }
    const styles = new Set(DEFAULT_STYLE_PROPS.map((name) => name.toLowerCase()));
    if (html.onlyStyles !== void 0) {
      styles.clear();
    }
    addAll(styles, html.allowStyles ?? html.styles);
    addAll(styles, html.onlyStyles);
    for (const name of list(html.denyStyles)) {
      styles.delete(String(name).toLowerCase());
    }
    const schemes = new Set(
      list(html.allowSchemes ?? html.schemes ?? DEFAULT_SCHEMES).map((value) => String(value).toLowerCase())
    );
    const imageSchemes = new Set(
      list(html.allowImageSchemes ?? DEFAULT_IMAGE_SCHEMES).map((value) => String(value).toLowerCase())
    );
    for (const scheme of list(html.denySchemes)) {
      const key = String(scheme).toLowerCase();
      schemes.delete(key);
      imageSchemes.delete(key);
    }
    return {
      enabled: true,
      tags,
      dropTags,
      voidTags,
      blockTags,
      attrs,
      styles,
      schemes,
      imageSchemes,
      allowRelative: html.allowRelative !== false,
      allowClasses: html.allowClasses !== false,
      allowInlineStyles: html.allowInlineStyles !== false,
      booleanAttributes: /* @__PURE__ */ new Set(["open", ...list(html.booleanAttributes).map((name) => String(name).toLowerCase())]),
      maxBytes: Number.isFinite(html.maxBytes) ? html.maxBytes : 524288
    };
  }
  var defaultPolicy = normalizePolicy();

  // packages/core/src/html.js
  var TAG_PATTERN = /^<([A-Za-z][A-Za-z0-9-]*)((?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>$/s;
  var CLOSE_PATTERN = /^<\/\s*([A-Za-z][A-Za-z0-9-]*)\s*>$/;
  var ATTR_PATTERN = /([A-Za-z_:][A-Za-z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gs;
  function policyFor(options) {
    if (options && options.enabled === false) {
      return { ...defaultPolicy, enabled: false };
    }
    if (options && options.tags instanceof Set) {
      return options;
    }
    return options ? normalizePolicy(options) : defaultPolicy;
  }
  function cleanText(value) {
    const text = value.replace(/[\x00-\x1f\x7f]+/g, " ").trim();
    if (text === "" || utf8Length(text) > 512) {
      return null;
    }
    return text;
  }
  function cleanSpan(value) {
    const text = value.trim();
    if (!/^\d{1,3}$/.test(text)) {
      return null;
    }
    const number = Number(text);
    return number > 0 && number <= 1e3 ? text : null;
  }
  function cleanUrlValue(value, image, policy) {
    const url = decodeEntities(value).replace(/[\x00-\x1f\x7f]/g, "").trim();
    if (url === "" || /^[\\/]{2}/.test(url)) {
      return null;
    }
    const match = /^([a-z][a-z0-9+.-]*):/i.exec(url);
    if (match) {
      const scheme = match[1].toLowerCase();
      if (scheme === "data") {
        return image && /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(url) ? url : null;
      }
      const allowed = image ? policy.imageSchemes : policy.schemes;
      return allowed.has(scheme) ? url : null;
    }
    if (!policy.allowRelative) {
      return null;
    }
    return url;
  }
  var URL_ATTRIBUTES = /* @__PURE__ */ new Set([
    "action",
    "background",
    "cite",
    "formaction",
    "href",
    "poster",
    "src",
    "srcset",
    "xlink:href"
  ]);
  var IMAGE_ATTRIBUTES = /* @__PURE__ */ new Set(["background", "poster", "src", "srcset", "xlink:href"]);
  function cleanSrcset(value, policy) {
    const out = [];
    for (const candidate of value.split(",")) {
      const parts = candidate.trim().split(/\s+/);
      if (parts.length === 0 || parts[0] === "") {
        continue;
      }
      const url = cleanUrlValue(parts[0], true, policy);
      if (url === null) {
        continue;
      }
      out.push([url, ...parts.slice(1)].join(" "));
    }
    return out.length === 0 ? null : out.join(", ");
  }
  function cleanStyle(value, policy) {
    const out = [];
    for (const declaration of value.split(";")) {
      const parts = declaration.split(":");
      if (parts.length < 2) {
        continue;
      }
      const property = parts.shift().trim().toLowerCase();
      const propertyValue = parts.join(":").trim();
      if (!policy.styles.has(property) || propertyValue === "") {
        continue;
      }
      if (/[<>{}]|javascript:|expression|url\s*\(|@import|behavior/i.test(propertyValue)) {
        continue;
      }
      if (!/^[#a-zA-Z0-9%.,\s()\-\/+]+$/.test(propertyValue)) {
        continue;
      }
      out.push(property + ":" + propertyValue);
    }
    return out.length === 0 ? null : out.join(";");
  }
  function cleanAttribute(tag2, name, value, policy) {
    if (name.startsWith("on")) {
      return null;
    }
    const global = policy.attrs.global.has(name);
    const aria = policy.attrs.aria.has(name);
    const specific = policy.attrs.byTag.get(tag2);
    if (!global && !aria && !(specific && specific.has(name))) {
      return null;
    }
    if ((value === null || value === "") && policy.booleanAttributes.has(name)) {
      return false;
    }
    if (name === "open" && tag2 === "details") {
      return false;
    }
    if (name === "srcset") {
      return cleanSrcset(value ?? "", policy);
    }
    if (URL_ATTRIBUTES.has(name)) {
      return cleanUrlValue(value ?? "", IMAGE_ATTRIBUTES.has(name), policy);
    }
    switch (name) {
      case "class": {
        if (!policy.allowClasses) {
          return null;
        }
        const text = (value ?? "").trim();
        return /^[A-Za-z0-9_\-\s]+$/.test(text) && text !== "" ? text : null;
      }
      case "id":
        return /^[A-Za-z0-9_-]{1,64}$/.test(value ?? "") ? value : null;
      case "style":
        return policy.allowInlineStyles ? cleanStyle(value ?? "", policy) : null;
      case "width":
      case "height": {
        const text = (value ?? "").trim();
        return /^\d{1,5}%?$/.test(text) ? text : null;
      }
      case "colspan":
      case "rowspan":
      case "span":
        return cleanSpan(value ?? "");
      case "scope":
        return ["row", "col", "rowgroup", "colgroup"].includes(value ?? "") ? value : null;
      case "align":
        return ["left", "center", "right", "justify"].includes(value ?? "") ? value : null;
      case "dir":
        return ["ltr", "rtl", "auto"].includes(value ?? "") ? value : null;
      case "start": {
        const text = (value ?? "").trim();
        return /^-?\d{1,6}$/.test(text) ? text : null;
      }
      case "type":
        return ["1", "a", "A", "i", "I"].includes(value ?? "") ? value : null;
      case "lang":
        return /^[A-Za-z]{1,8}(?:-[A-Za-z0-9]{1,8})*$/.test(value ?? "") ? value : null;
      case "datetime": {
        const text = (value ?? "").trim();
        return /^[0-9T:+\-.Z ]{1,64}$/.test(text) ? text : null;
      }
      case "role":
        return /^[A-Za-z][A-Za-z0-9 -]{0,63}$/.test(value ?? "") ? value : null;
      default:
        return cleanText(value ?? "");
    }
  }
  function parseTag(raw, policy) {
    const text = raw.trim();
    const close = CLOSE_PATTERN.exec(text);
    if (close) {
      const name2 = close[1].toLowerCase();
      const allowed2 = policy.tags.has(name2) && !policy.voidTags.has(name2);
      return {
        name: name2,
        kind: "close",
        html: allowed2 ? "</" + name2 + ">" : null,
        allowed: allowed2
      };
    }
    const match = TAG_PATTERN.exec(text);
    if (!match) {
      return null;
    }
    const name = match[1].toLowerCase();
    const allowed = policy.tags.has(name);
    if (!allowed) {
      return { name, kind: match[3] === "/" ? "void" : "open", html: null, allowed: false };
    }
    const attributes = /* @__PURE__ */ new Map();
    const attrText = match[2] ?? "";
    ATTR_PATTERN.lastIndex = 0;
    for (const found of attrText.matchAll(ATTR_PATTERN)) {
      const attrName = found[1].toLowerCase();
      const value = found[2] ?? found[3] ?? found[4] ?? null;
      const clean = cleanAttribute(name, attrName, value, policy);
      if (clean !== null) {
        attributes.set(attrName, clean);
      }
    }
    let html = "<" + name;
    for (const [attrName, value] of attributes) {
      html += value === false ? " " + attrName : " " + attrName + '="' + escapeHtml(value) + '"';
    }
    if (name === "a" && attributes.has("href")) {
      html += ' rel="noopener nofollow"';
    }
    if (name === "img") {
      html += ' loading="lazy"';
    }
    html += ">";
    if (policy.voidTags.has(name)) {
      return { name, kind: "void", html, allowed: true };
    }
    if (match[3] === "/") {
      return { name, kind: "void", html: html + "</" + name + ">", allowed: true };
    }
    return { name, kind: "open", html, allowed: true };
  }
  function tag(raw, options) {
    const policy = policyFor(options);
    if (!policy.enabled) {
      return null;
    }
    const parsed = parseTag(String(raw), policy);
    return parsed && parsed.allowed ? { name: parsed.name, kind: parsed.kind, html: parsed.html } : null;
  }
  function block(line, options) {
    const policy = policyFor(options);
    if (!policy.enabled) {
      return null;
    }
    if (/^\s{0,3}<!--/.test(line)) {
      return { tag: "!--", end: "comment" };
    }
    const match = /^\s{0,3}<\/?([A-Za-z][A-Za-z0-9-]*)(?=\s|\/?>)/.exec(line);
    if (!match) {
      return null;
    }
    const name = match[1].toLowerCase();
    if (!policy.blockTags.has(name)) {
      return null;
    }
    return {
      tag: name,
      end: name === "pre" ? "pre" : policy.voidTags.has(name) ? "line" : "blank"
    };
  }
  function tagEnd(source, start) {
    let quote = null;
    for (let index = start + 1; index < source.length; index++) {
      const char = source[index];
      if (quote) {
        if (char === quote) {
          quote = null;
        }
        continue;
      }
      if (char === '"' || char === "'") {
        quote = char;
        continue;
      }
      if (char === ">") {
        return index;
      }
    }
    return -1;
  }
  function markupAt(source, index, policy) {
    if (source.startsWith("<!--", index)) {
      const end2 = source.indexOf("-->", index + 4);
      return end2 === -1 ? null : { kind: "declaration", consumed: end2 + 3 };
    }
    if (source.startsWith("<![CDATA[", index)) {
      const end2 = source.indexOf("]]>", index + 9);
      return end2 === -1 ? null : { kind: "declaration", consumed: end2 + 3 };
    }
    if (source[index + 1] === "!") {
      if (!/[A-Za-z]/.test(source[index + 2] ?? "")) {
        return null;
      }
      const end2 = source.indexOf(">", index + 2);
      return end2 === -1 ? null : { kind: "declaration", consumed: end2 + 1 };
    }
    if (source.startsWith("<?", index)) {
      const end2 = source.indexOf("?>", index + 2);
      return end2 === -1 ? null : { kind: "declaration", consumed: end2 + 2 };
    }
    if (source[index + 1] === "/") {
      const end2 = tagEnd(source, index);
      if (end2 === -1) {
        return null;
      }
      const raw2 = source.slice(index, end2 + 1);
      const parsed2 = parseTag(raw2, policy);
      if (!parsed2) {
        return null;
      }
      return {
        kind: parsed2.allowed ? "close" : "close",
        name: parsed2.name,
        html: parsed2.allowed ? parsed2.html : null,
        allowed: parsed2.allowed,
        selfClosing: false,
        consumed: end2 + 1 - index
      };
    }
    if (!/[A-Za-z]/.test(source[index + 1] ?? "")) {
      return null;
    }
    const end = tagEnd(source, index);
    if (end === -1) {
      return null;
    }
    const raw = source.slice(index, end + 1);
    const parsed = parseTag(raw, policy);
    if (!parsed) {
      return null;
    }
    return {
      kind: parsed.kind,
      name: parsed.name,
      html: parsed.allowed ? parsed.html : null,
      allowed: parsed.allowed,
      selfClosing: parsed.kind === "void",
      consumed: end + 1 - index
    };
  }
  function skipElement(source, position, name) {
    let depth = 1;
    let index = position;
    while (index < source.length) {
      const open = source.indexOf("<", index);
      if (open === -1) {
        return source.length;
      }
      if (source[open + 1] === "/") {
        const end = tagEnd(source, open);
        if (end === -1) {
          return source.length;
        }
        const raw = source.slice(open, end + 1);
        const parsed = parseTag(raw, defaultPolicy);
        if (parsed && parsed.name === name && parsed.kind === "close") {
          depth--;
          if (depth === 0) {
            return end + 1;
          }
        }
        index = end + 1;
        continue;
      }
      if (/[A-Za-z]/.test(source[open + 1] ?? "")) {
        const end = tagEnd(source, open);
        if (end === -1) {
          return source.length;
        }
        const raw = source.slice(open, end + 1);
        const parsed = parseTag(raw, defaultPolicy);
        if (parsed && parsed.name === name && parsed.kind === "open") {
          depth++;
        }
        index = end + 1;
        continue;
      }
      index = open + 1;
    }
    return source.length;
  }
  function sanitize(input, options) {
    const policy = policyFor(options);
    if (!policy.enabled) {
      return "";
    }
    let html = String(input).trim();
    if (html === "" || utf8Length(html) > policy.maxBytes) {
      return "";
    }
    const stack = [];
    let out = "";
    let index = 0;
    while (index < html.length) {
      if (html[index] !== "<") {
        const next = html.indexOf("<", index);
        const end = next === -1 ? html.length : next;
        out += escapeHtml(decodeEntities(html.slice(index, end)));
        index = end;
        continue;
      }
      const markup = markupAt(html, index, policy);
      if (!markup) {
        if (html.startsWith("<!--", index) || html.startsWith("<?", index) || html.startsWith("<![CDATA[", index)) {
          break;
        }
        out += "&lt;";
        index++;
        continue;
      }
      if (markup.kind === "declaration") {
        index += markup.consumed;
        continue;
      }
      if (markup.allowed) {
        if (markup.kind === "close") {
          if (stack.length > 0 && stack[stack.length - 1] === markup.name) {
            stack.pop();
            out += markup.html;
          }
        } else {
          if (markup.kind === "open" && stack.length < 64) {
            stack.push(markup.name);
          }
          out += markup.html;
        }
        index += markup.consumed;
        continue;
      }
      index += markup.consumed;
      if (markup.kind === "open" && !markup.selfClosing && policy.dropTags.has(markup.name)) {
        index = skipElement(html, index, markup.name);
      }
    }
    while (stack.length > 0) {
      out += "</" + stack.pop() + ">";
    }
    return out.trim();
  }

  // packages/core/src/inline.js
  var TAG_ALIASES = {
    b: "strong",
    strong: "strong",
    i: "em",
    em: "em",
    u: "u",
    s: "del",
    del: "del",
    sub: "sub",
    sup: "sup",
    mark: "mark",
    small: "small"
  };
  var NATIVE_TAGS = /* @__PURE__ */ new Set([...Object.keys(TAG_ALIASES), "code"]);
  var NATIVE_FUNCTIONS = /* @__PURE__ */ new Set(["link", "url", "img"]);
  var HTML_PATTERN = /<!-->|<!--->|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<![A-Za-z][^>]*>|<\/[A-Za-z][A-Za-z0-9-]*\s*>|<[A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;
  function asciiLetter(char) {
    return char !== void 0 && /[A-Za-z]/.test(char);
  }
  function redLinkHref(target) {
    if (target === "" || target.startsWith("/") || target.startsWith("\\")) {
      return "?nc-redlink=1";
    }
    const hash = target.indexOf("#");
    if (hash !== -1) {
      return target.slice(0, hash) + "?nc-redlink=1" + target.slice(hash);
    }
    return target + (target.includes("?") ? "&" : "?") + "nc-redlink=1";
  }
  var Inline = class _Inline {
    constructor(state, depth = 0) {
      this.state = state;
      this.depth = depth;
      this.tokens = /* @__PURE__ */ new Map();
      this.sequence = 0;
    }
    render(value) {
      let text = String(value);
      if (this.depth > 4) {
        return escapeHtml(text);
      }
      text = text.replace(/\r\n|\r|\x00/g, (match) => match === "\r\n" || match === "\r" ? "\n" : "");
      text = this.protectOffnomen(text);
      text = this.protectBackslash(text);
      text = this.protectNative(text);
      const stack = [];
      if (this.state.policy.enabled) {
        text = this.protectHtml(text, stack);
      }
      text = this.applySymbols(text);
      text = escapeHtml(text);
      text = text.replace(/\n/g, " ");
      for (let index = stack.length - 1; index >= 0; index--) {
        text += "</" + stack[index] + ">";
      }
      if (this.tokens.size > 0) {
        text = text.replace(/\x01NCI\d+\x01/g, (token) => this.tokens.get(token) ?? token);
      }
      return text;
    }
    protectOffnomen(text) {
      return text.replace(/<offnomen\b[^>]*>([\s\S]*?)<\/offnomen>/gi, (_match, inner) => this.token(escapeHtml(inner)));
    }
    protectBackslash(text) {
      return text.replace(/\\([\\`*_{}\[\]()#+\-.!~|<>])(?!\n)/g, (_match, char) => this.token(escapeHtml(char)));
    }
    protectHtml(text, stack) {
      return text.replace(HTML_PATTERN, (raw) => {
        if (raw[1] === "!" || raw[1] === "?") {
          return "";
        }
        const info = tag(raw, this.state.policy);
        if (info === null) {
          return this.token(escapeHtml(raw));
        }
        if (info.kind === "close") {
          if (stack[stack.length - 1] !== info.name) {
            return this.token(escapeHtml(raw));
          }
          stack.pop();
        } else if (info.kind === "open") {
          stack.push(info.name);
        }
        return this.token(info.html);
      });
    }
    protectNative(value) {
      let out = "";
      let index = 0;
      const text = String(value);
      while (index < text.length) {
        if (text[index] !== "{") {
          out += text[index++];
          continue;
        }
        if (!asciiLetter(text[index + 1])) {
          out += "{";
          index++;
          continue;
        }
        const parsed = this.parseBrace(text, index);
        if (parsed === null) {
          out += "{";
          index++;
          continue;
        }
        out += this.token(parsed.html);
        index = parsed.next;
      }
      return out;
    }
    parseBrace(text, start) {
      const closing = this.closingBrace(text, start);
      if (closing === null) {
        return null;
      }
      const body = text.slice(start + 1, closing);
      if (body === "") {
        return null;
      }
      if (body === "br") {
        return { html: "<br>", next: closing + 1 };
      }
      const fn = /^([a-z][a-z0-9-]*)\s*:\s*([\s\S]*)$/i.exec(body);
      if (fn) {
        const name2 = fn[1].toLowerCase();
        if (!this.hasFunction(name2)) {
          this.state.diagnostic("unknown-function", "Unknown function '" + name2 + "'");
          return null;
        }
        const html2 = this.nativeFunction(name2, this.args(fn[2]));
        if (html2 === null) {
          return null;
        }
        return { html: html2, next: closing + 1 };
      }
      const tagMatch = /^([a-z][a-z0-9-]*)$/i.exec(body);
      if (!tagMatch) {
        return null;
      }
      const name = tagMatch[1].toLowerCase();
      if (!this.isNativeTag(name)) {
        if (!this.hasFunction(name)) {
          this.state.diagnostic("unknown-tag", "Unknown tag '" + name + "'");
          return null;
        }
        const html2 = this.nativeFunction(name, []);
        return html2 === null ? null : { html: html2, next: closing + 1 };
      }
      const end = this.closingTag(text, start, name);
      if (end === null) {
        if (!this.hasFunction(name)) {
          this.state.diagnostic("unclosed-tag", "Unclosed tag '" + name + "'");
          return null;
        }
        const html2 = this.nativeFunction(name, []);
        return html2 === null ? null : { html: html2, next: closing + 1 };
      }
      const open = "{" + name + "}";
      const close = "{/" + name + "}";
      const inner = text.slice(start + open.length, end);
      const html = this.nativeTag(name, inner);
      if (html === null) {
        return null;
      }
      return { html, next: end + close.length };
    }
    closingBrace(text, start) {
      let depth = 1;
      for (let index = start + 1; index < text.length; index++) {
        if (text[index] === "{") {
          depth++;
        } else if (text[index] === "}") {
          depth--;
          if (depth === 0) {
            return index;
          }
        }
      }
      return null;
    }
    closingTag(text, start, name) {
      const open = "{" + name + "}";
      const close = "{/" + name + "}";
      let depth = 1;
      let position = start + open.length;
      while (position < text.length) {
        const next = text.indexOf("{", position);
        if (next === -1) {
          return null;
        }
        if (text.startsWith(open, next)) {
          depth++;
          position = next + open.length;
          continue;
        }
        if (text.startsWith(close, next)) {
          depth--;
          if (depth === 0) {
            return next;
          }
          position = next + close.length;
          continue;
        }
        position = next + 1;
      }
      return null;
    }
    nativeTag(name, inner) {
      if (TAG_ALIASES[name]) {
        const tag2 = TAG_ALIASES[name];
        return "<" + tag2 + ">" + this.inner(inner) + "</" + tag2 + ">";
      }
      if (name === "code") {
        return "<code>" + escapeHtml(inner) + "</code>";
      }
      const handler = this.state.options.tags && this.state.options.tags[name];
      if (typeof handler !== "function") {
        return null;
      }
      try {
        return this.extensionResult(handler(inner, this.state.context));
      } catch (error) {
        this.state.diagnostic("tag-error", "Tag " + name + " failed: " + error.message);
        return null;
      }
    }
    nativeFunction(name, args) {
      if (name === "link") {
        const target = (args[0] ?? "").trim();
        if (target === "") {
          return null;
        }
        const label = (args[1] ?? "").trim() !== "" ? this.inner(args[1]) : escapeHtml(target);
        const url = this.state.resolveLink(target, this.state.context);
        if (url === null) {
          return '<a href="' + escapeHtml(redLinkHref(target)) + '" class="nc-redlink">' + label + "</a>";
        }
        return '<a href="' + escapeHtml(url) + '" class="nc-internal">' + label + "</a>";
      }
      if (name === "url") {
        const raw = (args[0] ?? "").trim();
        const url = this.cleanUrl(raw, false);
        if (url === null) {
          return null;
        }
        const label = (args[1] ?? "").trim() !== "" ? this.inner(args[1]) : escapeHtml(raw);
        return '<a href="' + url + '" rel="noopener">' + label + "</a>";
      }
      if (name === "img") {
        const url = this.cleanUrl((args[0] ?? "").trim(), true);
        if (url === null) {
          return null;
        }
        const alt = escapeHtml(args[1] ?? "");
        return '<img src="' + url + '" alt="' + alt + '">';
      }
      const handler = this.state.options.functions && this.state.options.functions[name];
      if (typeof handler !== "function") {
        return null;
      }
      try {
        return this.extensionResult(handler(args, this.state.context));
      } catch (error) {
        this.state.diagnostic("function-error", "Function " + name + " failed: " + error.message);
        return null;
      }
    }
    hasFunction(name) {
      return NATIVE_FUNCTIONS.has(name) || this.state.options.functions !== void 0 && Object.prototype.hasOwnProperty.call(this.state.options.functions, name);
    }
    isNativeTag(name) {
      return NATIVE_TAGS.has(name) || this.state.options.tags !== void 0 && typeof this.state.options.tags[name] === "function";
    }
    inner(text) {
      return new _Inline(this.state, this.depth + 1).render(text);
    }
    extensionResult(result) {
      if (result && typeof result === "object" && typeof result.html === "string") {
        return result.html;
      }
      if (typeof result === "string") {
        return escapeHtml(result);
      }
      return null;
    }
    args(raw) {
      return String(raw).split("|").map((value) => value.trim());
    }
    cleanUrl(value, image) {
      const url = cleanUrlValue(value, image, this.state.policy);
      if (url === null) {
        return null;
      }
      if (!url.startsWith("/") && !url.startsWith("#") && !url.startsWith("?") && !/^[a-z][a-z0-9+.-]*:/i.test(url)) {
        return null;
      }
      return escapeHtml(url);
    }
    applySymbols(value) {
      const symbols = this.state.options.symbols;
      if (!symbols || typeof symbols !== "object") {
        return value;
      }
      const keys = Object.keys(symbols).sort((a, b) => b.length - a.length);
      if (keys.length === 0) {
        return value;
      }
      const pattern = new RegExp(keys.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
      return String(value).replace(pattern, (match) => String(symbols[match]));
    }
    token(html) {
      const key = "NCI" + this.sequence++ + "";
      this.tokens.set(key, html);
      return key;
    }
  };

  // packages/core/src/blocks.js
  var HR = /^\s*::---+\s*$/;
  var QUOTE = /^\s*::>\s?(.*)$/;
  var LIST = /^\s*::([*#]+)\s+(.*)$/;
  var TABLE = /^\s*::table\s*$/;
  var HTML_BLOCK = /^\s*::html\s*$/;
  var HEADING = /^\s*(:{2,6})\s+(.+?)\s*$/;
  var CODE = /^\s*::code(?:\s+([\w#+.-]+))?\s*$/;
  var END = /^\s*::end\s*$/;
  var Blocks = class {
    constructor(state) {
      this.state = state;
      this.anchors = /* @__PURE__ */ new Map();
    }
    render(value) {
      this.anchors = /* @__PURE__ */ new Map();
      const text = String(value).replace(/\r\n|\r|\x00/g, (match) => match === "\0" ? "" : "\n");
      let html = this.blocks(text.split("\n"));
      const tokens = this.state.tokens;
      if (tokens && Object.keys(tokens).length > 0) {
        html = html.replace(/\x02NOMENCODE\d+\x03/g, (token) => Object.prototype.hasOwnProperty.call(tokens, token) ? escapeHtml(tokens[token]) : token);
      }
      return html;
    }
    blocks(lines, depth = 0) {
      const out = [];
      let index = 0;
      while (index < lines.length) {
        const line = lines[index];
        if (line.trim() === "") {
          index++;
          continue;
        }
        if (HR.test(line)) {
          out.push("<hr>");
          index++;
          continue;
        }
        if (QUOTE.test(line)) {
          const quote = [];
          let match;
          while (index < lines.length && (match = QUOTE.exec(lines[index])) !== null) {
            quote.push(match[1]);
            index++;
          }
          out.push("<blockquote>" + (depth >= 64 ? this.inline(quote.join("\n")) : this.blocks(quote, depth + 1)) + "</blockquote>");
          continue;
        }
        if (LIST.test(line)) {
          out.push(this.listBlock(lines, index));
          index = this.listBlockIndex;
          continue;
        }
        if (TABLE.test(line)) {
          const result = this.tableBlock(lines, index);
          out.push(result.html);
          index = result.next;
          continue;
        }
        if (HTML_BLOCK.test(line)) {
          const result = this.htmlBlock(lines, index);
          out.push(result.html);
          index = result.next;
          continue;
        }
        if (this.state.policy.enabled) {
          const block2 = block(line, this.state.policy);
          if (block2 !== null) {
            const result = this.rawHtmlBlock(lines, index, block2);
            out.push(result.html);
            index = result.next;
            continue;
          }
        }
        const heading = HEADING.exec(line);
        if (heading) {
          const level = Math.min(6, heading[1].length);
          const inline = this.inline(heading[2]);
          const id = this.anchor(headingText(heading[2]));
          out.push("<h" + level + ' id="' + id + '">' + inline + "</h" + level + ">");
          index++;
          continue;
        }
        const code = CODE.exec(line);
        if (code) {
          const lang = code[1] ?? "";
          index++;
          const content = [];
          while (index < lines.length && !END.test(lines[index])) {
            content.push(lines[index]);
            index++;
          }
          if (index < lines.length) {
            index++;
          }
          out.push(
            "<pre><code" + (lang !== "" ? ' class="language-' + escapeHtml(lang) + '"' : "") + ">" + escapeHtml(content.join("\n")) + "</code></pre>"
          );
          continue;
        }
        const paragraph = [];
        while (index < lines.length && lines[index].trim() !== "" && !this.startsBlock(lines, index)) {
          paragraph.push(lines[index].replace(/^\s+/, ""));
          index++;
        }
        if (paragraph.length === 0) {
          paragraph.push(line.trim());
          index++;
        }
        out.push("<p>" + this.inline(paragraph.join("\n")) + "</p>");
      }
      return out.join("\n");
    }
    inline(text) {
      return new Inline(this.state).render(text);
    }
    tableBlock(lines, start) {
      let index = start + 1;
      const rows = [];
      let align = [];
      while (index < lines.length) {
        const line = lines[index];
        index++;
        if (END.test(line)) {
          break;
        }
        const trimmed = line.trim();
        if (trimmed === "" || !trimmed.startsWith("|")) {
          continue;
        }
        const cells = tableCells(trimmed);
        if (cells.length === 0) {
          continue;
        }
        if (tableSeparator(cells)) {
          if (align.length === 0) {
            align = tableAlign(cells);
          }
          continue;
        }
        rows.push(cells);
      }
      if (rows.length === 0) {
        return { html: "", next: index };
      }
      const head = rows.shift();
      const width = head.length;
      let html = '<div class="nc-table"><table><thead><tr>';
      for (let column = 0; column < head.length; column++) {
        html += "<th" + alignStyle(align[column] ?? "") + ">" + this.inline(head[column]) + "</th>";
      }
      html += "</tr></thead><tbody>";
      for (const row of rows) {
        html += "<tr>";
        for (let column = 0; column < width; column++) {
          html += "<td" + alignStyle(align[column] ?? "") + ">" + this.inline(row[column] ?? "") + "</td>";
        }
        html += "</tr>";
      }
      return { html: html + "</tbody></table></div>", next: index };
    }
    htmlBlock(lines, start) {
      let index = start + 1;
      const raw = [];
      while (index < lines.length) {
        const line = lines[index];
        index++;
        if (END.test(line)) {
          break;
        }
        raw.push(line);
      }
      const source = raw.join("\n");
      if (!this.state.policy.enabled) {
        return { html: "<pre><code>" + escapeHtml(source) + "</code></pre>", next: index };
      }
      const html = sanitize(source, this.state.policy);
      return { html: html === "" ? "" : '<div class="nc-html">' + html + "</div>", next: index };
    }
    rawHtmlBlock(lines, start, block2) {
      let index = start;
      const raw = [];
      if (block2.end === "line") {
        raw.push(lines[index]);
        index++;
      } else if (block2.end === "pre") {
        while (index < lines.length) {
          raw.push(lines[index]);
          const done = /<\/pre\s*>/i.test(lines[index]);
          index++;
          if (done) {
            break;
          }
        }
      } else if (block2.end === "comment") {
        while (index < lines.length) {
          raw.push(lines[index]);
          const done = lines[index].includes("-->");
          index++;
          if (done) {
            break;
          }
        }
      } else {
        while (index < lines.length && lines[index].trim() !== "") {
          raw.push(lines[index]);
          index++;
        }
      }
      const html = sanitize(raw.join("\n"), this.state.policy);
      return { html: html === "" ? "" : '<div class="nc-html">' + html + "</div>", next: index };
    }
    startsBlock(lines, index) {
      const line = lines[index];
      return HR.test(line) || /^\s*::>\s?/.test(line) || /^\s*::[*#]+\s+/.test(line) || /^\s*:{2,6}\s+/.test(line) || /^\s*::code(?:\s|$)/.test(line) || TABLE.test(line) || HTML_BLOCK.test(line) || this.state.policy.enabled && block(line, this.state.policy) !== null;
    }
    listBlock(lines, start) {
      let index = start;
      const items = [];
      while (index < lines.length) {
        const match = LIST.exec(lines[index]);
        if (!match) {
          break;
        }
        const marker = match[1];
        let text = match[2];
        index++;
        while (index < lines.length && lines[index].trim() !== "" && /^\s{2,}\S/.test(lines[index]) && !/^\s*::/.test(lines[index])) {
          text += "\n" + lines[index].trim();
          index++;
        }
        items.push({
          depth: Math.min(64, marker.length),
          type: marker[0] === "#" ? "ol" : "ul",
          text
        });
      }
      this.listBlockIndex = index;
      let html = "";
      let itemIndex = 0;
      while (itemIndex < items.length) {
        html += this.listTree(items, itemIndex, items[itemIndex].depth, items[itemIndex].type);
        itemIndex = this.listTreeIndex;
      }
      return html;
    }
    listTree(items, index, depth, type) {
      const tag2 = type === "ol" ? "ol" : "ul";
      let html = "<" + tag2 + ">";
      let current = index;
      while (current < items.length) {
        const item = items[current];
        if (item.depth !== depth || item.type !== type) {
          break;
        }
        current++;
        let children = "";
        if (current < items.length && items[current].depth > depth) {
          children = this.listTree(items, current, items[current].depth, items[current].type);
          current = this.listTreeIndex;
        }
        html += "<li>" + this.inline(item.text) + children + "</li>";
      }
      this.listTreeIndex = current;
      return html + "</" + tag2 + ">";
    }
    anchor(text) {
      const base = slug(text);
      let id = base;
      let index = 0;
      while (this.anchors.has(id)) {
        index++;
        id = base + "-" + index;
      }
      this.anchors.set(id, true);
      return id;
    }
  };
  function headingText(value) {
    let text = stripTags(String(value));
    text = text.replace(/\{code\}([\s\S]*?)\{\/code\}/g, "$1");
    text = text.replace(/\{(?:link|url|img):([^|{}]+)\|([^{}]*)\}/g, "$2");
    text = text.replace(/\{(?:link|url|img):([^{}]+)\}/g, "$1");
    text = text.replace(/\{\/[a-z][^{}]*\}/gi, "");
    text = text.replace(/\{[a-z][^{}]*\}/gi, "");
    text = text.replace(/[{}]/g, "");
    return decodeEntities(text).trim();
  }
  function slug(value) {
    let id = String(value).toLowerCase();
    id = id.replace(/[^\p{L}\p{N}\s_-]+/gu, "");
    id = id.replace(/[\s_-]+/gu, "-");
    id = id.replace(/^-+|-+$/g, "");
    return id === "" ? "section" : id;
  }
  function tableCells(line) {
    let text = line.trim();
    if (text.startsWith("|")) {
      text = text.slice(1);
    }
    if (text.endsWith("|")) {
      text = text.slice(0, -1);
    }
    const cells = [];
    let current = "";
    for (let index = 0; index < text.length; index++) {
      const char = text[index];
      if (char === "\\" && index + 1 < text.length && text[index + 1] === "|") {
        current += "|";
        index++;
        continue;
      }
      if (char === "{") {
        if (text.slice(index, index + 6) === "{code}") {
          const close2 = text.indexOf("{/code}", index + 6);
          if (close2 !== -1) {
            current += text.slice(index, close2 + 7);
            index = close2 + 6;
            continue;
          }
        }
        const close = text.indexOf("}", index + 1);
        if (close !== -1) {
          current += text.slice(index, close + 1);
          index = close;
          continue;
        }
      }
      if (char === "|") {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += char;
    }
    cells.push(current.trim());
    return cells;
  }
  function tableSeparator(cells) {
    return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  }
  function tableAlign(cells) {
    return cells.map((cell) => {
      const left = cell.startsWith(":");
      const right = cell.endsWith(":");
      return left && right ? "center" : right ? "right" : left ? "left" : "";
    });
  }
  function alignStyle(align) {
    return ["left", "center", "right"].includes(align) ? ' style="text-align:' + align + '"' : "";
  }

  // packages/core/src/directives.js
  var DEFAULT_DIRECTIVES = {
    title: { bare: false, strip: true, inline: true },
    description: { bare: false, strip: true, inline: true }
  };
  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function buildDirectiveDefs(options = {}) {
    if (options.directives === false) {
      return {};
    }
    const config = options.directives && typeof options.directives === "object" ? options.directives : {};
    const defs = {};
    if (config.only === void 0) {
      for (const [name, def] of Object.entries(DEFAULT_DIRECTIVES)) {
        defs[name] = { ...def };
      }
    }
    for (const name of config.only ?? config.allow ?? []) {
      const key = String(name).toLowerCase();
      if (/^[a-z][a-z0-9_-]*$/.test(key)) {
        defs[key] = defs[key] ?? { bare: false, strip: true, inline: false };
      }
    }
    for (const name of config.bare ?? []) {
      const key = String(name).toLowerCase();
      if (defs[key]) {
        defs[key].bare = true;
      }
    }
    if (config.strip && typeof config.strip === "object") {
      for (const [name, value] of Object.entries(config.strip)) {
        const key = String(name).toLowerCase();
        if (defs[key]) {
          defs[key].strip = value !== false;
        }
      }
    }
    if (config.redirect) {
      defs.redirect = { bare: false, strip: true, inline: false };
    }
    return defs;
  }
  function parseArgs(raw) {
    const named = {};
    const positional = [];
    for (const part of String(raw).replace(/^\|/, "").split("|")) {
      const value = part.trim();
      if (value === "") {
        continue;
      }
      const match = /^([a-z][a-z0-9_-]*)\s*=\s*([\s\S]*)$/i.exec(value);
      if (match) {
        let item = match[2].trim();
        if (item.length >= 2) {
          const first = item[0];
          const last = item[item.length - 1];
          if (first === '"' && last === '"' || first === "'" && last === "'") {
            item = item.slice(1, -1);
          }
        }
        named[match[1].toLowerCase()] = item;
        continue;
      }
      positional.push(value);
    }
    return { named, positional };
  }
  function parseDirectives(text, defs, policy) {
    const directives = [];
    const out = [];
    const lines = String(text).split(/\r\n|\r|\n|\u2028|\u2029/);
    const bare = Object.entries(defs).filter(([, definition]) => definition.bare).map(([name]) => name);
    let inFence = false;
    let inCode = false;
    let inHtmlBlock = false;
    let inHtml = null;
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      const trimmed = line.trim();
      if (inHtmlBlock) {
        if (/^::end\s*$/.test(trimmed)) {
          inHtmlBlock = false;
        }
        out.push(line);
        continue;
      }
      if (inHtml !== null) {
        if (inHtml === "blank" && trimmed === "" || inHtml === "pre" && /<\/pre\s*>/i.test(line) || inHtml === "comment" && line.includes("-->")) {
          inHtml = null;
        }
        out.push(line);
        continue;
      }
      if (inCode) {
        if (/^::end\s*$/.test(trimmed)) {
          inCode = false;
        }
        out.push(line);
        continue;
      }
      if (/^::code(?:\s|$)/.test(trimmed)) {
        inCode = true;
        out.push(line);
        continue;
      }
      if (/^::html\s*$/.test(trimmed)) {
        inHtmlBlock = true;
        out.push(line);
        continue;
      }
      if (/^(```|~~~)/.test(trimmed)) {
        inFence = !inFence;
        out.push(line);
        continue;
      }
      if (inFence) {
        out.push(line);
        continue;
      }
      if (policy.enabled) {
        const block2 = block(line, policy);
        if (block2 !== null) {
          inHtml = block2.end === "line" ? null : block2.end;
          out.push(line);
          continue;
        }
      }
      let name = null;
      let rawArgs = "";
      if (!/^( {4}|\t)/.test(line)) {
        const at = /^@([a-z][a-z0-9_.-]*)(.*)$/i.exec(trimmed);
        if (at) {
          name = at[1].toLowerCase();
          rawArgs = at[2];
        } else {
          for (const candidate of bare) {
            if (new RegExp("^" + escapeRegExp(candidate) + "(\\||$)", "i").test(trimmed)) {
              name = candidate;
              rawArgs = trimmed.slice(candidate.length);
              break;
            }
          }
        }
      }
      if (name !== null && defs[name] && (rawArgs === "" || rawArgs.startsWith("|") || defs[name].inline)) {
        const args = parseArgs(rawArgs);
        directives.push({
          name,
          args: args.named,
          positional: args.positional,
          raw: trimmed,
          line: index + 1
        });
        if (defs[name].strip) {
          continue;
        }
      }
      out.push(line);
    }
    return { text: out.join("\n"), directives };
  }
  function firstDirective(parsed, name) {
    for (const directive of parsed.directives ?? []) {
      if (directive.name === name) {
        return directive;
      }
    }
    return null;
  }
  function redirectCode(value) {
    const normalized = typeof value === "string" ? value.toLowerCase().trim() : value;
    if (normalized === "301" || normalized === "permanent" || normalized === 301) {
      return 301;
    }
    if (normalized === "302" || normalized === "temporary" || normalized === 302) {
      return 302;
    }
    return null;
  }
  function safeRedirectTarget(target) {
    const value = String(target).trim();
    if (value === "" || /^[\\/]{2}/.test(value) || /[\x00-\x1f\x7f]/.test(value)) {
      return false;
    }
    const match = /^([a-z][a-z0-9+.-]*):/i.exec(value);
    if (match) {
      return ["http", "https"].includes(match[1].toLowerCase());
    }
    return value.startsWith("/") || value.startsWith("#") || value.startsWith("?");
  }
  function readRedirect(parsed, options = {}) {
    const directive = firstDirective(parsed, "redirect");
    if (directive === null) {
      return null;
    }
    const args = directive.args ?? {};
    const positional = [...directive.positional ?? []];
    let target = String(args.target ?? "").trim();
    if (target === "" && positional.length > 0) {
      target = String(positional.shift()).trim();
    }
    if (target === "") {
      return null;
    }
    let status = null;
    for (const [key, value] of Object.entries(args)) {
      if (key.toLowerCase() === "target") {
        continue;
      }
      status = redirectCode(value) ?? status;
    }
    for (const value of positional) {
      status = redirectCode(value) ?? status;
    }
    status = status ?? options.defaultStatus ?? 301;
    if (![301, 302].includes(status)) {
      status = 301;
    }
    const validator = options.validator;
    if (typeof validator === "function" && !validator(target, status, options.context)) {
      return null;
    }
    if (!safeRedirectTarget(target)) {
      return null;
    }
    return { target, status };
  }

  // packages/core/src/templates.js
  var PROTECT = /(?:<offnomen\b[^>]*>[\s\S]*?<\/offnomen>|\{code\}[\s\S]*?\{\/code\}|^::code[^\n]*\n[\s\S]*?^::end[^\n]*|^```[^\n]*\n[\s\S]*?^```[^\n]*|^~~~[^\n]*\n[\s\S]*?^~~~[^\n]*|\\[\s\S])/my;
  var TemplateError = class extends Error {
    constructor(message, code = "template") {
      super(message);
      this.name = "TemplateError";
      this.code = code;
    }
  };
  var Templates = class _Templates {
    constructor({ maxDepth = 16, resolve = null } = {}) {
      this.maxDepth = Math.max(1, Math.min(32, Number(maxDepth) || 16));
      this.resolve = resolve;
      this.calls = 0;
      this.bytes = 0;
    }
    expand(text, context = {}) {
      if (utf8Length(text) > 1048576) {
        throw new TemplateError("NomenCode input exceeds 1 MiB.", "limit");
      }
      return this.walk(text, {}, context, 0);
    }
    walk(text, params, context, depth) {
      if (depth >= this.maxDepth || ++this.calls > 512) {
        throw new TemplateError("NomenCode template expansion limit reached.", "limit");
      }
      let out = "";
      let index = 0;
      while (index < text.length) {
        PROTECT.lastIndex = index;
        const protectedMatch = PROTECT.exec(text);
        if (protectedMatch && protectedMatch.index === index) {
          out += protectedMatch[0];
          index += protectedMatch[0].length;
          continue;
        }
        if (text.slice(index, index + 2) !== "{{") {
          out += text[index++];
          continue;
        }
        const width = text.startsWith("{{{", index) ? 3 : 2;
        const end = _Templates.end(text, index, width);
        if (end === null) {
          out += text[index++];
          continue;
        }
        const raw = text.slice(index, end + width);
        const parts = _Templates.split(text.slice(index + width, end));
        const name = (parts.shift() ?? "").trim();
        if (width === 3 && depth > 0) {
          const value = Object.prototype.hasOwnProperty.call(params, name) ? params[name] : parts.join("|");
          out += this.walk(String(value ?? ""), params, context, depth + 1);
        } else if (width === 3) {
          out += raw;
        } else if (name === "" || name.startsWith("#")) {
          out += raw;
        } else {
          const expanded = this.walk(name, params, context, depth + 1);
          const source = this.resolve ? this.resolve(expanded, context) : null;
          if (typeof source !== "string") {
            out += raw;
          } else {
            const args = {};
            let position = 1;
            for (const part of parts) {
              const equals = part.indexOf("=");
              let key;
              let value;
              if (equals !== -1) {
                key = part.slice(0, equals).trim();
                value = part.slice(equals + 1);
              } else {
                key = String(position++);
                value = part;
              }
              args[key] = this.walk(value.trim(), params, context, depth + 1);
            }
            out += this.walk(source, args, context, depth + 1);
          }
        }
        index = end + width;
        if (utf8Length(out) > 1048576) {
          throw new TemplateError("NomenCode expanded output exceeds 1 MiB.", "limit");
        }
      }
      this.bytes += utf8Length(out);
      if (this.bytes > 4194304) {
        throw new TemplateError("NomenCode expansion budget exceeded.", "limit");
      }
      return out;
    }
    static end(text, start, width) {
      const stack = [width];
      for (let index = start + width; index < text.length; ) {
        if (text[index] === "\\") {
          index += 2;
        } else if (text.slice(index, index + 2) === "{{") {
          const next = text.startsWith("{{{", index) ? 3 : 2;
          stack.push(next);
          index += next;
        } else if (text.slice(index, index + stack[stack.length - 1]) === "}".repeat(stack[stack.length - 1])) {
          const close = stack.pop();
          if (stack.length === 0) {
            return index;
          }
          index += close;
        } else {
          index++;
        }
      }
      return null;
    }
    static split(text) {
      const parts = [];
      let start = 0;
      for (let index = 0; index < text.length; index++) {
        if (text[index] === "\\") {
          index++;
        } else if (text.slice(index, index + 2) === "{{") {
          const width = text.startsWith("{{{", index) ? 3 : 2;
          const end = _Templates.end(text, index, width);
          if (end !== null) {
            index = end + width - 1;
          }
        } else if (text[index] === "|") {
          parts.push(text.slice(start, index));
          start = index + 1;
        }
      }
      parts.push(text.slice(start));
      return parts;
    }
  };
  function createTemplateResolver(options) {
    const config = options.templates;
    if (config === false || config === null) {
      return null;
    }
    if (typeof config === "function") {
      return (name, context) => config(name, context);
    }
    if (typeof config !== "object") {
      return null;
    }
    if (typeof config.resolve === "function") {
      return (name, context) => config.resolve(name, context);
    }
    if (config.map && typeof config.map === "object") {
      return (name) => Object.prototype.hasOwnProperty.call(config.map, name) ? config.map[name] : null;
    }
    return null;
  }
  function templateMaxDepth(options) {
    const config = options.templates;
    if (config && typeof config === "object" && config.maxDepth !== void 0) {
      return config.maxDepth;
    }
    return 16;
  }

  // packages/core/src/renderer.js
  var OFFNOMEN = /<offnomen\b[^>]*>([\s\S]*?)<\/offnomen>/gi;
  function normalizeOptions(options = {}) {
    const source = options ?? {};
    const policy = normalizePolicy(source);
    const templateResolver = createTemplateResolver(source);
    return {
      source,
      policy,
      directives: buildDirectiveDefs(source),
      templateResolver,
      templateDepth: templateMaxDepth(source),
      templatesEnabled: source.templates !== false && templateResolver !== null,
      links: source.links ?? {},
      context: source.context ?? {},
      onDiagnostic: typeof source.onDiagnostic === "function" ? source.onDiagnostic : null,
      redirectStatus: Number.isFinite(source.redirectStatus) ? source.redirectStatus : Number.isFinite(source.defaultStatus) ? source.defaultStatus : 301,
      redirectOption: source.directives && typeof source.directives === "object" ? source.directives.redirect : void 0
    };
  }
  function safeLink(url, policy) {
    const value = String(url).trim();
    if (value === "" || value.startsWith("//") || /[\x00-\x1f\x7f]/.test(value)) {
      return false;
    }
    const match = /^([a-z][a-z0-9+.-]*):/i.exec(value);
    if (match) {
      return policy.schemes.has(match[1].toLowerCase());
    }
    return value.startsWith("/") || value.startsWith("#") || value.startsWith("?");
  }
  function createRenderer(options = {}) {
    const config = normalizeOptions(options);
    function stateFor(context) {
      const diagnostics = [];
      const state = {
        options: config.source,
        policy: config.policy,
        context: { ...config.context, ...context ?? {} },
        diagnostics,
        tokens: null,
        diagnostic(code, message, extra = {}) {
          const diagnostic = { code, message, ...extra };
          diagnostics.push(diagnostic);
          if (config.onDiagnostic) {
            config.onDiagnostic(diagnostic);
          }
        },
        resolveLink(target, ctx) {
          return resolveLink(target, ctx);
        }
      };
      return state;
    }
    function parseNow(source, state, keepTokens) {
      let text = String(source ?? "");
      if (config.templatesEnabled && text.includes("{{")) {
        try {
          const templates = new Templates({
            maxDepth: config.templateDepth,
            resolve: config.templateResolver
          });
          text = templates.expand(text, state.context);
        } catch (error) {
          state.diagnostic(
            error instanceof TemplateError ? error.code : "template-error",
            error.message
          );
        }
      }
      const tokens = {};
      let count = 0;
      text = text.replace(OFFNOMEN, (_match, inner) => {
        const token = "NOMENCODE" + count++ + "";
        tokens[token] = inner;
        return token;
      });
      const parsed = parseDirectives(text, config.directives, config.policy);
      if (!keepTokens) {
        for (const [token, raw] of Object.entries(tokens)) {
          parsed.text = parsed.text.split(token).join(raw);
        }
      }
      return {
        text: parsed.text,
        directives: parsed.directives,
        escaped: tokens,
        tokens: keepTokens ? tokens : {}
      };
    }
    function parse2(source, context) {
      const state = stateFor(context);
      const parsed = parseNow(source, state, false);
      return {
        text: parsed.text,
        directives: parsed.directives,
        escaped: parsed.escaped,
        diagnostics: state.diagnostics
      };
    }
    function render2(source, context) {
      const state = stateFor(context);
      const parsed = parseNow(source, state, true);
      state.tokens = parsed.tokens;
      const html = new Blocks(state).render(parsed.text);
      return html;
    }
    function renderDetailed2(source, context) {
      const state = stateFor(context);
      const parsed = parseNow(source, state, true);
      state.tokens = parsed.tokens;
      const html = new Blocks(state).render(parsed.text);
      return {
        html,
        parsed: {
          text: parsed.text,
          directives: parsed.directives,
          escaped: parsed.escaped
        },
        diagnostics: state.diagnostics
      };
    }
    function renderText2(source, context) {
      const html = render2(source, context).replace(
        /<(?:br|\/p|\/li|\/h[1-6]|\/tr|\/dd|\/dt|\/blockquote)>/gi,
        "\n"
      );
      const plain = decodeEntities(stripTags(html));
      return plain.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    }
    function outline2(source, context) {
      const parsed = parse2(source, context);
      const anchors = /* @__PURE__ */ new Map();
      const toc = [];
      let inCode = false;
      let inHtml = false;
      let rawEnd = null;
      for (const line of parsed.text.split("\n")) {
        const trimmed = line.trim();
        if (rawEnd !== null) {
          if (rawEnd === "blank" && trimmed === "" || rawEnd === "pre" && /<\/pre\s*>/i.test(line) || rawEnd === "comment" && line.includes("-->")) {
            rawEnd = null;
          }
          continue;
        }
        if (inCode || inHtml) {
          if (/^::end\s*$/.test(trimmed)) {
            inCode = false;
            inHtml = false;
          }
          continue;
        }
        if (/^::code(?:\s|$)/.test(trimmed)) {
          inCode = true;
          continue;
        }
        if (/^::html\s*$/.test(trimmed)) {
          inHtml = true;
          continue;
        }
        if (config.policy.enabled) {
          const block2 = block(line, config.policy);
          if (block2 !== null) {
            rawEnd = block2.end === "line" ? null : block2.end;
            continue;
          }
        }
        const match = /^(:{2,6})\s+(.+?)\s*$/.exec(trimmed);
        if (!match) {
          continue;
        }
        const level = match[1].length;
        if (level < 2 || level > 3) {
          continue;
        }
        const text = headingText(match[2]);
        if (text === "") {
          continue;
        }
        const base = slug(text);
        let id = base;
        let index = 0;
        while (anchors.has(id)) {
          index++;
          id = base + "-" + index;
        }
        anchors.set(id, true);
        toc.push({ level, id, text });
      }
      return toc;
    }
    function resolveLink(target, context) {
      const value = String(target ?? "").trim();
      if (value === "") {
        return null;
      }
      const plugin = /^plugin:([a-z0-9_-]+)$/i.exec(value);
      if (plugin) {
        const name = plugin[1].toLowerCase();
        const links = config.links;
        let href = null;
        if (typeof links.plugins === "function") {
          href = links.plugins(name, context);
        } else if (links.plugins && Object.prototype.hasOwnProperty.call(links.plugins, name)) {
          href = links.plugins[name];
        }
        if (href === true && typeof links.pluginHref === "function") {
          href = links.pluginHref(name, context);
        } else if (href === true) {
          href = "/special/plugins#plugin-" + encodeURIComponent(name);
        }
        return typeof href === "string" && safeLink(href, config.policy) ? href : null;
      }
      if (value.startsWith("//")) {
        return null;
      }
      if (value.startsWith("/") || value.startsWith("#") || value.startsWith("?")) {
        return value;
      }
      if (typeof config.links.resolve !== "function") {
        return null;
      }
      const url = config.links.resolve(value, context);
      return typeof url === "string" && safeLink(url, config.policy) ? url : null;
    }
    function redirect2(parsed, defaultStatus) {
      const option = config.redirectOption;
      if (!option) {
        return null;
      }
      return readRedirect(parsed, {
        defaultStatus: defaultStatus ?? config.redirectStatus,
        validator: typeof option === "function" ? option : null,
        context: config.context
      });
    }
    return {
      options: config.source,
      policy: config.policy,
      parse: parse2,
      render: render2,
      renderDetailed: renderDetailed2,
      renderText: renderText2,
      outline: outline2,
      resolveLink,
      redirect: redirect2
    };
  }
  function render(source, options) {
    return createRenderer(options).render(source);
  }
  function renderDetailed(source, options) {
    return createRenderer(options).renderDetailed(source);
  }
  function renderText(source, options) {
    return createRenderer(options).renderText(source);
  }
  function parse(source, options) {
    return createRenderer(options).parse(source);
  }
  function outline(source, options) {
    return createRenderer(options).outline(source);
  }
  function redirect(parsed, options) {
    return createRenderer(options).redirect(parsed);
  }
  function sanitizeHtml(source, options) {
    const policy = options && (options.enabled === false || options.tags instanceof Set) ? options : normalizePolicy(options);
    return sanitize(source, policy);
  }

  // packages/core/src/document.js
  var HR2 = /^\s*::---+\s*$/;
  var QUOTE2 = /^\s*::>\s?(.*)$/;
  var LIST2 = /^\s*::([*#]+)\s+(.*)$/;
  var TABLE2 = /^\s*::table\s*$/;
  var HTML = /^\s*::html\s*$/;
  var HEADING2 = /^\s*(:{2,6})\s+(.+?)\s*$/;
  var CODE2 = /^\s*::code(?:\s+([\w#+.-]+))?\s*$/;
  var END2 = /^\s*::end\s*$/;
  var DIRECTIVE = /^\s*@([a-z][a-z0-9_.-]*)(?:\|(.*))?\s*$/i;
  var BLOCK_TAGS = [
    "blockquote",
    "caption",
    "col",
    "colgroup",
    "dd",
    "details",
    "div",
    "dl",
    "dt",
    "figcaption",
    "figure",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "li",
    "ol",
    "p",
    "pre",
    "summary",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "ul"
  ];
  var VOID_TAGS = ["br", "col", "hr", "img"];
  function rawHtmlBlock(line) {
    if (/^\s{0,3}<!--/.test(line)) {
      return { tag: "!--", end: "comment" };
    }
    const match = /^\s{0,3}<\/?([A-Za-z][A-Za-z0-9-]*)(?=\s|\/?>)/.exec(line);
    if (!match) {
      return null;
    }
    const tag2 = match[1].toLowerCase();
    if (!BLOCK_TAGS.includes(tag2)) {
      return null;
    }
    return { tag: tag2, end: tag2 === "pre" ? "pre" : VOID_TAGS.includes(tag2) ? "line" : "blank" };
  }
  function startsBlock(line) {
    return HR2.test(line) || /^\s*::>\s?/.test(line) || /^\s*::[*#]+\s+/.test(line) || /^\s*:{2,6}\s+/.test(line) || /^\s*::code(?:\s|$)/.test(line) || TABLE2.test(line) || HTML.test(line) || rawHtmlBlock(line) !== null;
  }
  function lineOffsets(source) {
    const offsets = [0];
    for (let index = 0; index < source.length; index++) {
      if (source[index] === "\n") {
        offsets.push(index + 1);
      }
    }
    return offsets;
  }
  function parseDocument(source) {
    const text = String(source ?? "").replace(/\r\n?/g, "\n");
    const lines = text.split("\n");
    const offsets = lineOffsets(text);
    const items = [];
    const endOf = (lineIndex) => lineIndex + 1 < offsets.length ? offsets[lineIndex + 1] : text.length;
    const push = (type, startLine, endLine, extra = {}) => {
      const start = offsets[startLine];
      const end = endOf(endLine - 1);
      const raw = text.slice(start, end);
      items.push({
        type,
        start,
        end,
        raw,
        hadNewline: raw.endsWith("\n"),
        ...extra
      });
    };
    let index = 0;
    while (index < lines.length) {
      const line = lines[index];
      if (line.trim() === "") {
        let last = index;
        while (last + 1 < lines.length && lines[last + 1].trim() === "") {
          last++;
        }
        push("blank", index, last + 1);
        index = last + 1;
        continue;
      }
      if (HR2.test(line)) {
        push("hr", index, index + 1);
        index++;
        continue;
      }
      const directive = DIRECTIVE.exec(line);
      if (directive) {
        push("directive", index, index + 1, {
          name: directive[1].toLowerCase(),
          args: directive[2] ?? ""
        });
        index++;
        continue;
      }
      if (QUOTE2.test(line)) {
        const body2 = [];
        while (index < lines.length) {
          const match = QUOTE2.exec(lines[index]);
          if (!match) {
            break;
          }
          body2.push(match[1]);
          index++;
        }
        push("quote", index - body2.length, index, { body: body2.join("\n") });
        continue;
      }
      if (LIST2.test(line)) {
        const start2 = index;
        const entries = [];
        while (index < lines.length) {
          const match = LIST2.exec(lines[index]);
          if (!match) {
            break;
          }
          const parts = [match[2]];
          index++;
          while (index < lines.length && lines[index].trim() !== "" && /^\s{2,}\S/.test(lines[index]) && !/^\s*::/.test(lines[index])) {
            parts.push(lines[index].trim());
            index++;
          }
          entries.push({
            depth: Math.min(64, match[1].length),
            ordered: match[1][0] === "#",
            text: parts.join("\n")
          });
        }
        push("list", start2, index, { entries });
        continue;
      }
      if (TABLE2.test(line)) {
        const start2 = index;
        const body2 = [];
        index++;
        while (index < lines.length && !END2.test(lines[index])) {
          body2.push(lines[index]);
          index++;
        }
        if (index < lines.length) {
          index++;
        }
        push("table", start2, index, { body: body2.join("\n") });
        continue;
      }
      if (HTML.test(line)) {
        const start2 = index;
        const body2 = [];
        index++;
        while (index < lines.length && !END2.test(lines[index])) {
          body2.push(lines[index]);
          index++;
        }
        if (index < lines.length) {
          index++;
        }
        push("html", start2, index, { body: body2.join("\n") });
        continue;
      }
      if (CODE2.test(line)) {
        const start2 = index;
        const lang = CODE2.exec(line)?.[1] ?? "";
        const body2 = [];
        index++;
        while (index < lines.length && !END2.test(lines[index])) {
          body2.push(lines[index]);
          index++;
        }
        if (index < lines.length) {
          index++;
        }
        push("code", start2, index, { lang, body: body2.join("\n") });
        continue;
      }
      const raw = rawHtmlBlock(line);
      if (raw !== null) {
        const start2 = index;
        if (raw.end === "line") {
          index++;
        } else if (raw.end === "pre") {
          while (index < lines.length) {
            const done = /<\/pre\s*>/i.test(lines[index]);
            index++;
            if (done) {
              break;
            }
          }
        } else if (raw.end === "comment") {
          while (index < lines.length) {
            const done = lines[index].includes("-->");
            index++;
            if (done) {
              break;
            }
          }
        } else {
          while (index < lines.length && lines[index].trim() !== "") {
            index++;
          }
        }
        push("rawhtml", start2, index, { tag: raw.tag });
        continue;
      }
      const heading = HEADING2.exec(line);
      if (heading) {
        push("heading", index, index + 1, {
          level: Math.min(6, heading[1].length),
          text: heading[2]
        });
        index++;
        continue;
      }
      const start = index;
      const body = [];
      while (index < lines.length && lines[index].trim() !== "" && !startsBlock(lines[index])) {
        body.push(lines[index].replace(/^\s+/, ""));
        index++;
      }
      if (body.length === 0) {
        body.push(line.trim());
        index++;
      }
      push("paragraph", start, index, { body: body.join("\n") });
    }
    return { source: text, items };
  }
  function sourceFromItems(items) {
    return items.map((item) => item.raw).join("");
  }

  // packages/core/src/index.js
  var languageVersion = "3.0";
  var version = "0.1.0";
  var index_default = {
    render,
    renderDetailed,
    renderText,
    parse,
    outline,
    redirect,
    sanitizeHtml,
    createRenderer,
    languageVersion,
    version
  };
  return __toCommonJS(index_exports);
})();

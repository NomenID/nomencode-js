"use strict";
var NomenCodeEditor = (() => {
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

  // packages/editor/src/index.js
  var index_exports = {};
  __export(index_exports, {
    NomenCodeEditor: () => NomenCodeEditor,
    autoMount: () => autoMount,
    createEditor: () => createEditor,
    createI18n: () => createI18n,
    default: () => index_default,
    domToSource: () => domToSource,
    highlight: () => highlight,
    mountAll: () => mountAll,
    parseInline: () => parseInline,
    renderBlock: () => renderBlock,
    serializeBlock: () => serializeBlock
  });

  // packages/core/dist/nomencode.mjs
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
  function sanitizeHtml(source, options) {
    const policy = options && (options.enabled === false || options.tags instanceof Set) ? options : normalizePolicy(options);
    return sanitize(source, policy);
  }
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

  // packages/editor/src/inline.js
  var ESCAPABLE = /* @__PURE__ */ new Set(["\\", "`", "*", "_", "{", "}", "[", "]", "(", ")", "#", "+", "-", ".", "!", "~", "|", "<", ">"]);
  var NATIVE = {
    b: "b",
    strong: "b",
    i: "i",
    em: "i",
    u: "u",
    s: "s",
    del: "s",
    strike: "s",
    sub: "sub",
    sup: "sup",
    mark: "mark",
    small: "small",
    code: "code"
  };
  var ALLOWED = /* @__PURE__ */ new Set([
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
  ]);
  var VOID = /* @__PURE__ */ new Set(["br", "col", "hr", "img"]);
  var GLOBAL_ATTRS = /* @__PURE__ */ new Set(["class", "dir", "id", "lang", "style", "title", "role"]);
  var TAG_ATTRS = {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height"],
    time: ["datetime"],
    data: ["value"],
    abbr: ["title"],
    dfn: ["title"],
    ol: ["start"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan"],
    details: ["open"]
  };
  function allowedAttribute(tag, name) {
    const key = name.toLowerCase();
    if (key.startsWith("on") || key.startsWith("data-nce")) {
      return false;
    }
    if (key.startsWith("aria-")) {
      return true;
    }
    if (GLOBAL_ATTRS.has(key)) {
      return true;
    }
    return (TAG_ATTRS[tag] ?? []).includes(key);
  }
  function safeAttributeValue(name, value) {
    const trimmed = String(value).trim();
    if (name === "href" || name === "src") {
      return safeUrl(trimmed) ? trimmed : null;
    }
    if (name === "style") {
      return trimmed.replace(/url\s*\([^)]*\)/gi, "").replace(/expression\s*\(/gi, "");
    }
    return trimmed;
  }
  function safeUrl(value) {
    if (value === "" || value.startsWith("//")) {
      return false;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
      return /^(https?|mailto):/i.test(value);
    }
    return value.startsWith("/") || value.startsWith("#") || value.startsWith("?");
  }
  function splitArgs(raw) {
    return raw.split("|").map((part) => part.trim());
  }
  function closingBrace(source, start) {
    let depth = 1;
    for (let index = start + 1; index < source.length; index++) {
      if (source[index] === "{") {
        depth++;
      } else if (source[index] === "}") {
        depth--;
        if (depth === 0) {
          return index;
        }
      }
    }
    return -1;
  }
  function closingTag(source, start, name) {
    const open = "{" + name + "}";
    const close = "{/" + name + "}";
    let depth = 1;
    let position = start + open.length;
    while (position < source.length) {
      const next = source.indexOf("{", position);
      if (next === -1) {
        return -1;
      }
      if (source.slice(next, next + open.length) === open) {
        depth++;
        position = next + open.length;
        continue;
      }
      if (source.slice(next, next + close.length) === close) {
        depth--;
        if (depth === 0) {
          return next;
        }
        position = next + close.length;
        continue;
      }
      position = next + 1;
    }
    return -1;
  }
  function parseAttrs(raw, tag) {
    const attrs = {};
    const pattern = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let match;
    while ((match = pattern.exec(raw)) !== null) {
      const name = match[1].toLowerCase();
      if (name === "/" || !allowedAttribute(tag, name)) {
        continue;
      }
      const value = match[2] ?? match[3] ?? match[4] ?? "";
      const clean = safeAttributeValue(name, value);
      if (clean !== null) {
        attrs[name] = clean;
      }
    }
    return attrs;
  }
  function parseBrace(source, start) {
    const closing = closingBrace(source, start);
    if (closing === -1) {
      return null;
    }
    const body = source.slice(start + 1, closing);
    if (body === "") {
      return null;
    }
    if (body === "br") {
      return { node: { kind: "br" }, next: closing + 1 };
    }
    if (/^\/[a-z][a-z0-9-]*$/i.test(body)) {
      return { node: { kind: "atom", raw: source.slice(start, closing + 1) }, next: closing + 1 };
    }
    if (body.startsWith("{") && body.endsWith("}")) {
      return { node: { kind: "atom", raw: source.slice(start, closing + 1) }, next: closing + 1 };
    }
    const fn = /^([a-z][a-z0-9-]*)\s*:\s*([\s\S]*)$/i.exec(body);
    if (fn) {
      const name2 = fn[1].toLowerCase();
      const args = splitArgs(fn[2]);
      if (name2 === "link") {
        const target = args[0] ?? "";
        if (target === "") {
          return null;
        }
        const label = args[1] ?? "";
        return {
          node: {
            kind: "link",
            target,
            children: label === "" ? [{ kind: "text", text: target }] : inline(label)
          },
          next: closing + 1
        };
      }
      if (name2 === "url") {
        const url = args[0] ?? "";
        if (!safeUrl(url)) {
          return null;
        }
        const label = args[1] ?? "";
        return {
          node: {
            kind: "url",
            url,
            children: label === "" ? [{ kind: "text", text: url }] : inline(label)
          },
          next: closing + 1
        };
      }
      if (name2 === "img") {
        const src = args[0] ?? "";
        if (!safeUrl(src)) {
          return null;
        }
        return {
          node: { kind: "img", src, alt: (args[1] ?? "").replace(/[|{}\n]/g, "") },
          next: closing + 1
        };
      }
      return { node: { kind: "atom", raw: source.slice(start, closing + 1) }, next: closing + 1 };
    }
    const tag = /^([a-z][a-z0-9-]*)$/i.exec(body);
    if (!tag) {
      return null;
    }
    const name = tag[1].toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(NATIVE, name)) {
      return { node: { kind: "atom", raw: source.slice(start, closing + 1) }, next: closing + 1 };
    }
    const end = closingTag(source, start, name);
    if (end === -1) {
      return { node: { kind: "atom", raw: source.slice(start, closing + 1) }, next: closing + 1 };
    }
    const inner = source.slice(start + name.length + 2, end);
    const children = name === "code" ? [{ kind: "text", text: inner }] : inline(inner);
    return {
      node: { kind: "tag", name: name === "b" || name === "strong" ? "b" : name, children },
      next: end + name.length + 3
    };
  }
  function parseInline(source) {
    const root = { kind: "root", children: [] };
    const stack = [root];
    const top = () => stack[stack.length - 1];
    let text = "";
    let index = 0;
    const flush = () => {
      if (text !== "") {
        top().children.push({ kind: "text", text });
        text = "";
      }
    };
    while (index < source.length) {
      const char = source[index];
      if (char === "\\" && index + 1 < source.length && ESCAPABLE.has(source[index + 1]) && source[index + 1] !== "\n") {
        text += source[index + 1];
        index += 2;
        continue;
      }
      if (char === "<") {
        if (source.startsWith("<!--", index)) {
          const commentEnd = source.indexOf("-->", index + 4);
          index = commentEnd === -1 ? source.length : commentEnd + 3;
          continue;
        }
        if (/^<offnomen\b/i.test(source.slice(index, index + 11))) {
          const close = source.toLowerCase().indexOf("</offnomen", index);
          if (close !== -1) {
            const closeEnd = source.indexOf(">", close);
            if (closeEnd !== -1) {
              const inner = source.slice(source.indexOf(">", index) + 1, close);
              flush();
              top().children.push({ kind: "atom", raw: source.slice(index, closeEnd + 1), text: inner, verbatim: true });
              index = closeEnd + 1;
              continue;
            }
          }
        }
        const tag = /^<\/?([A-Za-z][A-Za-z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/.exec(source.slice(index));
        if (tag) {
          const raw = tag[0];
          const name = tag[1].toLowerCase();
          const closing = raw[1] === "/";
          if (!ALLOWED.has(name)) {
            text += raw;
            index += raw.length;
            continue;
          }
          if (closing) {
            let match = -1;
            for (let depth = stack.length - 1; depth >= 1; depth--) {
              if (stack[depth].kind === "html" && stack[depth].tag === name) {
                match = depth;
                break;
              }
            }
            if (match === -1) {
              text += raw;
              index += raw.length;
              continue;
            }
            flush();
            stack.length = match;
            index += raw.length;
            continue;
          }
          flush();
          const node = {
            kind: "html",
            tag: name,
            attrs: parseAttrs(tag[2] ?? "", name),
            children: [],
            void: VOID.has(name) || /\/>\s*$/.test(raw)
          };
          top().children.push(node);
          if (!node.void) {
            stack.push(node);
          }
          index += raw.length;
          continue;
        }
        text += char;
        index++;
        continue;
      }
      if (char === "{") {
        const parsed = parseBrace(source, index);
        if (parsed) {
          flush();
          top().children.push(parsed.node);
          index = parsed.next;
          continue;
        }
        text += char;
        index++;
        continue;
      }
      text += char;
      index++;
    }
    flush();
    return root.children;
  }
  function inline(source) {
    return parseInline(String(source ?? ""));
  }
  function nodesToDom(nodes, doc) {
    const fragment = doc.createDocumentFragment();
    appendNodes(nodes, fragment, doc);
    return fragment;
  }
  function appendNodes(nodes, parent, doc) {
    for (const node of nodes) {
      switch (node.kind) {
        case "text":
          parent.appendChild(doc.createTextNode(node.text.replace(/\n/g, " ")));
          break;
        case "br":
          parent.appendChild(doc.createElement("br"));
          break;
        case "tag": {
          const names = { b: "strong", i: "em", s: "del", code: "code" };
          const element = doc.createElement(names[node.name] ?? node.name);
          appendNodes(node.children, element, doc);
          parent.appendChild(element);
          break;
        }
        case "link": {
          const element = doc.createElement("span");
          element.className = "nce-link";
          element.setAttribute("data-nce-target", node.target);
          element.setAttribute("contenteditable", "true");
          appendNodes(node.children, element, doc);
          parent.appendChild(element);
          break;
        }
        case "url": {
          const element = doc.createElement("span");
          element.className = "nce-link nce-link--url";
          element.setAttribute("data-nce-url", node.url);
          element.setAttribute("contenteditable", "true");
          appendNodes(node.children, element, doc);
          parent.appendChild(element);
          break;
        }
        case "img": {
          const element = doc.createElement("img");
          element.className = "nce-image";
          element.setAttribute("data-nce-src", node.src);
          element.setAttribute("src", node.src);
          element.setAttribute("alt", node.alt ?? "");
          element.setAttribute("contenteditable", "false");
          element.setAttribute("draggable", "false");
          parent.appendChild(element);
          break;
        }
        case "atom": {
          const element = doc.createElement("span");
          element.className = "nce-atom";
          element.setAttribute("contenteditable", "false");
          element.setAttribute("data-nce-raw", node.raw);
          element.textContent = node.text ?? node.raw;
          parent.appendChild(element);
          break;
        }
        case "html": {
          const element = doc.createElement(node.tag);
          for (const [name, value] of Object.entries(node.attrs ?? {})) {
            element.setAttribute(name, value);
          }
          appendNodes(node.children, element, doc);
          parent.appendChild(element);
          break;
        }
        default:
          break;
      }
    }
  }
  function escapeSourceText(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\|/g, "\\|").replace(/</g, "\\<").replace(/\n/g, " ");
  }
  function cleanArg(value) {
    return String(value).replace(/[|{}\n]/g, "").trim();
  }
  function serializeChildren(element) {
    let out = "";
    for (const child of element.childNodes) {
      out += serializeNode(child);
    }
    return out;
  }
  function serializeElement(element) {
    const tag = element.tagName.toLowerCase();
    if (element.hasAttribute("data-nce-raw")) {
      return element.getAttribute("data-nce-raw");
    }
    if (element.hasAttribute("data-nce-target")) {
      const label = serializeChildren(element);
      const target = cleanArg(element.getAttribute("data-nce-target"));
      return label === "" || label === target ? "{link:" + target + "}" : "{link:" + target + "|" + label + "}";
    }
    if (element.hasAttribute("data-nce-url")) {
      const label = serializeChildren(element);
      const url = cleanArg(element.getAttribute("data-nce-url"));
      return label === "" || label === url ? "{url:" + url + "}" : "{url:" + url + "|" + label + "}";
    }
    if (element.hasAttribute("data-nce-src")) {
      const src = cleanArg(element.getAttribute("data-nce-src"));
      const alt = cleanArg(element.getAttribute("alt") ?? "");
      return alt === "" ? "{img:" + src + "}" : "{img:" + src + "|" + alt + "}";
    }
    if (element.tagName === "BR") {
      return "{br}";
    }
    const native = NATIVE[tag];
    const hasAttrs = Array.from(element.attributes).some((attribute) => !attribute.name.startsWith("data-nce"));
    if (native && !hasAttrs) {
      if (native === "code") {
        return "{code}" + (element.textContent ?? "") + "{/code}";
      }
      return "{" + native + "}" + serializeChildren(element) + "{/" + native + "}";
    }
    if (ALLOWED.has(tag)) {
      const attrs = Array.from(element.attributes).filter((attribute) => allowedAttribute(tag, attribute.name)).map((attribute) => {
        const value = safeAttributeValue(attribute.name, attribute.value);
        if (value === null) {
          return "";
        }
        return " " + attribute.name + '="' + value.replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '"';
      }).join("");
      const open = "<" + tag + attrs + (VOID.has(tag) ? ">" : ">");
      return VOID.has(tag) ? open : open + serializeChildren(element) + "</" + tag + ">";
    }
    return serializeChildren(element);
  }
  function serializeNode(node) {
    if (node.nodeType === 3) {
      return escapeSourceText(node.nodeValue ?? "");
    }
    if (node.nodeType !== 1) {
      return "";
    }
    return serializeElement(node);
  }
  function domToSource(root) {
    if (root.childNodes.length === 1 && root.firstChild.nodeName === "BR") {
      return "";
    }
    return serializeChildren(root);
  }

  // packages/editor/src/blocks.js
  function cellText(cell) {
    return domToSource(cell).trim();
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
      if (char === "\\" && text[index + 1] === "|") {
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
    return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  }
  function tableAlign(cells) {
    return cells.map((cell) => {
      const left = cell.startsWith(":");
      const right = cell.endsWith(":");
      return left && right ? "center" : right ? "right" : left ? "left" : "";
    });
  }
  function renderInlineInto(element, source, doc) {
    element.appendChild(nodesToDom(parseInline(source), doc));
    if (source.trim() === "") {
      element.appendChild(doc.createElement("br"));
    }
  }
  function listTree(entries, index, doc, editable, depth = 1) {
    const first = entries[index];
    const tag = first.ordered ? "ol" : "ul";
    const list2 = doc.createElement(tag);
    let current = index;
    while (current < entries.length) {
      const entry = entries[current];
      if (entry.depth !== first.depth || entry.ordered !== first.ordered) {
        break;
      }
      current++;
      const item = doc.createElement("li");
      if (editable) {
        item.setAttribute("contenteditable", "true");
      }
      renderInlineInto(item, entry.text, doc);
      if (current < entries.length && entries[current].depth > entry.depth) {
        const nested = listTree(entries, current, doc, editable, depth + 1);
        item.appendChild(nested.element);
        current = nested.next;
      }
      list2.appendChild(item);
    }
    return { element: list2, next: current };
  }
  function quoteParagraphs(body) {
    const paragraphs = [];
    let current = [];
    for (const line of String(body ?? "").split("\n")) {
      if (line.trim() === "") {
        if (current.length > 0) {
          paragraphs.push(current.join("\n"));
          current = [];
        }
        continue;
      }
      current.push(line);
    }
    if (current.length > 0) {
      paragraphs.push(current.join("\n"));
    }
    return paragraphs.length > 0 ? paragraphs : [""];
  }
  function renderBlock(item, doc, options = {}) {
    const wrapper = doc.createElement("div");
    wrapper.className = "nce-block";
    wrapper.setAttribute("data-nce-block", String(item.id));
    wrapper.setAttribute("data-nce-type", item.type);
    let content = null;
    switch (item.type) {
      case "heading": {
        content = doc.createElement("h" + Math.min(6, Math.max(2, item.level ?? 2)));
        content.className = "nce-text";
        content.setAttribute("contenteditable", "true");
        renderInlineInto(content, item.text ?? "", doc);
        break;
      }
      case "paragraph": {
        content = doc.createElement("p");
        content.className = "nce-text";
        content.setAttribute("contenteditable", "true");
        renderInlineInto(content, item.body ?? "", doc);
        break;
      }
      case "list": {
        content = doc.createElement("div");
        content.className = "nce-lists";
        if (!item.entries || item.entries.length === 0) {
          const list2 = doc.createElement("ul");
          const li = doc.createElement("li");
          li.setAttribute("contenteditable", "true");
          li.appendChild(doc.createElement("br"));
          list2.appendChild(li);
          content.appendChild(list2);
        } else {
          let index = 0;
          while (index < item.entries.length) {
            const built = listTree(item.entries, index, doc, true);
            content.appendChild(built.element);
            index = built.next;
          }
        }
        break;
      }
      case "quote": {
        content = doc.createElement("blockquote");
        for (const paragraph of quoteParagraphs(item.body)) {
          const p = doc.createElement("p");
          p.className = "nce-text";
          p.setAttribute("contenteditable", "true");
          renderInlineInto(p, paragraph, doc);
          content.appendChild(p);
        }
        break;
      }
      case "code": {
        content = doc.createElement("pre");
        content.className = "nce-code";
        const code = doc.createElement("code");
        code.setAttribute("contenteditable", "true");
        if (item.lang) {
          code.setAttribute("data-nce-lang", item.lang);
        }
        const text = String(item.body ?? "");
        code.textContent = text;
        if (text === "") {
          code.appendChild(doc.createElement("br"));
        }
        content.appendChild(code);
        break;
      }
      case "table": {
        content = doc.createElement("div");
        content.className = "nce-table";
        content.appendChild(renderTable(item.body ?? "", doc));
        break;
      }
      case "html":
      case "rawhtml": {
        content = doc.createElement("div");
        content.className = "nce-html";
        const source = doc.createElement("pre");
        source.className = "nce-html-source";
        source.setAttribute("contenteditable", "true");
        source.textContent = item.type === "html" ? item.body ?? "" : String(item.raw ?? "").replace(/\n$/, "");
        const preview = doc.createElement("div");
        preview.className = "nce-html-preview";
        preview.setAttribute("contenteditable", "false");
        try {
          preview.innerHTML = sanitizeHtml(item.type === "html" ? item.body ?? "" : String(item.raw ?? ""));
        } catch (error) {
          preview.textContent = item.type === "html" ? item.body ?? "" : String(item.raw ?? "");
        }
        content.appendChild(source);
        content.appendChild(preview);
        break;
      }
      case "hr": {
        content = doc.createElement("hr");
        break;
      }
      case "directive": {
        content = doc.createElement("div");
        content.className = "nce-directive";
        content.setAttribute("contenteditable", "false");
        const name = doc.createElement("span");
        name.className = "nce-directive__name";
        name.textContent = "@" + item.name;
        const args = doc.createElement("span");
        args.className = "nce-directive__args";
        args.textContent = item.args ?? "";
        const edit = doc.createElement("button");
        edit.type = "button";
        edit.className = "nce-directive__edit";
        edit.setAttribute("data-nce-action", "edit-directive");
        edit.textContent = "\u2026";
        content.appendChild(name);
        content.appendChild(args);
        content.appendChild(edit);
        break;
      }
      default: {
        content = doc.createElement("p");
        content.setAttribute("contenteditable", "true");
        content.textContent = String(item.raw ?? "");
        break;
      }
    }
    wrapper.appendChild(content);
    return wrapper;
  }
  function renderTable(body, doc) {
    const table = doc.createElement("table");
    const thead = doc.createElement("thead");
    const tbody = doc.createElement("tbody");
    const rows = [];
    let align = [];
    for (const line of String(body ?? "").split("\n")) {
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
      rows.push(["", ""]);
    }
    const head = rows[0];
    const headRow = doc.createElement("tr");
    head.forEach((cell, index) => {
      const th = doc.createElement("th");
      th.setAttribute("contenteditable", "true");
      if (align[index]) {
        th.setAttribute("data-nce-align", align[index]);
        th.style.textAlign = align[index];
      }
      renderInlineInto(th, cell, doc);
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    for (const row of rows.slice(1)) {
      const tr = doc.createElement("tr");
      head.forEach((unused, index) => {
        const td = doc.createElement("td");
        td.setAttribute("contenteditable", "true");
        if (align[index]) {
          td.setAttribute("data-nce-align", align[index]);
          td.style.textAlign = align[index];
        }
        renderInlineInto(td, row[index] ?? "", doc);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    if (rows.length === 1) {
      const tr = doc.createElement("tr");
      head.forEach(() => {
        const td = doc.createElement("td");
        td.setAttribute("contenteditable", "true");
        td.appendChild(doc.createElement("br"));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    return table;
  }
  function serializeBlock(item, element) {
    switch (item.type) {
      case "heading": {
        const text = domToSource(element).trim();
        return ":".repeat(Math.min(6, Math.max(2, item.level ?? 2))) + " " + text;
      }
      case "paragraph": {
        let text = domToSource(element).trim();
        const marker = /^(:{2,6}\s|@[a-z][a-z0-9_.-]*(?:\||$)|::(?:table|html|code|end|---+))/i.exec(text);
        if (marker) {
          text = "<offnomen>" + marker[1].trim() + "</offnomen>" + text.slice(marker[1].length);
        }
        return text;
      }
      case "list": {
        const entries = [];
        const walk = (list2, depth) => {
          for (const li of list2.children) {
            if (li.tagName !== "LI") {
              continue;
            }
            const clone = li.cloneNode(true);
            clone.querySelectorAll("ul, ol").forEach((nested) => nested.remove());
            entries.push({
              depth,
              ordered: list2.tagName === "OL",
              text: domToSource(clone).trim()
            });
            for (const nested of li.children) {
              if (nested.tagName === "UL" || nested.tagName === "OL") {
                walk(nested, depth + 1);
              }
            }
          }
        };
        for (const list2 of element.querySelectorAll(":scope > ul, :scope > ol")) {
          walk(list2, 1);
        }
        if (entries.length === 0) {
          return "::* ";
        }
        return entries.map((entry) => "::" + (entry.ordered ? "#" : "*").repeat(Math.min(64, entry.depth)) + " " + entry.text).join("\n");
      }
      case "quote": {
        const paragraphs = [];
        for (const child of element.children) {
          const text = domToSource(child).trim();
          paragraphs.push(text);
        }
        const lines = [];
        paragraphs.forEach((paragraph, index) => {
          if (index > 0) {
            lines.push("::>");
          }
          if (paragraph === "") {
            lines.push("::>");
          } else {
            lines.push("::> " + paragraph);
          }
        });
        return lines.length > 0 ? lines.join("\n") : "::> ";
      }
      case "code": {
        const code = element.tagName === "CODE" ? element : element.querySelector("code");
        const lang = (code?.getAttribute("data-nce-lang") ?? item.lang ?? "").trim();
        let body = code ? code.textContent ?? "" : "";
        if (body.trim() === "" && code && code.querySelector("br")) {
          body = "";
        }
        return "::code" + (lang !== "" ? " " + lang : "") + "\n" + body + "\n::end";
      }
      case "table": {
        const table = element.tagName === "TABLE" ? element : element.querySelector("table") ?? element;
        const head = Array.from(table.querySelectorAll("thead th"));
        const width = head.length;
        const alignCell = head[0]?.getAttribute("data-nce-align") ?? "";
        const align = head.map((cell) => cell.getAttribute("data-nce-align") ?? alignCell);
        const lines = ["::table"];
        lines.push("| " + head.map((cell) => cellText(cell)).join(" | ") + " |");
        lines.push("| " + align.map((value) => {
          if (value === "center") {
            return ":---:";
          }
          if (value === "right") {
            return "---:";
          }
          if (value === "left") {
            return ":---";
          }
          return "---";
        }).join(" | ") + " |");
        for (const row of table.querySelectorAll("tbody tr")) {
          const cells = Array.from(row.children);
          const values = [];
          for (let index = 0; index < width; index++) {
            values.push(cells[index] ? cellText(cells[index]) : "");
          }
          lines.push("| " + values.join(" | ") + " |");
        }
        lines.push("::end");
        return lines.join("\n");
      }
      case "html":
        return "::html\n" + (element.classList?.contains("nce-html-source") ? element.textContent : element.querySelector(".nce-html-source")?.textContent ?? "") + "\n::end";
      case "rawhtml":
        return (element.classList?.contains("nce-html-source") ? element.textContent : element.querySelector(".nce-html-source")?.textContent ?? "") + "\n";
      case "hr":
        return "::---";
      case "directive":
        return "@" + item.name + (item.args ? "|" + item.args : "");
      default:
        return item.raw.replace(/\n$/, "");
    }
  }

  // packages/editor/src/highlight.js
  var KEYWORDS = {
    javascript: ["const", "let", "var", "function", "return", "if", "else", "for", "while", "class", "extends", "new", "import", "export", "from", "await", "async", "try", "catch", "finally", "throw", "typeof", "instanceof", "null", "undefined", "true", "false", "this", "super", "switch", "case", "break", "continue", "default", "delete", "in", "of", "do", "yield", "static", "get", "set"],
    typescript: ["interface", "type", "enum", "implements", "public", "private", "protected", "readonly", "namespace", "declare", "as", "satisfies", "keyof", "unknown", "never", "any", "string", "number", "boolean"],
    php: ["abstract", "and", "array", "as", "break", "callable", "case", "catch", "class", "clone", "const", "continue", "declare", "default", "do", "echo", "else", "elseif", "empty", "enddeclare", "endfor", "endforeach", "endif", "endswitch", "endwhile", "extends", "final", "finally", "fn", "for", "foreach", "function", "global", "goto", "if", "implements", "include", "include_once", "instanceof", "insteadof", "interface", "isset", "list", "match", "namespace", "new", "or", "print", "private", "protected", "public", "readonly", "require", "require_once", "return", "static", "switch", "throw", "trait", "try", "unset", "use", "var", "while", "xor", "yield", "true", "false", "null"],
    python: ["and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield", "True", "False", "None"],
    bash: ["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "function", "in", "select", "time", "local", "export", "return", "break", "continue", "set", "unset", "readonly", "declare", "source"],
    sql: ["select", "from", "where", "and", "or", "not", "insert", "into", "values", "update", "set", "delete", "create", "table", "alter", "drop", "index", "join", "left", "right", "inner", "outer", "on", "group", "by", "order", "having", "limit", "offset", "as", "distinct", "union", "all", "case", "when", "then", "else", "end", "null", "is", "in", "exists", "between", "like", "primary", "key", "foreign", "references", "default"],
    c: ["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "inline", "int", "long", "register", "restrict", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while"],
    go: ["break", "case", "chan", "const", "continue", "default", "defer", "else", "fallthrough", "for", "func", "go", "goto", "if", "import", "interface", "map", "package", "range", "return", "select", "struct", "switch", "type", "var", "true", "false", "nil"],
    rust: ["as", "async", "await", "break", "const", "continue", "crate", "dyn", "else", "enum", "extern", "false", "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod", "move", "mut", "pub", "ref", "return", "self", "Self", "static", "struct", "super", "trait", "true", "type", "unsafe", "use", "where", "while"],
    java: ["abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const", "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float", "for", "if", "implements", "import", "instanceof", "int", "interface", "long", "native", "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp", "super", "switch", "synchronized", "this", "throw", "throws", "transient", "try", "void", "volatile", "while", "true", "false", "null"],
    json: ["true", "false", "null"],
    css: [],
    markup: [],
    yaml: ["true", "false", "null", "yes", "no"]
  };
  var FAMILY = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    php: "php",
    py: "python",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    ps1: "bash",
    sql: "sql",
    mysql: "sql",
    c: "c",
    h: "c",
    cpp: "c",
    "c++": "c",
    cs: "java",
    java: "java",
    go: "go",
    rs: "rust",
    json: "json",
    jsonc: "json",
    html: "markup",
    xml: "markup",
    svg: "markup",
    css: "css",
    scss: "css",
    yml: "yaml",
    yaml: "yaml"
  };
  function escapeHtml2(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function keywordSet(lang) {
    const family = FAMILY[lang] ?? lang;
    const list2 = KEYWORDS[family];
    return new Set((list2 ?? []).map((word) => word.toLowerCase()));
  }
  function highlight(source, lang) {
    const text = String(source ?? "");
    const family = FAMILY[lang] ?? lang;
    const keywords = keywordSet(lang);
    const slashComments = !["php", "sql", "python", "yaml", "bash"].includes(family) || family === "php" || family === "sql";
    const hashComments = ["python", "yaml", "bash"].includes(family);
    const dashComments = family === "sql" || family === "yaml";
    let out = "";
    let index = 0;
    while (index < text.length) {
      const char = text[index];
      const rest = text.slice(index);
      if (slashComments && rest.startsWith("//") || slashComments && rest.startsWith("/*")) {
        const end = rest.startsWith("/*") ? text.indexOf("*/", index + 2) : text.indexOf("\n", index);
        const stop = end === -1 ? text.length : end + (rest.startsWith("/*") ? 2 : 0);
        out += '<span class="nce-tok-comment">' + escapeHtml2(text.slice(index, stop)) + "</span>";
        index = stop;
        continue;
      }
      if (hashComments && char === "#") {
        const end = text.indexOf("\n", index);
        const stop = end === -1 ? text.length : end;
        out += '<span class="nce-tok-comment">' + escapeHtml2(text.slice(index, stop)) + "</span>";
        index = stop;
        continue;
      }
      if (dashComments && rest.startsWith("--")) {
        const end = text.indexOf("\n", index);
        const stop = end === -1 ? text.length : end;
        out += '<span class="nce-tok-comment">' + escapeHtml2(text.slice(index, stop)) + "</span>";
        index = stop;
        continue;
      }
      if (char === '"' || char === "'" || char === "`") {
        let stop = index + 1;
        while (stop < text.length) {
          if (text[stop] === "\\") {
            stop += 2;
            continue;
          }
          if (text[stop] === char) {
            stop++;
            break;
          }
          if (text[stop] === "\n" && char !== "`") {
            break;
          }
          stop++;
        }
        out += '<span class="nce-tok-string">' + escapeHtml2(text.slice(index, stop)) + "</span>";
        index = stop;
        continue;
      }
      if (/[0-9]/.test(char)) {
        let stop = index + 1;
        while (stop < text.length && /[0-9a-fx._]/i.test(text[stop])) {
          stop++;
        }
        out += '<span class="nce-tok-number">' + escapeHtml2(text.slice(index, stop)) + "</span>";
        index = stop;
        continue;
      }
      if (/[A-Za-z_$]/.test(char)) {
        let stop = index + 1;
        while (stop < text.length && /[A-Za-z0-9_$-]/.test(text[stop])) {
          stop++;
        }
        const word = text.slice(index, stop);
        if (keywords.has(word.toLowerCase())) {
          out += '<span class="nce-tok-keyword">' + escapeHtml2(word) + "</span>";
        } else {
          out += escapeHtml2(word);
        }
        index = stop;
        continue;
      }
      out += escapeHtml2(char);
      index++;
    }
    return out;
  }

  // packages/editor/src/icons.js
  var ICONS = {
    bold: '<path d="M7 4h6a4 4 0 0 1 0 8H7z"/><path d="M7 12h7a4 4 0 0 1 0 8H7z"/>',
    italic: '<path d="M10 4h8M6 20h8M14 4l-4 16"/>',
    underline: '<path d="M6 4v7a6 6 0 0 0 12 0V4M4 21h16"/>',
    strike: '<path d="M4 12h16M17 6a5 5 0 0 0-9-1M7 18a5 5 0 0 0 9 1"/>',
    code: '<path d="M9 7 4 12l5 5M15 7l5 5-5 5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    unlink: '<path d="m3 3 18 18M10 14a4 4 0 0 0 5.7 0l1-1M14 10a4 4 0 0 0-5.7 0l-1 1"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 19 5-5 4 4 3-3 4 4"/>',
    ul: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/>',
    ol: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4h2v4M4 8h4M4 13h2l-2 3h3"/>',
    quote: '<path d="M4 5h5v6a5 5 0 0 1-4 5M13 5h5v6a5 5 0 0 1-4 5"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/>',
    hr: '<path d="M4 12h16M7 6h10M7 18h10"/>',
    undo: '<path d="M8 6 3 11l5 5"/><path d="M3 11h9a6 6 0 0 1 0 12"/>',
    redo: '<path d="m16 6 5 5-5 5"/><path d="M21 11h-9a6 6 0 0 0 0 12"/>',
    source: '<path d="M8 6 3 12l5 6M16 6l5 6-5 6"/>',
    eraser: '<path d="m5 16 8-8 6 6-5 5H8z"/><path d="M4 21h16"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    heading: '<path d="M5 5v14M15 5v14M5 12h10"/>',
    paragraph: '<path d="M5 6h14M5 12h14M5 18h9"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    sub: '<path d="M4 6v9M4 6h6l-6 9h6"/><path d="M15 17h5v3h-5z"/>',
    sup: '<path d="M4 9v9M4 9h6l-6 9h6"/><path d="M15 5h5v3h-5z"/>',
    highlight: '<path d="m5 15 6-6 5 5-6 6H6z"/><path d="M13 4h7v7h-7z" stroke-dasharray="2 2"/>',
    rowAdd: '<rect x="3" y="3" width="18" height="12" rx="1"/><path d="M3 9h18M18 16v6M15 19h6"/>',
    rowDelete: '<rect x="3" y="3" width="18" height="12" rx="1"/><path d="M3 9h18M15 19h6"/>',
    columnAdd: '<rect x="3" y="3" width="12" height="18" rx="1"/><path d="M9 3v18M18 16v6M15 19h6"/>',
    columnDelete: '<rect x="3" y="3" width="12" height="18" rx="1"/><path d="M9 3v18M15 19h6"/>',
    header: '<path d="M4 5h16M4 10h16M4 15h16M4 20h10"/>',
    align: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'
  };
  function icon(name, size = 18) {
    const body = ICONS[name] ?? ICONS.more;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = body;
    return svg;
  }

  // packages/editor/src/util.js
  function closestBlock(node) {
    let element = node && node.nodeType === 3 ? node.parentElement : node;
    while (element && !(element instanceof Element && element.hasAttribute("data-nce-block"))) {
      element = element ? element.parentElement : null;
    }
    return element;
  }
  function closestCell(node) {
    let element = node && node.nodeType === 3 ? node.parentElement : node;
    while (element && !(element instanceof Element && (element.tagName === "TD" || element.tagName === "TH"))) {
      element = element ? element.parentElement : null;
    }
    return element;
  }
  function textOffset(root, node, offset) {
    let total = 0;
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(candidate) {
        if (candidate.nodeType === 3) {
          return candidate.parentElement && candidate.parentElement.tagName === "BR" ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
        return candidate.tagName === "BR" ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let current = walker.nextNode();
    while (current) {
      if (current.nodeType === 3) {
        if (current === node) {
          return total + offset;
        }
        total += current.nodeValue.length;
      } else if (current.tagName === "BR") {
        if (current === node) {
          return total + offset;
        }
        total += 1;
      }
      current = walker.nextNode();
    }
    return total;
  }
  function nodeAtOffset(root, target) {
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
      } else if (current.tagName === "BR") {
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
  function placeCaret(node, offset) {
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
  function placeCaretAtEnd(element) {
    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    const selection = element.ownerDocument.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  function closestElement(node, selector) {
    let element = node && node.nodeType === 3 ? node.parentElement : node;
    while (element && !(element instanceof Element && element.matches(selector))) {
      element = element ? element.parentElement : null;
    }
    return element;
  }
  function debounce(fn, delay) {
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

  // packages/editor/src/dialogs.js
  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
      element.className = className;
    }
    if (text !== void 0) {
      element.textContent = text;
    }
    return element;
  }
  function createDialogs(editor) {
    const t = editor.t;
    const root = editor.container;
    const dialog = el("dialog", "nce-dialog");
    const form = el("div", "nce-dialog__form");
    const title = el("h2", "nce-dialog__title");
    const body = el("div", "nce-dialog__body");
    const actions = el("div", "nce-dialog__actions");
    const primary = el("button", "nce-button nce-button--primary", t("Insert"));
    primary.type = "button";
    const secondary = el("button", "nce-button", t("Cancel"));
    secondary.type = "button";
    const remove = el("button", "nce-button nce-button--danger", t("Remove link"));
    remove.type = "button";
    actions.appendChild(remove);
    actions.appendChild(secondary);
    actions.appendChild(primary);
    form.appendChild(title);
    form.appendChild(body);
    form.appendChild(actions);
    dialog.appendChild(form);
    root.appendChild(dialog);
    const state = { mode: "", element: null, item: null, onInsert: null };
    const field = (labelText, input) => {
      const wrapper = el("label", "nce-field");
      wrapper.appendChild(el("span", "nce-field__label", labelText));
      wrapper.appendChild(input);
      return wrapper;
    };
    const address = el("input", "nce-input");
    address.type = "text";
    address.spellcheck = false;
    const label = el("input", "nce-input");
    label.type = "text";
    const search = el("input", "nce-input");
    search.type = "search";
    search.placeholder = t("Find a page");
    const results = el("ul", "nce-results");
    const searchWrap = el("div", "nce-dialog__search");
    searchWrap.appendChild(field(t("Find a page"), search));
    searchWrap.appendChild(results);
    const close = () => {
      dialog.close();
      state.onInsert = null;
      state.element = null;
      state.item = null;
    };
    secondary.addEventListener("click", close);
    const query = debounce(async () => {
      const settings = editor.options.linkSearch;
      if (!settings || !settings.url) {
        return;
      }
      const value = search.value.trim();
      const separator = settings.url.includes("?") ? "&" : "?";
      try {
        const response = await fetch(settings.url + separator + "q=" + encodeURIComponent(value), {
          credentials: "same-origin",
          headers: { accept: "application/json" }
        });
        if (!response.ok) {
          return;
        }
        const data = await response.json();
        results.textContent = "";
        for (const page of data.pages ?? []) {
          const item = el("li", "nce-results__item");
          const button = el("button", "nce-results__button");
          button.type = "button";
          button.appendChild(el("span", "nce-results__title", page.title || page.slug));
          button.appendChild(el("span", "nce-results__slug", page.slug));
          button.addEventListener("click", () => {
            address.value = (settings.base ?? "/") + page.slug;
            if (label.value === "") {
              label.value = page.title || page.slug;
            }
            results.textContent = "";
          });
          item.appendChild(button);
          results.appendChild(item);
        }
      } catch (error) {
        results.textContent = "";
      }
    }, 250);
    search.addEventListener("input", query);
    const showLink = (element) => {
      state.mode = "link";
      state.element = element ?? null;
      state.onInsert = () => {
        const target = address.value.trim();
        if (target === "") {
          address.classList.add("nce-input--invalid");
          address.focus();
          return;
        }
        editor.insertLink(target, label.value.trim(), state.element);
        close();
      };
      primary.hidden = false;
      primary.textContent = t("Insert");
      remove.hidden = !state.element;
      title.textContent = t("Link");
      body.textContent = "";
      address.value = "";
      label.value = "";
      address.classList.remove("nce-input--invalid");
      search.value = "";
      results.textContent = "";
      if (state.element) {
        const target = state.element.getAttribute("data-nce-target") ?? state.element.getAttribute("data-nce-url") ?? "";
        address.value = target;
        label.value = state.element.textContent ?? "";
      } else {
        const selection = document.getSelection();
        if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
          label.value = selection.toString();
        }
      }
      body.appendChild(field(t("Link address"), address));
      body.appendChild(field(t("Link text"), label));
      if (editor.options.linkSearch?.url) {
        body.appendChild(searchWrap);
      }
      dialog.showModal();
      address.focus();
    };
    const showImage = (element) => {
      state.mode = "image";
      state.element = element ?? null;
      const alt = el("input", "nce-input");
      alt.type = "text";
      alt.value = element?.getAttribute("alt") ?? "";
      address.value = element?.getAttribute("data-nce-src") ?? "";
      address.classList.remove("nce-input--invalid");
      state.onInsert = () => {
        const src = address.value.trim();
        if (src === "") {
          address.classList.add("nce-input--invalid");
          address.focus();
          return;
        }
        editor.insertImage(src, alt.value.trim(), state.element);
        close();
      };
      primary.hidden = false;
      primary.textContent = t("Insert");
      remove.hidden = true;
      title.textContent = t("Image");
      body.textContent = "";
      body.appendChild(field(t("Image address"), address));
      body.appendChild(field(t("Image description"), alt));
      dialog.showModal();
      address.focus();
    };
    const showDirective = (item) => {
      if (!item) {
        return;
      }
      state.mode = "directive";
      state.item = item;
      const raw = el("input", "nce-input");
      raw.type = "text";
      raw.value = "@" + item.name + (item.args ? "|" + item.args : "");
      state.onInsert = () => {
        editor.updateDirective(item, raw.value);
        close();
      };
      primary.hidden = false;
      primary.textContent = t("Insert");
      remove.hidden = true;
      title.textContent = t("Directive");
      body.textContent = "";
      body.appendChild(field(t("Directive"), raw));
      dialog.showModal();
      raw.focus();
    };
    primary.addEventListener("click", () => {
      if (state.onInsert) {
        state.onInsert();
      }
    });
    remove.addEventListener("click", () => {
      if (state.mode === "link") {
        editor.removeLink(state.element);
        close();
      }
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close();
    });
    return { showLink, showImage, showDirective, close };
  }

  // packages/editor/src/toolbar.js
  var LANGUAGES = [
    "",
    "bash",
    "c",
    "cpp",
    "css",
    "go",
    "html",
    "java",
    "javascript",
    "json",
    "markdown",
    "php",
    "python",
    "rust",
    "sql",
    "typescript",
    "xml",
    "yaml"
  ];
  function createToolbar(editor) {
    const t = editor.t;
    const element = document.createElement("div");
    element.className = "nce-toolbar";
    element.setAttribute("role", "toolbar");
    const dialogs = createDialogs(editor);
    const buttons = /* @__PURE__ */ new Map();
    const group = (className = "") => {
      const wrapper = document.createElement("div");
      wrapper.className = "nce-toolbar__group" + (className ? " " + className : "");
      element.appendChild(wrapper);
      return wrapper;
    };
    const button = (parent, name, iconName, command, label) => {
      const control = document.createElement("button");
      control.type = "button";
      control.className = "nce-tool";
      control.setAttribute("data-nce-command", command);
      control.setAttribute("title", label);
      control.setAttribute("aria-label", label);
      control.appendChild(icon(iconName));
      control.addEventListener("mousedown", (event) => {
        event.preventDefault();
        editor.rememberRange();
      });
      control.addEventListener("click", () => {
        run(command);
      });
      parent.appendChild(control);
      buttons.set(command, control);
      return control;
    };
    const keepSelection = (control, callback) => {
      control.addEventListener("mousedown", () => editor.rememberRange());
      control.addEventListener("change", () => {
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
      const control = document.createElement("select");
      control.className = className;
      for (const option of options) {
        const item = document.createElement("option");
        item.value = option.value;
        item.textContent = option.label;
        control.appendChild(item);
      }
      parent.appendChild(control);
      return control;
    };
    const blockSelect = select(group("nce-toolbar__group--blocks"), "nce-select nce-block-select", [
      { value: "paragraph", label: t("Paragraph") },
      { value: "heading2", label: "H2" },
      { value: "heading3", label: "H3" },
      { value: "heading4", label: "H4" },
      { value: "heading5", label: "H5" },
      { value: "heading6", label: "H6" },
      { value: "quote", label: t("Quote") },
      { value: "code", label: t("Code block") },
      { value: "ul", label: t("Bulleted list") },
      { value: "ol", label: t("Numbered list") },
      { value: "table", label: t("Table") },
      { value: "hr", label: t("Divider") }
    ]);
    blockSelect.setAttribute("aria-label", t("Paragraph"));
    keepSelection(blockSelect, (value) => {
      editor.setBlockType(value);
    });
    const format = group("nce-toolbar__group--format");
    button(format, "bold", "bold", "bold", t("Bold"));
    button(format, "italic", "italic", "italic", t("Italic"));
    button(format, "underline", "underline", "underline", t("Underline"));
    button(format, "strike", "strike", "strike", t("Strikethrough"));
    button(format, "code", "code", "code", t("Inline code"));
    button(format, "link", "link", "link", t("Link"));
    button(format, "image", "image", "image", t("Image"));
    button(format, "unlink", "unlink", "unlink", t("Remove link"));
    const more = group("nce-toolbar__group--more");
    const moreButton = document.createElement("button");
    moreButton.type = "button";
    moreButton.className = "nce-tool";
    moreButton.setAttribute("title", t("Clear formatting"));
    moreButton.setAttribute("aria-label", t("Clear formatting"));
    moreButton.appendChild(icon("more"));
    more.appendChild(moreButton);
    const menu = document.createElement("div");
    menu.className = "nce-menu";
    menu.hidden = true;
    const menuItems = [
      ["sub", t("Subscript")],
      ["sup", t("Superscript")],
      ["mark", t("Highlight")],
      ["clear", t("Clear formatting")]
    ];
    for (const [command, labelText] of menuItems) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "nce-menu__item";
      item.textContent = labelText;
      item.addEventListener("mousedown", (event) => {
        event.preventDefault();
        editor.rememberRange();
      });
      item.addEventListener("click", () => {
        menu.hidden = true;
        run(command);
      });
      menu.appendChild(item);
    }
    more.appendChild(menu);
    moreButton.addEventListener("mousedown", (event) => {
      event.preventDefault();
      editor.rememberRange();
    });
    moreButton.addEventListener("click", () => {
      menu.hidden = !menu.hidden;
    });
    element.addEventListener("focusout", (event) => {
      if (!more.contains(event.relatedTarget)) {
        menu.hidden = true;
      }
    });
    const tableGroup = group("nce-toolbar__group--table");
    tableGroup.hidden = true;
    button(tableGroup, "add-row", "rowAdd", "table-add-row", t("Add row"));
    button(tableGroup, "delete-row", "rowDelete", "table-delete-row", t("Delete row"));
    button(tableGroup, "add-column", "columnAdd", "table-add-column", t("Add column"));
    button(tableGroup, "delete-column", "columnDelete", "table-delete-column", t("Delete column"));
    button(tableGroup, "align", "align", "table-align", t("Alignment"));
    button(tableGroup, "delete-table", "hr", "table-delete", t("Delete table"));
    const codeGroup = group("nce-toolbar__group--code");
    codeGroup.hidden = true;
    const languageSelect = select(codeGroup, "nce-select nce-language-select", LANGUAGES.map((value) => ({
      value,
      label: value === "" ? t("Plain text") : value
    })));
    languageSelect.setAttribute("aria-label", t("Language"));
    keepSelection(languageSelect, (value) => {
      editor.setCodeLanguage(value);
    });
    const historyGroup = group("nce-toolbar__group--history");
    button(historyGroup, "undo", "undo", "undo", t("Undo"));
    button(historyGroup, "redo", "redo", "redo", t("Redo"));
    function run(command) {
      switch (command) {
        case "bold":
        case "italic":
        case "underline":
        case "strike":
        case "code":
        case "mark":
        case "sub":
        case "sup":
        case "clear":
          editor.exec(command);
          break;
        case "link": {
          const node = document.getSelection()?.anchorNode;
          const existing = node ? closestElement(node, "[data-nce-target], [data-nce-url]") : null;
          dialogs.showLink(existing);
          break;
        }
        case "unlink": {
          const node = document.getSelection()?.anchorNode;
          const existing = node ? closestElement(node, "[data-nce-target], [data-nce-url]") : null;
          if (existing) {
            editor.removeLink(existing);
          }
          break;
        }
        case "image":
          dialogs.showImage(null);
          break;
        case "undo":
          editor.undo();
          break;
        case "redo":
          editor.redo();
          break;
        case "table-add-row":
        case "table-delete-row":
        case "table-add-column":
        case "table-delete-column":
        case "table-align":
        case "table-delete":
          editor.tableCommand(command.replace("table-", ""));
          break;
        default:
          break;
      }
      updateContext();
    }
    function updateContext() {
      const context = editor.getContext();
      const undo = buttons.get("undo");
      const redo = buttons.get("redo");
      if (undo) {
        undo.disabled = editor.historyIndex <= 0;
      }
      if (redo) {
        redo.disabled = editor.historyIndex >= editor.history.length - 1;
      }
      if (context.type === "heading") {
        blockSelect.value = "heading" + Math.min(6, Math.max(2, context.level || 2));
      } else if (context.type === "list") {
        blockSelect.value = context.inList ? "ul" : "ul";
      } else if (["paragraph", "quote", "code", "table", "hr"].includes(context.type)) {
        blockSelect.value = context.type;
      } else {
        blockSelect.value = "paragraph";
      }
      for (const [name, state] of Object.entries(context.marks)) {
        const control = buttons.get(name);
        if (control) {
          control.classList.toggle("is-active", Boolean(state));
        }
      }
      const linkButton = buttons.get("link");
      if (linkButton) {
        linkButton.classList.toggle("is-active", context.inLink);
      }
      tableGroup.hidden = !context.inTable;
      codeGroup.hidden = !context.inCode;
      if (context.inCode) {
        languageSelect.value = context.language || "";
      }
    }
    return {
      element,
      updateContext,
      openLinkDialog: (link) => dialogs.showLink(link),
      openImageDialog: (image) => dialogs.showImage(image),
      openDirectiveDialog: (item) => dialogs.showDirective(item)
    };
  }

  // packages/editor/src/editor.js
  var nextId = 1;
  var MODE_KEY = "nomencode-editor-mode";
  function blankItem(raw) {
    return { id: nextId++, type: "blank", raw, hadNewline: raw.endsWith("\n"), start: 0, end: 0 };
  }
  function assignIds(items) {
    return items.map((item) => ({ ...item, id: nextId++ }));
  }
  function itemSource(item, raw) {
    const bare = String(raw ?? "").replace(/\n+$/, "");
    return bare + (item.hadNewline === false ? "" : "\n");
  }
  var NomenCodeEditor = class {
    constructor(textarea, options = {}) {
      this.textarea = textarea;
      this.options = options;
      this.t = typeof options.t === "function" ? options.t : (key) => key;
      this.items = assignIds(parseDocument(textarea.value || "").items);
      this.ensureEditable();
      this.wrappers = /* @__PURE__ */ new Map();
      this.history = [];
      this.historyIndex = 0;
      this.composing = false;
      this.sourceMode = false;
      this.dirty = false;
      this.submitting = false;
      this.initialSource = textarea.value || "";
      this.pending = /* @__PURE__ */ new Set();
      this.pendingRange = null;
      this.commitPending = debounce(() => this.flushPending(), 250);
      this.highlightPending = debounce(() => this.highlightActiveCode(), 350);
      this.build();
    }
    build() {
      const doc = this.textarea.ownerDocument;
      this.container = doc.createElement("div");
      this.container.className = "nce";
      this.container.setAttribute("data-nce-root", "");
      if (this.options.className) {
        this.container.className += " " + this.options.className;
      }
      this.modeTabs = {};
      this.modeBar = doc.createElement("div");
      this.modeBar.className = "nce-modes";
      this.modeBar.setAttribute("role", "tablist");
      this.modeBar.appendChild(this.modeTab("visual", this.t("Visual editor")));
      this.modeBar.appendChild(this.modeTab("source", this.t("Edit source")));
      this.toolbar = createToolbar(this);
      this.surface = doc.createElement("div");
      this.surface.className = "nce-surface";
      this.surface.setAttribute("role", "textbox");
      this.surface.setAttribute("aria-multiline", "true");
      this.sourceEditor = doc.createElement("textarea");
      this.sourceEditor.className = "nce-source-editor";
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
      this.onCompositionStart = () => {
        this.composing = true;
      };
      this.onCompositionEnd = () => {
        this.composing = false;
        this.commitActive();
      };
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
        event.returnValue = "";
      };
      this.surface.addEventListener("keydown", this.onKeyDown);
      this.surface.addEventListener("input", this.onInput);
      this.surface.addEventListener("paste", this.onPaste);
      this.surface.addEventListener("click", this.onClick);
      this.surface.addEventListener("compositionstart", this.onCompositionStart);
      this.surface.addEventListener("compositionend", this.onCompositionEnd);
      this.surface.addEventListener("blur", this.onBlur, true);
      this.sourceEditor.addEventListener("input", () => {
        this.dirty = this.sourceEditor.value !== this.initialSource;
        this.emitChange();
      });
      document.addEventListener("selectionchange", this.onSelectionChange);
      const form = this.textarea.closest("form");
      if (form) {
        form.addEventListener("submit", this.onSubmit);
      }
      window.addEventListener("beforeunload", this.onBeforeUnload);
      this.render();
      if (this.options.startSource === true || this.storedMode() === "source") {
        this.toggleSource({ focus: false });
      } else {
        this.updateModeBar();
      }
    }
    modeTab(mode, label) {
      const button = this.textarea.ownerDocument.createElement("button");
      button.type = "button";
      button.className = "nce-mode";
      button.setAttribute("role", "tab");
      button.textContent = label;
      button.addEventListener("click", () => {
        if (mode === "source" !== this.sourceMode) {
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
        return value === "source" || value === "visual" ? value : null;
      } catch (error) {
        return null;
      }
    }
    storeMode() {
      try {
        this.modeStorage()?.setItem(MODE_KEY, this.sourceMode ? "source" : "visual");
      } catch (error) {
      }
    }
    updateModeBar() {
      this.container.dataset.mode = this.sourceMode ? "source" : "visual";
      for (const [mode, tab] of Object.entries(this.modeTabs)) {
        const selected = mode === "source" === this.sourceMode;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
      }
    }
    destroy() {
      document.removeEventListener("selectionchange", this.onSelectionChange);
      window.removeEventListener("beforeunload", this.onBeforeUnload);
      const form = this.textarea.closest("form");
      if (form) {
        form.removeEventListener("submit", this.onSubmit);
      }
      this.container.remove();
      this.textarea.hidden = false;
    }
    emitChange() {
      this.container.dispatchEvent(new CustomEvent("nce:change", {
        bubbles: true,
        detail: { source: this.sourceMode ? this.sourceEditor.value : this.source() }
      }));
    }
    ensureEditable() {
      const hasEditable = this.blocks().some((item) => ["paragraph", "heading", "list", "quote", "code", "table", "html", "rawhtml"].includes(item.type));
      if (hasEditable) {
        return;
      }
      const last = this.items[this.items.length - 1];
      if (!last || last.type !== "blank") {
        this.items.push(blankItem("\n"));
      }
      this.items.push({
        id: nextId++,
        type: "paragraph",
        raw: "",
        hadNewline: false,
        start: 0,
        end: 0
      });
    }
    blocks() {
      return this.items.filter((item) => item.type !== "blank");
    }
    item(id) {
      return this.items.find((item) => item.id === Number(id)) ?? null;
    }
    source() {
      return this.items.map((item) => item.raw).join("");
    }
    getSource() {
      if (this.sourceMode) {
        return this.sourceEditor.value;
      }
      this.commitAll();
      return this.source();
    }
    setSource(source, { render = true, keepInitial = false } = {}) {
      this.items = assignIds(parseDocument(String(source ?? "")).items);
      this.ensureEditable();
      if (!keepInitial) {
        this.initialSource = String(source ?? "");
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
      this.surface.textContent = "";
      this.wrappers.clear();
      for (const item of this.items) {
        if (item.type === "blank") {
          continue;
        }
        const wrapper = renderBlock(item, doc, this.options);
        this.surface.appendChild(wrapper);
        this.wrappers.set(item.id, wrapper);
      }
      if (this.surface.children.length === 0) {
        const empty = blankItem("");
        empty.type = "paragraph";
        empty.raw = "";
        empty.hadNewline = false;
        this.items = [empty];
        this.render();
        return;
      }
      this.surface.scrollTop = scrollTop;
      this.syncTextarea();
      for (const wrapper of this.wrappers.values()) {
        const code = wrapper.querySelector("pre.nce-code code");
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
      const type = wrapper.getAttribute("data-nce-type");
      if (type === "paragraph" || type === "heading") {
        return wrapper.querySelector(".nce-text");
      }
      if (type === "list") {
        return wrapper.querySelector(".nce-lists");
      }
      if (type === "quote") {
        return wrapper.querySelector("blockquote");
      }
      if (type === "code") {
        return wrapper.querySelector("code");
      }
      if (type === "table") {
        return wrapper.querySelector(".nce-table");
      }
      if (type === "html" || type === "rawhtml") {
        return wrapper.querySelector(".nce-html-source");
      }
      return null;
    }
    commitBlock(wrapper) {
      if (!wrapper) {
        return;
      }
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item || item.type === "directive" || item.type === "hr") {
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
      const parsed = parseDocument(item.raw).items.find((entry) => entry.type !== "blank");
      if (parsed) {
        for (const key of ["body", "text", "lang", "entries", "level", "name", "args", "tag"]) {
          if (parsed[key] !== void 0) {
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
    focusBlock(id, where = "start", force = false) {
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
      if (where === "end") {
        placeCaretAtEnd(target);
      } else if (typeof where === "number") {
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
        const command = { b: "bold", i: "italic", u: "underline", k: "link" }[key.toLowerCase()];
        if (command) {
          event.preventDefault();
          if (command === "link") {
            this.openLinkDialog();
          } else {
            this.exec(command);
          }
          return;
        }
        if (key.toLowerCase() === "s") {
          const form = this.textarea.closest("form");
          if (form) {
            event.preventDefault();
            this.syncTextarea();
            form.requestSubmit();
          }
          return;
        }
      }
      if (meta && event.shiftKey && key.toLowerCase() === "x") {
        event.preventDefault();
        this.exec("strike");
        return;
      }
      if (meta && event.altKey && /^[0-6]$/.test(key)) {
        event.preventDefault();
        this.setBlockType(key === "0" ? "paragraph" : "heading" + Math.max(2, Number(key)));
        return;
      }
      if (meta && event.shiftKey && (key === "7" || key === "8" || key === "9")) {
        event.preventDefault();
        this.setBlockType(key === "7" ? "ol" : key === "8" ? "ul" : "quote");
        return;
      }
      const wrapper = closestBlock(event.target);
      if (!wrapper) {
        return;
      }
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (key === "Tab") {
        event.preventDefault();
        if (closestCell(event.target)) {
          this.moveCell(event.shiftKey ? -1 : 1);
          return;
        }
        if (closestElement(event.target, "li")) {
          this.indentItem(event.shiftKey ? -1 : 1);
          return;
        }
        this.insertText(event.shiftKey ? "" : "  ");
        return;
      }
      if (key === "Enter") {
        if (event.shiftKey) {
          event.preventDefault();
          document.execCommand("insertLineBreak");
          this.commitPending();
          return;
        }
        if (closestCell(event.target)) {
          event.preventDefault();
          this.moveCell(1);
          return;
        }
        if (closestElement(event.target, "pre.nce-code")) {
          event.preventDefault();
          this.insertText("\n");
          this.commitPending();
          return;
        }
        event.preventDefault();
        if (closestElement(event.target, "li")) {
          this.splitListItem();
        } else if (closestElement(event.target, ".nce-directive, .nce-html-source")) {
          this.commitPending();
        } else {
          this.splitTextBlock();
        }
        return;
      }
      if (key === "Backspace") {
        if (this.handleBackspace(event)) {
          return;
        }
        return;
      }
      if (key === "Delete") {
        if (this.handleDeleteForward(event)) {
          return;
        }
        return;
      }
      if (key === "ArrowUp" || key === "ArrowDown") {
        if (this.handleArrow(event)) {
          return;
        }
      }
      if (key === "Escape") {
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
      const total = (root.textContent ?? "").length;
      return textOffset(root, range.startContainer, range.startOffset) >= total;
    }
    handleBackspace(event) {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) {
        return false;
      }
      if (closestCell(event.target) || closestElement(event.target, "pre.nce-code")) {
        return false;
      }
      const wrapper = closestBlock(event.target);
      if (!wrapper) {
        return false;
      }
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return false;
      }
      const root = closestElement(event.target, ".nce-text, li");
      if (!root || !this.caretAtStart(root)) {
        return false;
      }
      if (item.type === "list") {
        event.preventDefault();
        this.handleListBackspace(root);
        return true;
      }
      if (item.type === "heading") {
        event.preventDefault();
        this.setBlockType("paragraph");
        return true;
      }
      if (item.type === "quote") {
        event.preventDefault();
        const previous = this.previousTextBlock(item.id);
        const text = domToSource(root);
        if (previous) {
          this.mergeBlocks(previous, item, text);
        } else {
          this.setBlockType("paragraph");
        }
        return true;
      }
      if (item.type === "paragraph") {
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
      if (closestCell(event.target) || closestElement(event.target, "pre.nce-code")) {
        return false;
      }
      const wrapper = closestBlock(event.target);
      if (!wrapper) {
        return false;
      }
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item || !["paragraph", "heading", "quote"].includes(item.type)) {
        return false;
      }
      const root = closestElement(event.target, ".nce-text");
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
      item.type = "paragraph";
      item.raw = itemSource(item, (currentRoot ? domToSource(currentRoot) : "") + (nextRoot ? domToSource(nextRoot) : ""));
      this.removeItem(next.id);
      this.render();
      this.focusBlock(item.id, "end", true);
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
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return false;
      }
      const root = closestElement(event.target, ".nce-text, li, code, .nce-html-source");
      if (!root) {
        return false;
      }
      const blocks = this.blocks();
      const index = blocks.findIndex((entry) => entry.id === item.id);
      if (event.key === "ArrowUp" && this.caretAtStart(root)) {
        const previous = index > 0 ? blocks[index - 1] : null;
        if (previous) {
          event.preventDefault();
          this.focusBlock(previous.id, "end");
          return true;
        }
      }
      if (event.key === "ArrowDown" && this.caretAtEnd(root)) {
        const next = index >= 0 && index + 1 < blocks.length ? blocks[index + 1] : null;
        if (next) {
          event.preventDefault();
          this.focusBlock(next.id, "start");
          return true;
        }
      }
      return false;
    }
    handleListBackspace(root) {
      this.pushHistory();
      const list2 = closestElement(root, "ul, ol");
      if (!list2) {
        return;
      }
      const wrapper = closestBlock(list2);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      const entries = this.listEntries(list2);
      const li = closestElement(root, "li");
      const index = Array.from(list2.querySelectorAll("li")).indexOf(li);
      if (index === -1) {
        return;
      }
      const entry = entries[index];
      if (!entry) {
        return;
      }
      if (entry.text === "" && entries.length > 1) {
        entries.splice(index, 1);
        this.replaceList(item, entries);
        this.render();
        this.focusBlock(item.id, index > 0 ? "end" : "start");
        return;
      }
      if (entry.depth > 1) {
        entry.depth--;
        this.replaceList(item, entries);
        this.render();
        this.focusBlock(item.id, "start");
        return;
      }
      entries.splice(index, 1);
      const paragraphText = entry.text;
      if (entries.length === 0) {
        item.type = "paragraph";
        item.raw = itemSource(item, paragraphText);
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      this.replaceList(item, entries);
      const listIndex = this.items.indexOf(item);
      const newItem = {
        id: nextId++,
        type: "paragraph",
        raw: itemSource({ hadNewline: true }, paragraphText),
        hadNewline: true,
        start: 0,
        end: 0
      };
      this.items.splice(listIndex, 0, newItem, blankItem("\n"));
      this.render();
      this.focusBlock(newItem.id, "end");
    }
    listEntries(list2) {
      const entries = [];
      const walk = (element, depth) => {
        for (const li of element.children) {
          if (li.tagName !== "LI") {
            continue;
          }
          const clone = li.cloneNode(true);
          clone.querySelectorAll("ul, ol").forEach((nested) => nested.remove());
          entries.push({ depth, ordered: element.tagName === "OL", text: domToSource(clone).trim() });
          for (const nested of li.children) {
            if (nested.tagName === "UL" || nested.tagName === "OL") {
              walk(nested, depth + 1);
            }
          }
        }
      };
      walk(list2, 1);
      return entries;
    }
    replaceList(item, entries) {
      item.entries = entries;
      item.type = "list";
      item.raw = itemSource(item, "::* placeholder");
    }
    splitListItem() {
      this.pushHistory();
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return;
      }
      const range = selection.getRangeAt(0);
      const li = closestElement(range.startContainer, "li");
      const list2 = closestElement(range.startContainer, "ul, ol");
      if (!li || !list2) {
        return;
      }
      const wrapper = closestBlock(li);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return;
      }
      const entries = this.listEntries(list2);
      const index = Array.from(list2.querySelectorAll("li")).indexOf(li);
      const entry = entries[index];
      if (!entry) {
        return;
      }
      const nested = Array.from(li.children).find((child) => child.tagName === "UL" || child.tagName === "OL");
      const endOffset = nested ? Array.prototype.indexOf.call(li.childNodes, nested) : li.childNodes.length;
      const headRange = document.createRange();
      headRange.setStart(li, 0);
      headRange.setEnd(range.startContainer, range.startOffset);
      const tailRange = document.createRange();
      tailRange.setStart(range.startContainer, range.startOffset);
      tailRange.setEnd(li, endOffset);
      const head = rangeSource(headRange);
      const tail = rangeSource(tailRange);
      if (head === "" && tail === "") {
        if (entry.depth > 1) {
          entry.depth--;
        } else {
          entries.splice(index, 1);
          if (entries.length === 0) {
            item.type = "paragraph";
            item.raw = itemSource(item, "");
            this.render();
            this.focusBlock(item.id, "start");
            return;
          }
          this.replaceList(item, entries);
          const listIndex = this.items.indexOf(item);
          const paragraph = {
            id: nextId++,
            type: "paragraph",
            raw: itemSource({ hadNewline: true }, ""),
            hadNewline: true,
            start: 0,
            end: 0
          };
          this.items.splice(listIndex + 1, 0, blankItem("\n"), paragraph);
          this.render();
          this.focusBlock(paragraph.id, "start");
          return;
        }
        this.replaceList(item, entries);
        this.render();
        this.focusBlock(item.id, "start");
        return;
      }
      entry.text = head;
      entries.splice(index + 1, 0, { depth: entry.depth, ordered: entry.ordered, text: tail });
      this.replaceList(item, entries);
      this.render();
      this.focusBlock(item.id, "start");
    }
    splitTextBlock() {
      this.pushHistory();
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return;
      }
      const range = selection.getRangeAt(0);
      const root = closestElement(range.startContainer, ".nce-text");
      if (!root) {
        return;
      }
      const wrapper = closestBlock(root);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return;
      }
      if (item.type === "quote") {
        const fragment = range.extractContents();
        const paragraph = document.createElement("p");
        paragraph.className = "nce-text";
        paragraph.setAttribute("contenteditable", "true");
        paragraph.appendChild(fragment);
        if (paragraph.textContent === "" && !paragraph.querySelector("img, br")) {
          paragraph.appendChild(document.createElement("br"));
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
        type: "paragraph",
        raw: itemSource({ hadNewline: true }, tail),
        hadNewline: true,
        start: 0,
        end: 0
      };
      item.raw = itemSource(item, head);
      item.type = item.type === "heading" ? "paragraph" : item.type;
      const index = this.items.indexOf(item);
      const nextItem = this.items[index + 1];
      const inserts = [];
      if (nextItem && nextItem.type !== "blank") {
        inserts.push(blankItem("\n"));
      }
      inserts.push(newItem);
      this.items.splice(index + 1, 0, ...inserts);
      this.render();
      this.focusBlock(newItem.id, "start", true);
    }
    previousTextBlock(id) {
      const blocks = this.blocks();
      const index = blocks.findIndex((item) => item.id === Number(id));
      for (let cursor = index - 1; cursor >= 0; cursor--) {
        if (["paragraph", "heading", "quote"].includes(blocks[cursor].type)) {
          return blocks[cursor];
        }
      }
      return null;
    }
    nextTextBlock(id) {
      const blocks = this.blocks();
      const index = blocks.findIndex((item) => item.id === Number(id));
      for (let cursor = index + 1; cursor < blocks.length; cursor++) {
        if (["paragraph", "heading", "quote"].includes(blocks[cursor].type)) {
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
      const previousText = previousRoot ? domToSource(previousRoot) : "";
      const mergedText = previousText + currentText;
      previous.raw = itemSource(previous, mergedText);
      if (previous.type === "heading") {
        previous.type = "paragraph";
      }
      this.removeItem(current.id);
      this.render();
      this.focusBlock(previous.id, "end", true);
    }
    removeItem(id) {
      const index = this.items.findIndex((item) => item.id === Number(id));
      if (index === -1) {
        return;
      }
      this.items.splice(index, 1);
      if (this.items[index] && this.items[index].type === "blank") {
        this.items.splice(index, 1);
      } else if (this.items[index - 1] && this.items[index - 1].type === "blank") {
        this.items.splice(index - 1, 1);
      }
    }
    removeBlock(id) {
      this.removeItem(id);
    }
    insertBlockAfter(id, raw, type = "paragraph") {
      const index = this.items.findIndex((item) => item.id === Number(id));
      if (index === -1) {
        return null;
      }
      const parsed = assignIds(parseDocument(raw).items).filter((item) => item.type !== "blank");
      const block = parsed[0] ?? {
        id: nextId++,
        type,
        raw: itemSource({ hadNewline: true }, raw),
        hadNewline: true,
        start: 0,
        end: 0
      };
      const next = this.items[index + 1];
      const inserts = next && next.type !== "blank" ? [blankItem("\n"), block] : [block];
      this.items.splice(index + 1, 0, ...inserts);
      return block;
    }
    insertText(text) {
      document.execCommand("insertText", false, text);
      this.commitPending();
    }
    exec(command) {
      const map = { bold: "bold", italic: "italic", underline: "underline", strike: "strikeThrough" };
      if (map[command]) {
        document.execCommand(map[command], false);
      } else if (command === "code") {
        this.wrapSelection("code");
      } else if (command === "mark") {
        this.wrapSelection("mark");
      } else if (command === "sub") {
        this.wrapSelection("sub");
      } else if (command === "sup") {
        this.wrapSelection("sup");
      } else if (command === "clear") {
        document.execCommand("removeFormat");
        this.unwrapSelection(["span"]);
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
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return;
      }
      const root = this.editableRoot(wrapper) ?? closestElement(document.getSelection()?.anchorNode, ".nce-text, li");
      let text = "";
      if (item.type === "list" && root) {
        const li = root.querySelector("li");
        if (li) {
          const clone = li.cloneNode(true);
          clone.querySelectorAll("ul, ol").forEach((nested) => nested.remove());
          text = domToSource(clone).trim();
        }
      } else if (item.type === "table" && root) {
        const cell = root.querySelector("th, td");
        text = cell ? domToSource(cell).trim() : "";
      } else if (item.type === "quote" && root) {
        const paragraph = root.querySelector("p");
        text = paragraph ? domToSource(paragraph).trim() : "";
      } else if (root) {
        text = domToSource(root).trim();
      }
      this.pushHistory();
      if (type === "paragraph" || type.startsWith("heading")) {
        item.type = type === "paragraph" ? "paragraph" : "heading";
        item.level = type === "paragraph" ? void 0 : Math.min(6, Math.max(2, Number(type.replace("heading", "")) || 2));
        item.raw = itemSource(item, text);
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      if (type === "ul" || type === "ol") {
        item.type = "list";
        item.entries = [{ depth: 1, ordered: type === "ol", text }];
        item.raw = itemSource(item, "::" + (type === "ol" ? "#" : "*") + " " + text);
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      if (type === "quote") {
        item.type = "quote";
        item.body = text;
        item.raw = itemSource(item, text === "" ? "::> " : "::> " + text);
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      if (type === "code") {
        item.type = "code";
        item.lang = "";
        item.body = text;
        item.raw = itemSource(item, "::code\n" + text + "\n::end");
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      if (type === "table") {
        item.type = "table";
        const cells = text === "" ? ["", ""] : [text, ""];
        item.body = "| " + cells.join(" | ") + " |\n| --- | --- |\n|  |  |";
        item.raw = itemSource(item, "::table\n" + item.body + "\n::end");
        this.render();
        this.focusBlock(item.id, "end");
        return;
      }
      if (type === "hr") {
        item.type = "hr";
        item.raw = itemSource(item, "::---");
        this.render();
      }
    }
    indentItem(delta) {
      this.pushHistory();
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return;
      }
      const li = closestElement(selection.getRangeAt(0).startContainer, "li");
      const list2 = closestElement(li, "ul, ol");
      if (!li || !list2) {
        return;
      }
      const wrapper = closestBlock(li);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      const entries = this.listEntries(list2);
      const index = Array.from(list2.querySelectorAll("li")).indexOf(li);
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
      this.focusBlock(item.id, "start");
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
      const table = cell.closest("table");
      const cells = Array.from(table.querySelectorAll("th, td"));
      const index = cells.indexOf(cell);
      const next = cells[index + delta];
      if (next) {
        next.focus();
        placeCaretAtEnd(next);
        return;
      }
      if (delta > 0) {
        this.tableCommand("add-row");
      }
    }
    tableCommand(command, value) {
      const selection = document.getSelection();
      const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
      const cell = closestCell(node);
      if (!cell) {
        return;
      }
      const table = cell.closest("table");
      const row = cell.closest("tr");
      const wrapper = closestBlock(table);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      if (!item) {
        return;
      }
      this.pushHistory();
      const cells = Array.from(row.children);
      const column = cells.indexOf(cell);
      if (command === "add-row") {
        const newRow = document.createElement("tr");
        const sourceRow = row.parentElement.tagName === "THEAD" ? table.querySelector("tbody tr") ?? row : row;
        const width = table.querySelector("thead th") ? table.querySelectorAll("thead th").length : cells.length;
        for (let index = 0; index < width; index++) {
          const td = document.createElement("td");
          td.setAttribute("contenteditable", "true");
          td.appendChild(document.createElement("br"));
          newRow.appendChild(td);
        }
        if (row.parentElement.tagName === "THEAD") {
          table.querySelector("tbody").insertBefore(newRow, table.querySelector("tbody").firstChild);
        } else {
          row.parentElement.insertBefore(newRow, row.nextSibling);
        }
        const targetCell = newRow.children[Math.min(column, newRow.children.length - 1)];
        const focusIndex = Array.from(table.querySelectorAll("th, td")).indexOf(targetCell);
        this.commitBlock(wrapper);
        this.render();
        this.focusCell(item.id, focusIndex);
        return;
      }
      if (command === "delete-row") {
        if (table.querySelectorAll("tr").length <= 2) {
          this.setBlockType("paragraph");
          return;
        }
        row.remove();
        this.commitBlock(wrapper);
        this.render();
        this.focusCell(item.id, Math.max(0, column));
        return;
      }
      if (command === "add-column") {
        const width = table.querySelectorAll("thead th").length || cells.length;
        for (const tr of table.querySelectorAll("tr")) {
          const reference = tr.children[Math.min(column, tr.children.length - 1)];
          const created = document.createElement(reference?.tagName === "TH" ? "th" : "td");
          created.setAttribute("contenteditable", "true");
          created.appendChild(document.createElement("br"));
          tr.insertBefore(created, reference ? reference.nextSibling : null);
        }
        const target = Array.from(table.querySelectorAll("tr")).map((tr) => tr.children[column + 1]).filter(Boolean);
        const focusIndex = target.length > 0 ? Array.from(table.querySelectorAll("th, td")).indexOf(target[0]) : 0;
        this.commitBlock(wrapper);
        this.render();
        this.focusCell(item.id, focusIndex + (table.querySelector("thead th") ? 0 : 0));
        return;
      }
      if (command === "delete-column") {
        const width = row.children.length;
        if (width <= 2) {
          this.setBlockType("paragraph");
          return;
        }
        for (const tr of table.querySelectorAll("tr")) {
          if (tr.children[column]) {
            tr.children[column].remove();
          }
        }
        this.commitBlock(wrapper);
        this.render();
        this.focusCell(item.id, Math.max(0, column - 1));
        return;
      }
      if (command === "delete-table") {
        this.setBlockType("paragraph");
        return;
      }
      if (command === "align") {
        const current = cell.getAttribute("data-nce-align") ?? "";
        const next = current === "" ? "left" : current === "left" ? "center" : current === "center" ? "right" : "";
        for (const tr of table.querySelectorAll("tr")) {
          const target = tr.children[column];
          if (!target) {
            continue;
          }
          if (next === "") {
            target.removeAttribute("data-nce-align");
            target.style.textAlign = "";
          } else {
            target.setAttribute("data-nce-align", next);
            target.style.textAlign = next;
          }
        }
        this.commitBlock(wrapper);
        this.render();
        this.focusCell(item.id, Array.from(table.querySelectorAll("th, td")).indexOf(cell));
        return;
      }
      if (command === "language") {
        return;
      }
    }
    focusCell(id, index) {
      const wrapper = this.wrapper(id);
      const cells = wrapper ? wrapper.querySelectorAll("th, td") : [];
      const cell = cells[Math.max(0, Math.min(index, cells.length - 1))];
      if (cell) {
        cell.focus();
        placeCaretAtEnd(cell);
        cell.scrollIntoView({ block: "nearest" });
      }
    }
    setCodeLanguage(lang) {
      this.pushHistory();
      const wrapper = this.activeWrapper();
      if (!wrapper) {
        return;
      }
      const code = wrapper.querySelector("code");
      if (!code) {
        return;
      }
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      item.lang = lang;
      if (lang === "") {
        code.removeAttribute("data-nce-lang");
      } else {
        code.setAttribute("data-nce-lang", lang);
      }
      this.commitBlock(wrapper);
      this.highlightCode(code);
    }
    highlightCode(code) {
      if (!code || this.composing) {
        return;
      }
      const lang = code.getAttribute("data-nce-lang") ?? "";
      const text = code.textContent ?? "";
      if (text === "") {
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
      const code = wrapper ? wrapper.querySelector("code") : null;
      if (code && !this.composing) {
        this.highlightCode(code);
      }
    }
    handlePaste(event) {
      const selection = document.getSelection();
      const node = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startContainer : null;
      const inCode = closestElement(node, "pre.nce-code");
      const inCell = closestCell(node);
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (text === "") {
        return;
      }
      if (inCode || inCell) {
        event.preventDefault();
        document.execCommand("insertText", false, inCell ? text.replace(/\n+/g, " ") : text);
        this.commitPending();
        return;
      }
      if (!text.includes("\n")) {
        return;
      }
      event.preventDefault();
      const wrapper = closestBlock(node);
      if (!wrapper) {
        return;
      }
      this.pushHistory();
      this.commitBlock(wrapper);
      const item = this.item(wrapper.getAttribute("data-nce-block"));
      const root = closestElement(node, ".nce-text");
      const range = selection.getRangeAt(0);
      const tail = root ? rangeSource(endRange(range, root)) : "";
      const head = root ? rangeSource(startRange(range, root)) : "";
      item.raw = itemSource(item, head);
      const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
      const newItems = [];
      for (const line of lines) {
        newItems.push({
          id: nextId++,
          type: "paragraph",
          raw: itemSource({ hadNewline: true }, line),
          hadNewline: true,
          start: 0,
          end: 0
        });
      }
      if (tail !== "") {
        newItems.push({
          id: nextId++,
          type: "paragraph",
          raw: itemSource({ hadNewline: true }, tail),
          hadNewline: true,
          start: 0,
          end: 0
        });
      }
      const index = this.items.indexOf(item);
      const inserts = [];
      newItems.forEach((entry, position) => {
        inserts.push(entry);
        if (position < newItems.length - 1) {
          inserts.push(blankItem("\n"));
        }
      });
      const next = this.items[index + 1];
      if (next && next.type !== "blank") {
        inserts.push(blankItem("\n"));
      }
      this.items.splice(index + 1, 0, ...inserts);
      this.render();
      const focus = newItems[newItems.length - 1];
      if (focus) {
        this.focusBlock(focus.id, "end", true);
      }
    }
    handleClick(event) {
      const action = event.target.closest("[data-nce-action]");
      if (action && action.getAttribute("data-nce-action") === "edit-directive") {
        event.preventDefault();
        const wrapper = closestBlock(action);
        const item = this.item(wrapper.getAttribute("data-nce-block"));
        this.openDirectiveDialog(item);
        return;
      }
      if (event.target.classList.contains("nce-image")) {
        event.preventDefault();
        this.openImageDialog(event.target);
        return;
      }
      if (event.ctrlKey || event.metaKey) {
        const link = event.target.closest("[data-nce-target], [data-nce-url]");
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
      const type = wrapper?.getAttribute("data-nce-type") ?? "";
      const cell = node ? closestCell(node) : null;
      const code = node ? closestElement(node, "pre.nce-code") : null;
      const link = node ? closestElement(node, "[data-nce-target], [data-nce-url]") : null;
      const item = wrapper ? this.item(wrapper.getAttribute("data-nce-block")) : null;
      let marks = { bold: false, italic: false, underline: false, strike: false };
      try {
        marks = {
          bold: document.queryCommandState("bold"),
          italic: document.queryCommandState("italic"),
          underline: document.queryCommandState("underline"),
          strike: document.queryCommandState("strikeThrough")
        };
      } catch (error) {
        marks = { bold: false, italic: false, underline: false, strike: false };
      }
      return {
        type,
        level: item?.level ?? 0,
        inTable: Boolean(cell),
        inCode: Boolean(code),
        inList: Boolean(node && closestElement(node, "li")),
        inQuote: type === "quote",
        inLink: Boolean(link),
        inImage: Boolean(node && closestElement(node, ".nce-image")),
        language: code?.getAttribute("data-nce-lang") ?? "",
        marks
      };
    }
    toggleSource({ focus = true } = {}) {
      if (!this.sourceMode) {
        this.commitAll();
        this.sourceEditor.value = this.source();
        this.sourceMode = true;
        this.surface.hidden = true;
        this.sourceEditor.hidden = false;
        this.sourceEditor.style.height = Math.max(320, this.surface.offsetHeight) + "px";
        if (focus) {
          this.sourceEditor.focus();
        }
      } else {
        this.setSource(this.sourceEditor.value, { keepInitial: true });
        this.sourceMode = false;
        this.sourceEditor.hidden = true;
        this.surface.hidden = false;
        this.render();
        this.focusBlock(this.blocks()[0]?.id, "start");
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
      const id = active ? Number(active.getAttribute("data-nce-block")) : null;
      this.items = assignIds(parseDocument(source).items);
      this.ensureEditable();
      this.dirty = this.source() !== this.initialSource;
      this.render();
      if (id !== null && this.wrapper(id)) {
        this.focusBlock(id, "start");
      } else {
        const first = this.blocks()[0];
        if (first) {
          this.focusBlock(first.id, "start");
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
      item.args = match[2] ?? "";
      item.raw = itemSource(item, "@" + item.name + (item.args ? "|" + item.args : ""));
      this.render();
    }
    insertLink(target, label, existing = null) {
      const range = this.savedRange();
      if (!range) {
        return;
      }
      this.pushHistory();
      const span = document.createElement("span");
      span.className = "nce-link";
      const internal = !/^[a-z][a-z0-9+.-]*:/i.test(target);
      if (internal) {
        span.setAttribute("data-nce-target", target);
      } else {
        span.className += " nce-link--url";
        span.setAttribute("data-nce-url", target);
      }
      span.setAttribute("contenteditable", "true");
      if (existing) {
        while (existing.firstChild) {
          span.appendChild(existing.firstChild);
        }
        existing.replaceWith(span);
        if (label !== "") {
          span.textContent = label;
        }
      } else if (!range.collapsed) {
        const fragment = range.extractContents();
        span.appendChild(fragment);
        range.insertNode(span);
        if (label !== "" && !fragment.textContent) {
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
      const image = document.createElement("img");
      image.className = "nce-image";
      image.setAttribute("data-nce-src", src);
      image.setAttribute("src", src);
      image.setAttribute("alt", alt);
      image.setAttribute("contenteditable", "false");
      image.setAttribute("draggable", "false");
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
      this.pendingRange = selection && selection.rangeCount > 0 && this.surface.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
    }
    clearRange() {
      this.pendingRange = null;
    }
  };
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
    const temp = document.createElement("div");
    temp.appendChild(fragment);
    return domToSource(temp).trim();
  }

  // packages/editor/src/i18n.js
  var DEFAULT = {
    "Paragraph": "Paragraph",
    "Bold": "Bold",
    "Italic": "Italic",
    "Underline": "Underline",
    "Strikethrough": "Strikethrough",
    "Inline code": "Inline code",
    "Subscript": "Subscript",
    "Superscript": "Superscript",
    "Highlight": "Highlight",
    "Link": "Link",
    "Image": "Image",
    "Remove link": "Remove link",
    "Clear formatting": "Clear formatting",
    "Bulleted list": "Bulleted list",
    "Numbered list": "Numbered list",
    "Quote": "Quote",
    "Code block": "Code block",
    "Table": "Table",
    "Divider": "Divider",
    "Undo": "Undo",
    "Redo": "Redo",
    "Edit source": "Edit source",
    "Visual editor": "Visual editor",
    "Add row": "Add row",
    "Delete row": "Delete row",
    "Add column": "Add column",
    "Delete column": "Delete column",
    "Delete table": "Delete table",
    "Header row": "Header row",
    "Alignment": "Alignment",
    "Language": "Language",
    "Plain text": "Plain text",
    "Directive": "Directive",
    "Edit directive": "Edit directive",
    "Link address": "Link address",
    "Link text": "Link text",
    "Image address": "Image address",
    "Image description": "Image description",
    "Insert": "Insert",
    "Cancel": "Cancel",
    "Find a page": "Find a page"
  };
  function createI18n(dictionary) {
    const table = { ...DEFAULT, ...dictionary ?? {} };
    return function t(key, params) {
      let text = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : key;
      if (params && typeof params === "object") {
        text = text.replace(/\{(\w+)\}/g, (match, name) => Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match);
      }
      return text;
    };
  }

  // packages/editor/src/index.js
  function createEditor(target, options = {}) {
    const t = typeof options.t === "function" ? options.t : createI18n(options.i18n);
    const editor = new NomenCodeEditor(target, { ...options, t });
    target.nceEditor = editor;
    return editor;
  }
  function mountAll(root = document, options = {}) {
    const editors = [];
    for (const node of root.querySelectorAll("textarea[data-nce]")) {
      if (node.nceEditor) {
        continue;
      }
      let config = {};
      try {
        config = JSON.parse(node.getAttribute("data-nce-options") || "{}");
      } catch (error) {
        config = {};
      }
      editors.push(createEditor(node, { ...config, ...options }));
    }
    return editors;
  }
  function autoMount() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => mountAll());
      return;
    }
    mountAll();
  }
  var index_default = {
    createEditor,
    mountAll,
    autoMount,
    NomenCodeEditor
  };
  return __toCommonJS(index_exports);
})();

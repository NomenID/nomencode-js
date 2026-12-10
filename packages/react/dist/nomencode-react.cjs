"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/react/src/index.js
var index_exports = {};
__export(index_exports, {
  NomenCode: () => NomenCode,
  NomenCodeProvider: () => NomenCodeProvider,
  useNomenCode: () => useNomenCode
});
module.exports = __toCommonJS(index_exports);
var import_react = __toESM(require("react"), 1);
var import_nomencode = require("nomencode");
var OptionsContext = (0, import_react.createContext)(null);
var MERGE_KEYS = ["html", "links", "directives", "templates", "tags", "functions", "symbols", "context"];
function mergeOptions(base, local) {
  if (!base) {
    return local ?? {};
  }
  if (!local) {
    return base;
  }
  const merged = { ...base, ...local };
  for (const key of MERGE_KEYS) {
    if (base[key] && local[key] && typeof base[key] === "object" && typeof local[key] === "object") {
      merged[key] = { ...base[key], ...local[key] };
    }
  }
  return merged;
}
function NomenCodeProvider({ options, children }) {
  const value = (0, import_react.useMemo)(() => options ?? {}, [options]);
  return import_react.default.createElement(OptionsContext.Provider, { value }, children);
}
function useNomenCode(source, options) {
  const shared = (0, import_react.useContext)(OptionsContext);
  const merged = (0, import_react.useMemo)(() => mergeOptions(shared, options), [shared, options]);
  const renderer = (0, import_react.useMemo)(() => (0, import_nomencode.createRenderer)(merged), [merged]);
  return (0, import_react.useMemo)(() => renderer.render(source ?? ""), [renderer, source]);
}
function NomenCode({ source, options, as: Tag = "div", className, ...rest }) {
  const html = useNomenCode(source, options);
  delete rest.children;
  delete rest.dangerouslySetInnerHTML;
  return import_react.default.createElement(Tag, {
    ...rest,
    className,
    dangerouslySetInnerHTML: { __html: html }
  });
}

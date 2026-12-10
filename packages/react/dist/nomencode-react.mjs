// packages/react/src/index.js
import React, { createContext, useContext, useMemo } from "react";
import { createRenderer } from "nomencode";
var OptionsContext = createContext(null);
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
  const value = useMemo(() => options ?? {}, [options]);
  return React.createElement(OptionsContext.Provider, { value }, children);
}
function useNomenCode(source, options) {
  const shared = useContext(OptionsContext);
  const merged = useMemo(() => mergeOptions(shared, options), [shared, options]);
  const renderer = useMemo(() => createRenderer(merged), [merged]);
  return useMemo(() => renderer.render(source ?? ""), [renderer, source]);
}
function NomenCode({ source, options, as: Tag = "div", className, ...rest }) {
  const html = useNomenCode(source, options);
  delete rest.children;
  delete rest.dangerouslySetInnerHTML;
  return React.createElement(Tag, {
    ...rest,
    className,
    dangerouslySetInnerHTML: { __html: html }
  });
}
export {
  NomenCode,
  NomenCodeProvider,
  useNomenCode
};

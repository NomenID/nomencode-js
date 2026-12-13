export interface NomenCodeDiagnostic {
  code: string;
  message: string;
  [key: string]: unknown;
}

export interface NomenCodeDirective {
  name: string;
  args: Record<string, string>;
  positional: string[];
  raw: string;
  line: number;
}

export interface NomenCodeRedirect {
  target: string;
  status: 301 | 302;
}

export interface NomenCodeContext {
  [key: string]: unknown;
}

export interface HtmlPolicyOptions {
  enabled?: boolean;
  allowTags?: string[];
  tags?: string[];
  onlyTags?: string[];
  denyTags?: string[];
  dropTags?: string[];
  allowBlockTags?: string[];
  blockTags?: string[];
  denyBlockTags?: string[];
  allowVoidTags?: string[];
  denyVoidTags?: string[];
  allowAttributes?: string[] | Record<string, string[]>;
  onlyAttributes?: string[] | Record<string, string[]>;
  denyAttributes?: string[];
  allowStyles?: string[];
  onlyStyles?: string[];
  denyStyles?: string[];
  allowSchemes?: string[];
  schemes?: string[];
  allowImageSchemes?: string[];
  denySchemes?: string[];
  allowRelative?: boolean;
  allowClasses?: boolean;
  allowInlineStyles?: boolean;
  booleanAttributes?: string[];
  maxBytes?: number;
}

export interface LinksOptions {
  resolve?: (target: string, context: NomenCodeContext) => string | null | undefined;
  plugins?: Record<string, string | true | null> | ((slug: string, context: NomenCodeContext) => string | true | null | undefined);
  pluginHref?: (slug: string, context: NomenCodeContext) => string | null | undefined;
}

export interface DirectivesOptions {
  allow?: string[];
  only?: string[];
  bare?: string[];
  strip?: Record<string, boolean>;
  redirect?: boolean | ((target: string, status: 301 | 302, context: NomenCodeContext) => boolean);
}

export interface TemplatesOptions {
  map?: Record<string, string>;
  resolve?: (name: string, context: NomenCodeContext) => string | null | undefined;
  maxDepth?: number;
}

export type NomenCodeTag = (inner: string, context: NomenCodeContext) => string | { html: string } | null | undefined;
export type NomenCodeFunction = (args: string[], context: NomenCodeContext) => string | { html: string } | null | undefined;

export interface NomenCodeOptions {
  html?: boolean | HtmlPolicyOptions;
  links?: LinksOptions;
  directives?: boolean | DirectivesOptions;
  templates?: false | TemplatesOptions;
  tags?: Record<string, NomenCodeTag>;
  functions?: Record<string, NomenCodeFunction>;
  symbols?: Record<string, string>;
  redirectStatus?: number;
  context?: NomenCodeContext;
  onDiagnostic?: (diagnostic: NomenCodeDiagnostic) => void;
}

export interface ParsedDocument {
  text: string;
  directives: NomenCodeDirective[];
  escaped: Record<string, string>;
  diagnostics: NomenCodeDiagnostic[];
}

export interface RenderedDocument {
  html: string;
  parsed: {
    text: string;
    directives: NomenCodeDirective[];
    escaped: Record<string, string>;
  };
  diagnostics: NomenCodeDiagnostic[];
}

export interface OutlineEntry {
  level: number;
  id: string;
  text: string;
}

export interface Renderer {
  options: NomenCodeOptions;
  policy: NomenCodePolicy | NomenCodePolicyDisabled;
  parse(source: string, context?: NomenCodeContext): ParsedDocument;
  render(source: string, context?: NomenCodeContext): string;
  renderDetailed(source: string, context?: NomenCodeContext): RenderedDocument;
  renderText(source: string, context?: NomenCodeContext): string;
  outline(source: string, context?: NomenCodeContext): OutlineEntry[];
  resolveLink(target: string, context?: NomenCodeContext): string | null;
  redirect(parsed: Pick<ParsedDocument, 'directives'>, defaultStatus?: number): NomenCodeRedirect | null;
}

export function createRenderer(options?: NomenCodeOptions): Renderer;
export function render(source: string, options?: NomenCodeOptions): string;
export function renderDetailed(source: string, options?: NomenCodeOptions): RenderedDocument;
export function renderText(source: string, options?: NomenCodeOptions): string;
export function parse(source: string, options?: NomenCodeOptions): ParsedDocument;
export function outline(source: string, options?: NomenCodeOptions): OutlineEntry[];
export function redirect(parsed: Pick<ParsedDocument, 'directives'>, options?: NomenCodeOptions): NomenCodeRedirect | null;
export function sanitizeHtml(source: string, options?: NomenCodeOptions): string;
export function tag(raw: string, options?: NomenCodeOptions): { name: string; kind: string; html: string } | null;
export function block(line: string, options?: NomenCodeOptions): { tag: string; end: string } | null;

export interface DocumentItem {
  type: string;
  start: number;
  end: number;
  raw: string;
  hadNewline: boolean;
  level?: number;
  text?: string;
  body?: string;
  lang?: string;
  entries?: Array<{ depth: number; ordered: boolean; text: string }>;
  name?: string;
  args?: string;
  tag?: string;
}

export interface ParsedSourceDocument {
  source: string;
  items: DocumentItem[];
}

export function parseDocument(source: string): ParsedSourceDocument;
export function sourceFromItems(items: DocumentItem[]): string;
export function startsBlock(line: string): boolean;
export function rawHtmlBlock(line: string): { tag: string; end: 'line' | 'pre' | 'comment' | 'blank' } | null;

export interface NomenCodePolicy {
  enabled: true;
  tags: Set<string>;
  dropTags: Set<string>;
  voidTags: Set<string>;
  blockTags: Set<string>;
  schemes: Set<string>;
  imageSchemes: Set<string>;
}

export interface NomenCodePolicyDisabled {
  enabled: false;
}

export function normalizePolicy(options?: NomenCodeOptions): NomenCodePolicy | NomenCodePolicyDisabled;
export const defaultPolicy: NomenCodePolicy;

export class TemplateError extends Error {
  code: string;
}

export const languageVersion: string;
export const version: string;

declare const NomenCode: {
  createRenderer: typeof createRenderer;
  render: typeof render;
  renderDetailed: typeof renderDetailed;
  renderText: typeof renderText;
  parse: typeof parse;
  outline: typeof outline;
  redirect: typeof redirect;
  sanitizeHtml: typeof sanitizeHtml;
  languageVersion: string;
  version: string;
};

export default NomenCode;

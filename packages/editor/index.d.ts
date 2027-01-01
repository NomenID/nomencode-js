export interface EditorI18n {
  [key: string]: string;
}

export interface LinkSearchOptions {
  url: string;
  base?: string;
}

export interface EditorOptions {
  i18n?: EditorI18n;
  t?: (key: string, params?: Record<string, string>) => string;
  linkSearch?: LinkSearchOptions;
  className?: string;
  startSource?: boolean;
}

export interface EditorContext {
  type: string;
  level: number;
  inTable: boolean;
  inCode: boolean;
  inList: boolean;
  inQuote: boolean;
  inLink: boolean;
  inImage: boolean;
  language: string;
  marks: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
  };
}

export declare class NomenCodeEditor {
  constructor(target: HTMLTextAreaElement, options?: EditorOptions);
  readonly container: HTMLElement;
  readonly surface: HTMLElement;
  readonly history: string[];
  historyIndex: number;
  getSource(): string;
  setSource(source: string, options?: { render?: boolean; keepInitial?: boolean }): void;
  getContext(): EditorContext;
  focusBlock(id: number, where?: 'start' | 'end' | number, force?: boolean): void;
  exec(command: string): void;
  setBlockType(type: string): void;
  undo(): void;
  redo(): void;
  toggleSource(options?: { focus?: boolean }): void;
  isSourceMode(): boolean;
  destroy(): void;
}

export declare function createEditor(target: HTMLTextAreaElement, options?: EditorOptions): NomenCodeEditor;
export declare function mountAll(root?: ParentNode, options?: EditorOptions): NomenCodeEditor[];
export declare function autoMount(): void;
export declare function createI18n(dictionary?: EditorI18n): (key: string, params?: Record<string, string>) => string;
export declare function highlight(source: string, lang?: string): string;

declare const NomenCodeEditorGlobal: {
  createEditor: typeof createEditor;
  mountAll: typeof mountAll;
  autoMount: typeof autoMount;
  NomenCodeEditor: typeof NomenCodeEditor;
};

export default NomenCodeEditorGlobal;

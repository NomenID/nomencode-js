import type { ElementType, HTMLAttributes, ReactElement, ReactNode } from 'react';
import type { NomenCodeOptions } from 'nomencode';

export interface NomenCodeProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'dangerouslySetInnerHTML'> {
  source: string;
  options?: NomenCodeOptions;
  as?: ElementType;
}

export interface NomenCodeProviderProps {
  options?: NomenCodeOptions;
  children?: ReactNode;
}

export function NomenCode(props: NomenCodeProps): ReactElement;
export function NomenCodeProvider(props: NomenCodeProviderProps): ReactElement;
export function useNomenCode(source: string, options?: NomenCodeOptions): string;

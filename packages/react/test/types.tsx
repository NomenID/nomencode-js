import { NomenCode, NomenCodeProvider, useNomenCode } from 'nomencode-react';
import type { NomenCodeOptions } from 'nomencode';

const options: NomenCodeOptions = {
  html: false,
  templates: false,
  directives: false,
  links: {
    resolve: (target) => (target === 'docs' ? '/docs' : null),
  },
};

export function App({ text }: { text: string }) {
  const html: string = useNomenCode(text, options);

  return (
    <NomenCodeProvider options={options}>
      <NomenCode as="article" source={html} options={options} className="doc" />
    </NomenCodeProvider>
  );
}

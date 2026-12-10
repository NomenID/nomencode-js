import { createRenderer } from 'nomencode';

const nomen = createRenderer({
  links: {
    resolve: (target) => (target === 'docs' ? '/docs' : null),
  },
  templates: {
    map: {
      Note: '::> {{{1}}}',
    },
  },
});

const source = [
  ':: Hello from Node',
  '',
  'A {b}bold{/b} line with a {link:docs|link}.',
  '',
  '{{Note|Templates are configured with a map or a resolver.}}',
].join('\n');

console.log(nomen.render(source));
console.log('---');
console.log(nomen.renderText(source));
console.log('---');
console.log(nomen.outline(source));

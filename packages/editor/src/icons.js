const ICONS = {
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
  align: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
};

export function icon(name, size = 18) {
  const body = ICONS[name] ?? ICONS.more;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = body;
  return svg;
}

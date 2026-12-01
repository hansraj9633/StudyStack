const ALLOWED_TAGS = new Set(['P', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'UL', 'OL', 'LI', 'BR', 'DIV']);

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]*>/g, '');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as Element;
    const tag = el.tagName.toUpperCase();
    const childrenHtml = Array.from(el.childNodes).map(walk).join('');
    if (!ALLOWED_TAGS.has(tag)) {
      return childrenHtml;
    }
    const normalizedTag = tag === 'B' ? 'strong' : tag === 'I' ? 'em' : tag === 'DIV' ? 'p' : tag.toLowerCase();
    if (normalizedTag === 'br') return '<br />';
    return `<${normalizedTag}>${childrenHtml}</${normalizedTag}>`;
  };

  return Array.from(doc.body.childNodes).map(walk).join('');
}

export function stripHtmlToText(rawHtml: string): string {
  if (!rawHtml) return '';
  const spaced = rawHtml.replace(/<\/(p|h1|h2|h3|h4|li|div|ul|ol)>/gi, ' ').replace(/<br\s*\/?>/gi, ' ');
  if (typeof DOMParser === 'undefined') {
    return spaced.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(spaced, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

export function htmlToMarkdown(title: string, rawHtml: string): string {
  if (typeof DOMParser === 'undefined') return `# ${title}\n\n${stripHtmlToText(rawHtml)}`;
  const doc = new DOMParser().parseFromString(sanitizeRichHtml(rawHtml), 'text/html');
  const lines: string[] = [`# ${title}`, ''];

  const renderNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as Element;
    const tag = el.tagName.toUpperCase();
    const inner = Array.from(el.childNodes).map(renderNode).join('');
    if (tag === 'H2' || tag === 'H3') return `\n## ${inner.trim()}\n`;
    if (tag === 'STRONG') return `**${inner}**`;
    if (tag === 'EM') return `*${inner}*`;
    if (tag === 'LI') return `- ${inner.trim()}\n`;
    if (tag === 'UL' || tag === 'OL') return `\n${inner}\n`;
    if (tag === 'BR') return '\n';
    if (tag === 'P') return `${inner.trim()}\n\n`;
    return inner;
  };

  lines.push(Array.from(doc.body.childNodes).map(renderNode).join('').trim());
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

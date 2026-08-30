export function cleanText(html) {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const text = doc.body.textContent || "";
    return text.replace(/\s+/g, ' ').trim();
  } catch (e) {
    return html.replace(/<[^>]*>?/gm, '').trim();
  }
}

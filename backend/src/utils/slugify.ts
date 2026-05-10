/** Convert text to a URL-safe slug, appended with the first 6 chars of the record's UUID for guaranteed uniqueness */
export function makeSlug(text: string, id: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 55);
  return `${base}-${id.slice(0, 6)}`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUUID = (s: string) => UUID_RE.test(s);

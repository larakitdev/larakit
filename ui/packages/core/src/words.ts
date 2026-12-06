/** A translator over the panel's messages: `{name}` in a message is filled from vars. */
export function translator(messages: Record<string, string> = {}) {
  return (key: string, fallback?: string, vars: Record<string, string | number> = {}) =>
    (messages[key] ?? fallback ?? key).replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}

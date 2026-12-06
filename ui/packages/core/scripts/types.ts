// Writes src/protocol.gen.ts, the TypeScript types of protocol/*.schema.json: `bun packages/core/scripts/types.ts`
// from ui/. A test fails when the file and the schemas differ, so the types can't drift from the protocol.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type Schema = { [key: string]: any };

/** The protocol's schemas, in the order their types are written. */
export const files = ['pages.schema.json', 'endpoints.schema.json', 'panel.schema.json'] as const;

export const protocolDir = fileURLToPath(new URL('../../../../protocol/', import.meta.url));
export const output = fileURLToPath(new URL('../src/protocol.gen.ts', import.meta.url));

export function readSchemas(): Record<string, Schema> {
  return Object.fromEntries(files.map((f) => [f, JSON.parse(readFileSync(protocolDir + f, 'utf8'))]));
}

const pascal = (s: string) => s.replace(/(^|[^A-Za-z0-9])([a-z])/g, (_, __, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, '');
const key = (k: string) => (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k));
const doc = (text: unknown, pad: string) => (typeof text === 'string' && text ? `${pad}/** ${text.replace(/\*\//g, '*\\/')} */\n` : '');

/** The TypeScript of the schemas: a type for each definition, named by its title or its key. */
export function generate(schemas: Record<string, Schema>): string {
  // Each definition that is more than a reference gets a name; a reference to it uses the name.
  const names = new Map<string, string>();
  const order: [string, string, Schema][] = [];
  const taken = new Set<string>();
  for (const file of files) {
    for (const [def, s] of Object.entries<Schema>(schemas[file].$defs ?? {})) {
      if (s.$ref && Object.keys(s).every((k) => k === '$ref' || k === 'description')) continue;
      const name = s.title ?? pascal(def);
      if (taken.has(name)) throw new Error(`${file}#/$defs/${def}: ${name} is taken`);
      taken.add(name);
      names.set(`${file}#/$defs/${def}`, name);
      order.push([name, file, s]);
    }
  }
  const resolve = (ref: string, file: string): [string, Schema] => {
    const [target, pointer = ''] = ref.split('#');
    const at = target || file;
    let s: Schema = schemas[at];
    if (!s) throw new Error(`${file}: no schema ${ref}`);
    for (const part of pointer.split('/').filter(Boolean)) s = s[part.replace(/~1/g, '/').replace(/~0/g, '~')];
    if (s === undefined) throw new Error(`${file}: nothing at ${ref}`);
    return [at, s];
  };
  const type = (s: Schema, file: string, pad: string): string => {
    if (s === true || s === undefined) return 'unknown';
    if (s === false) return 'never';
    const parts: string[] = [];
    if (s.$ref) {
      const [at, target] = resolve(s.$ref, file);
      const name = names.get(`${at}#${s.$ref.split('#')[1] ?? ''}`);
      parts.push(name ?? type(target, at, pad));
    }
    if ('const' in s) parts.push(JSON.stringify(s.const));
    else if (s.enum) parts.push(s.enum.map((v: unknown) => JSON.stringify(v)).join(' | '));
    else if (s.type || s.properties || s.items || s.additionalProperties !== undefined) {
      const kinds: string[] = Array.isArray(s.type) ? s.type : [s.type ?? (s.items ? 'array' : 'object')];
      parts.push(kinds.map((k) => one(k, s, file, pad)).join(' | '));
    }
    for (const [word, join] of [['oneOf', ' | '], ['anyOf', ' | '], ['allOf', ' & ']] as const) {
      if (s[word]) parts.push('(' + s[word].map((m: Schema) => type(m, file, pad)).join(join) + ')');
    }
    if (!parts.length) return 'unknown';
    return parts.length === 1 ? parts[0] : parts.map((p) => (p.includes('|') && !p.startsWith('(') ? `(${p})` : p)).join(' & ');
  };
  const one = (kind: string, s: Schema, file: string, pad: string): string => {
    switch (kind) {
      case 'string': return 'string';
      case 'integer': case 'number': return 'number';
      case 'boolean': return 'boolean';
      case 'null': return 'null';
      case 'array': {
        const item = type(s.items, file, pad);
        return /[|& ]/.test(item) && !item.startsWith('{') ? `(${item})[]` : `${item}[]`;
      }
      case 'object': {
        const props = Object.entries<Schema>(s.properties ?? {});
        // A required key that the schema doesn't describe is still there.
        for (const k of s.required ?? []) if (!s.properties?.[k]) props.push([k, true]);
        const rest = s.additionalProperties;
        if (!props.length) {
          if (rest === false) return '{}';
          const value = typeof rest === 'object' ? type(rest, file, pad) : 'unknown';
          // Keys from a closed list, such as the layout's parts: any of them may be there.
          const names = s.propertyNames && (s.propertyNames.$ref || s.propertyNames.enum) ? type(s.propertyNames, file, pad) : '';
          return names ? `Partial<Record<${names}, ${value}>>` : `Record<string, ${value}>`;
        }
        const required = new Set<string>(s.required ?? []);
        const inner = pad + '  ';
        const lines = props.map(([k, p]) => `${doc(p?.description, inner)}${inner}${key(k)}${required.has(k) ? '' : '?'}: ${type(p, file, inner)};`);
        if (typeof rest === 'object') lines.push(`${inner}[key: string]: unknown;`);
        return `{\n${lines.join('\n')}\n${pad}}`;
      }
    }
    throw new Error(`${file}: unknown type ${kind}`);
  };
  const out = [
    '// The types of protocol/*.schema.json, written by `bun packages/core/scripts/types.ts` from ui/. Don\'t change',
    '// this file: change the schema and write it again. A test checks that it is up to date.',
    '',
  ];
  const root = schemas['pages.schema.json'];
  out.push(`${doc(root.description, '')}export type Page = ${type(root, 'pages.schema.json', '')};`, '');
  for (const [name, file, s] of order) out.push(`${doc(s.description, '')}export type ${name} = ${type(s, file, '')};`, '');
  return out.join('\n');
}

if (import.meta.main) {
  writeFileSync(output, generate(readSchemas()));
  console.log('wrote', output);
}

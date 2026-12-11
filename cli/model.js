// Reads the application's models from their source, with no build, as make resource needs them: the structs of the
// Go package models/, and the #[model] structs of Rust's src/models.rs or src/models/. Then writes a resource's table
// and form from one of them (see make.js).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RUST_RESERVED } from './discover.js';

/** Where the models are, by language, as messages name it. */
export const MODELS_DIR = { go: 'models/', rust: 'src/models/' };

/** The source with its comments and the inside of its strings blanked, so that the structure can be read. */
function mask(source, rust) {
  let out = '';
  for (let i = 0; i < source.length;) {
    const c = source[i];
    const next = source[i + 1];
    if (c === '/' && next === '/') {
      const end = source.indexOf('\n', i);
      const to = end < 0 ? source.length : end;
      out += ' '.repeat(to - i);
      i = to;
    } else if (c === '/' && next === '*') {
      let depth = 1;
      let j = i + 2;
      while (j < source.length && depth) {
        if (rust && source[j] === '/' && source[j + 1] === '*') { depth++; j += 2; }
        else if (source[j] === '*' && source[j + 1] === '/') { depth--; j += 2; }
        else j++;
      }
      out += source.slice(i, j).replace(/[^\n]/g, ' ');
      i = j;
    } else if (c === '"' || (!rust && c === '`')) {
      let j = i + 1;
      while (j < source.length && source[j] !== c) j += c === '"' && source[j] === '\\' ? 2 : 1;
      out += c + source.slice(i + 1, j).replace(/[^\n]/g, ' ') + (j < source.length ? c : '');
      i = j + 1;
    } else if (c === "'" && !rust) {
      let j = i + 1;
      while (j < source.length && source[j] !== "'" && source[j] !== '\n') j += source[j] === '\\' ? 2 : 1;
      out += c + ' '.repeat(Math.max(0, j - i - 1)) + (source[j] === "'" ? "'" : '');
      i = j + (source[j] === "'" ? 1 : 0);
    } else if (c === "'" && rust && /^'(?:[^'\\\n]|\\[^\n]+?)'/.test(source.slice(i, i + 12))) {
      const lit = /^'(?:[^'\\\n]|\\[^\n]+?)'/.exec(source.slice(i, i + 12))[0];
      out += `'${' '.repeat(lit.length - 2)}'`;
      i += lit.length;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** The index of the brace that closes the one at `open`, in masked text. */
function closing(masked, open) {
  let depth = 0;
  for (let i = open; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}' && --depth === 0) return i;
  }
  return -1;
}

/** A Go field's column, as Larakit and the model read it: its db tag, or its name in snake_case. */
export function goColumn(name, tags = {}) {
  const db = (tags.db ?? '').split(',')[0];
  if (db) return db;
  const rs = [...name];
  let out = '';
  rs.forEach((r, i) => {
    const upper = r !== r.toLowerCase();
    const lower = (ch) => ch !== undefined && ch === ch.toLowerCase() && ch !== ch.toUpperCase();
    if (upper && i > 0 && (lower(rs[i - 1]) || /[0-9]/.test(rs[i - 1]) || lower(rs[i + 1]))) out += '_';
    out += r.toLowerCase();
  });
  return out;
}

const GO_NUMBERS = /^(?:u?int(?:8|16|32|64)?|uintptr|byte|rune|float32|float64)$/;
const RUST_INTEGERS = /^(?:[iu](?:8|16|32|64|128|size))$/;

/** What kind of value a field holds: text, bool, number, time or other. */
function kindOf(base, lang) {
  if (lang === 'go') {
    if (base === 'string') return 'text';
    if (base === 'bool') return 'bool';
    if (GO_NUMBERS.test(base)) return 'number';
    if (base === 'time.Time') return 'time';
    return 'other';
  }
  const last = base.replace(/^(?:::)?(?:\w+::)*/, '');
  if (base === 'String' || base === 'std::string::String') return 'text';
  if (base === 'bool') return 'bool';
  if (RUST_INTEGERS.test(base) || base === 'f32' || base === 'f64') return 'number';
  if (last === 'Timestamp' && !/[<>]/.test(base)) return 'time';
  return 'other';
}

const integer = (base) => !/^f(?:loat)?(?:32|64)$/.test(base);

/** The `key:"value"` pairs of a Go struct tag. */
function goTags(tag) {
  const tags = {};
  for (const [, key, value] of (tag ?? '').matchAll(/(\w+):"((?:[^"\\]|\\.)*)"/g)) tags[key] = value;
  return tags;
}

/** The structs of Go source: each with its fields, as read from the lines between its braces. */
function goStructs(source) {
  const masked = mask(source, false);
  const structs = [];
  const at = (name, open) => {
    const close = closing(masked, open);
    if (close < 0) return close;
    structs.push({ name, fields: goFields(source.slice(open + 1, close), masked.slice(open + 1, close)) });
    return close;
  };
  let depth = 0;
  for (let i = 0; i < masked.length; i++) {
    const c = masked[i];
    if (c === '{') depth++;
    else if (c === '}') depth--;
    if (depth !== 0 || !/\btype\b/y.test(masked.slice(i, i + 4)) || (i > 0 && /\w/.test(masked[i - 1]))) continue;
    const rest = masked.slice(i);
    const one = /^type\s+([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)?struct\s*\{/.exec(rest);
    if (one) {
      const close = at(one[1], i + one[0].length - 1);
      if (close < 0) break;
      i = close;
      continue;
    }
    const group = /^type\s*\(/.exec(rest);
    if (!group) continue;
    // A group: its structs are the entries at its own level.
    let j = i + group[0].length;
    let level = 0;
    for (; j < masked.length; j++) {
      const ch = masked[j];
      if (level === 0 && ch === ')') break;
      if (ch === '(' || ch === '[') level++;
      else if (ch === ')' || ch === ']') level--;
      else if (ch === '{') {
        const close = closing(masked, j);
        if (close < 0) return structs;
        j = close;
      } else if (level === 0 && /[A-Za-z_]/.test(ch) && !/\w/.test(masked[j - 1])) {
        const entry = /^([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)?struct\s*\{/.exec(masked.slice(j));
        if (entry) {
          const close = at(entry[1], j + entry[0].length - 1);
          if (close < 0) return structs;
          j = close;
        } else {
          const line = masked.indexOf('\n', j);
          const brace = masked.indexOf('{', j);
          if (brace >= 0 && (line < 0 || brace < line)) j = closing(masked, brace);
          else j = line < 0 ? masked.length : line;
        }
      }
    }
    i = j;
  }
  return structs;
}

/** The fields of a Go struct body: names, type and tags. An embedded field or an inline struct is left out. */
function goFields(body, masked) {
  const fields = [];
  const lines = masked.split(/\n|;/);
  const originals = [];
  let pos = 0;
  for (const line of lines) {
    originals.push(body.slice(pos, pos + line.length));
    pos += line.length + 1;
  }
  let depth = 0;
  lines.forEach((line, n) => {
    const before = depth;
    depth += (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
    if (before > 0 || depth > 0) return;
    const tick = line.indexOf('`');
    const head = (tick < 0 ? line : line.slice(0, tick)).trim();
    const tag = tick < 0 ? '' : originals[n].slice(tick + 1, originals[n].lastIndexOf('`'));
    const match = /^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+(\S.*)$/.exec(head);
    if (!match) return;
    const type = match[2].replace(/\s+/g, ' ').trim();
    const tags = goTags(tag);
    for (const name of match[1].split(',').map((s) => s.trim())) fields.push({ name, type, tags });
  });
  return fields;
}

/** A Go field as make resource reads it. */
function goField({ name, type, tags }) {
  if (!/^[A-Z]/.test(name)) return undefined;
  const nullable = type.startsWith('*');
  const base = type.replace(/^\*/, '');
  const field = {
    name, type, base, nullable, column: goColumn(name, tags), hidden: (tags.json ?? '').split(',')[0] === '-',
    kind: kindOf(base, 'go'),
  };
  if ((tags.db ?? '').split(',')[0] === '-') return undefined;
  if (tags.model !== undefined) {
    const [kind, ...options] = tags.model.split(',');
    const option = (key) => options.map((o) => o.split('=')).find(([k]) => k.trim() === key)?.[1]?.trim();
    const related = base.replace(/^\[\]\*?/, '').replace(/^\*/, '');
    field.relation = { kind: kind.trim(), related, foreignKey: option('foreign_key') ?? `${goColumn(name)}_id`, nullable };
  }
  if (field.kind === 'number') field.integer = integer(base);
  return field;
}

/** The fields of a Go input: their json names, and which its Rules mark required. */
function goInput(struct, source) {
  const required = new Set();
  const rules = new RegExp(`func\\s*\\(\\s*\\w+\\s+\\*?${struct.name}\\s*\\)\\s*Rules\\s*\\(`).exec(source);
  if (rules) {
    const masked = mask(source, false);
    const open = masked.indexOf('{', rules.index + rules[0].length);
    const body = source.slice(open, closing(masked, open));
    for (const [, field, list] of body.matchAll(/rule\.Field\(\s*&\w+\.(\w+)\s*,([^\n]*)/g)) {
      if (/\brule\.Required\b(?!\w)/.test(list)) required.add(field);
    }
  }
  return {
    name: struct.name,
    fields: struct.fields.filter((f) => /^[A-Z]/.test(f.name)).map(({ name, type, tags }) => {
      const json = (tags.json ?? '').split(',')[0];
      return {
        name, type, base: type.replace(/^\*/, ''), nullable: type.startsWith('*'), column: json || goColumn(name),
        hidden: json === '-', required: required.has(name),
      };
    }),
  };
}

/** The attributes and fields of a Rust struct body. */
function rustFields(body, masked) {
  const fields = [];
  let attrs = [];
  let i = 0;
  const skip = () => { while (i < masked.length && /\s|,/.test(masked[i])) i++; };
  while (i < masked.length) {
    skip();
    if (i >= masked.length) break;
    if (masked[i] === '#' && masked[i + 1] === '[') {
      let depth = 0;
      let j = i + 1;
      for (; j < masked.length; j++) {
        if (masked[j] === '[') depth++;
        else if (masked[j] === ']' && --depth === 0) break;
      }
      attrs.push(body.slice(i + 2, j).trim());
      i = j + 1;
      continue;
    }
    const head = /^(?:pub(?:\s*\([^)]*\))?\s+)?((?:r#)?[A-Za-z_]\w*)\s*:/.exec(masked.slice(i));
    if (!head) break;
    i += head[0].length;
    let depth = 0;
    let j = i;
    for (; j < masked.length; j++) {
      const ch = masked[j];
      if ('<([{'.includes(ch)) depth++;
      else if ('>)]}'.includes(ch) && !(ch === '>' && masked[j - 1] === '-')) depth--;
      else if (ch === ',' && depth === 0) break;
    }
    fields.push({ name: head[1], type: masked.slice(i, j).replace(/\s+/g, ' ').replace(/\s*([<>,:])\s*/g, '$1').replace(/,/g, ', ').trim(), attrs });
    attrs = [];
    i = j + 1;
  }
  return fields;
}

/** The structs of Rust source that an attribute marks: #[model] or #[laravel::input]. */
function rustStructs(source, attribute) {
  const masked = mask(source, true);
  const structs = [];
  const marked = new RegExp(`#\\[\\s*${attribute}\\b[^\\]]*\\]((?:\\s*#\\[(?:[^\\[\\]]|\\[[^\\]]*\\])*\\])*)\\s*(?:pub(?:\\s*\\([^)]*\\))?\\s+)?struct\\s+([A-Za-z_]\\w*)\\s*(?:<[^>{]*>\\s*)?\\{`, 'g');
  for (const match of masked.matchAll(marked)) {
    const open = match.index + match[0].length - 1;
    const close = closing(masked, open);
    if (close < 0) continue;
    structs.push({ name: match[2], fields: rustFields(source.slice(open + 1, close), masked.slice(open + 1, close)) });
  }
  return structs;
}

const RUST_RELATIONS = new Set(['BelongsTo', 'BelongsToMany', 'HasMany', 'HasOne', 'HasManyThrough', 'HasOneThrough', 'MorphTo', 'MorphOne', 'MorphMany', 'MorphToMany', 'MorphedByMany']);
const snakeOf = (pascal) => pascal.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').toLowerCase();

/** `Option<T>` as T and whether it was one. */
function unwrapOption(type) {
  const match = /^(?:(?:std::)?option::)?Option<(.*)>$/.exec(type);
  return match ? [match[1].trim(), true] : [type, false];
}

/** A Rust field as make resource reads it. */
function rustField({ name, type, attrs }) {
  const named = (attr) => attrs.find((a) => new RegExp(`^${attr}\\b`).test(a));
  if (named('embed')) return undefined;
  const serde = attrs.filter((a) => /^serde\b/.test(a)).join(' ');
  const [base, nullable] = unwrapOption(type);
  const field = {
    name, type, base, nullable, column: name.replace(/^r#/, ''), hidden: /\bskip(?:_serializing)?\b/.test(serde),
    kind: kindOf(base, 'rust'), default: Boolean(named('default')),
  };
  const outer = /^(?:\w+::)*(\w+)\s*<(.*)>$/.exec(type);
  if (outer && RUST_RELATIONS.has(outer[1])) {
    const [inner, optional] = unwrapOption(outer[2].trim());
    const attr = attrs.find((a) => /^(?:belongs_to|has_|morph|belongs_to_many)/.test(a)) ?? '';
    const foreign = /foreign_key\s*=\s*"([^"]*)"/.exec(attr)?.[1];
    const kind = snakeOf(outer[1]);
    field.relation = { kind, related: inner.replace(/^(?:\w+::)*/, ''), foreignKey: foreign ?? `${field.column}_id`, nullable: optional };
  }
  if (field.kind === 'number') field.integer = integer(base);
  return field;
}

/** The fields of a Rust input: their names and which its #[validate] marks required. */
function rustInput(struct) {
  return {
    name: struct.name,
    fields: struct.fields.map(({ name, type, attrs }) => {
      const [base, nullable] = unwrapOption(type);
      const serde = attrs.filter((a) => /^serde\b/.test(a)).join(' ');
      return {
        name, type, base, nullable, column: name.replace(/^r#/, ''), hidden: /\bskip(?:_deserializing)?\b/.test(serde),
        required: attrs.some((a) => /^validate\b/.test(a) && /\brequired\b/.test(a)),
      };
    }),
  };
}

/** The source files of the models: Go's models/*.go, Rust's src/models.rs and src/models/**.rs. */
function modelFiles(cwd, lang) {
  const files = [];
  const walk = (dir, deep) => {
    let entries;
    try {
      entries = readdirSync(join(cwd, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory() && deep) walk(rel, deep);
      else if (entry.isFile() && (lang === 'go' ? /\.go$/.test(entry.name) && !entry.name.endsWith('_test.go') : entry.name.endsWith('.rs'))) files.push(rel);
    }
  };
  if (lang === 'go') walk('models', false);
  else {
    if (existsSync(join(cwd, 'src/models.rs')) && statSync(join(cwd, 'src/models.rs')).isFile()) files.push('src/models.rs');
    walk('src/models', true);
  }
  return files;
}

/**
 * The models of the project, read from their source: [{ name, file, fields }], with the inputs the forms send
 * ({ name, fields }) by name. A Go model is an exported struct of models/ whose name doesn't end in Input; a Rust
 * model is a #[model] struct.
 */
export function findModels(cwd, lang) {
  const models = [];
  const inputs = new Map();
  for (const file of modelFiles(cwd, lang)) {
    const source = readFileSync(join(cwd, file), 'utf8');
    if (lang === 'go') {
      for (const struct of goStructs(source)) {
        if (!/^[A-Z]/.test(struct.name)) continue;
        if (struct.name.endsWith('Input')) inputs.set(struct.name, goInput(struct, source));
        else models.push({ name: struct.name, file, fields: struct.fields.map(goField).filter(Boolean) });
      }
    } else {
      for (const struct of rustStructs(source, '(?:laravel::)?(?:model::)?model')) {
        models.push({ name: struct.name, file, fields: struct.fields.map(rustField).filter(Boolean) });
      }
      for (const struct of rustStructs(source, '(?:laravel::)?input')) inputs.set(struct.name, rustInput(struct));
    }
  }
  return { models, inputs };
}

/** The model a resource is for: the one --model names, else the one with the resource's name or its singular. */
export function pickModel(models, resource, wanted) {
  if (wanted !== undefined) {
    return models.find((m) => m.name === wanted) ?? models.find((m) => m.name.toLowerCase() === String(wanted).toLowerCase());
  }
  const singular = [resource.replace(/ies$/, 'y'), resource.replace(/(?:ses|xes|ches|shes)$/, (s) => s.slice(0, -2)), resource.replace(/s$/, '')];
  return models.find((m) => m.name === resource) ?? models.find((m) => singular.includes(m.name));
}

// ---------------------------------------------------------------------------------------------------------------
// What the table and the form have: one plan, written in either language.

/** A label made from a column's name: created_at is "Created at", id is "ID". */
export function labelOf(column) {
  const words = column.split('_').filter(Boolean).map((w) => (w === 'id' ? 'ID' : w));
  if (!words.length) return column;
  return words.join(' ').replace(/^./, (c) => c.toUpperCase());
}

const TEXTAREAS = new Set(['body', 'description', 'content', 'notes']);
const NOT_FILLED = new Set(['id', 'created_at', 'updated_at', 'deleted_at']);

/** The text column of a related model that names its rows: name, title, label or email, else the first. */
function nameColumn(model) {
  if (!model) return undefined;
  const text = model.fields.filter((f) => !f.relation && !f.hidden && f.kind === 'text' && !f.nullable);
  return ['name', 'title', 'label', 'email'].map((c) => text.find((f) => f.column === c)).find(Boolean) ?? text[0];
}

/** The plan of a resource's table and form from its model. */
export function planResource(model, models, inputs, lang) {
  const columns = model.fields.filter((f) => !f.relation);
  const relations = model.fields.filter((f) => f.relation);
  const belongsTo = (column) => relations.find((r) => r.relation.kind === 'belongs_to' && r.relation.foreignKey === column.column);
  const relatedOf = (relation) => {
    const related = models.find((m) => m.name === relation.relation.related);
    const label = nameColumn(related);
    return label && { field: relation, model: related, label };
  };

  // The table: one column per field, in the struct's order; a belongs-to key shows the related row's name.
  const table = [];
  const loads = [];
  for (const field of columns) {
    if (field.hidden) continue;
    const relation = belongsTo(field);
    const related = relation && relatedOf(relation);
    if (related) {
      table.push({ field, related });
      loads.push(relation);
    } else table.push({ field });
  }

  // The form: the fields the user fills, by the model's existing input or by a new one.
  const fillable = (f) => !f.hidden && !NOT_FILLED.has(f.column) && f.kind !== 'other';
  const widget = (field) => {
    const relation = belongsTo(field);
    const related = relation && relatedOf(relation);
    if (related) return { kind: 'select', related };
    if (field.kind === 'text') return { kind: TEXTAREAS.has(field.column) ? 'textarea' : 'text' };
    if (field.kind === 'bool') return { kind: 'toggle' };
    if (field.kind === 'number') return { kind: 'number', integer: field.integer };
    return { kind: 'datetime' };
  };
  const fresh = () => {
    const form = { fields: [], copies: [], many: [], copy: true };
    for (const field of columns.filter(fillable)) {
      const w = widget(field);
      // Required: a value that has no empty one, text, a time or a related row, and that the model gives none.
      const required = !field.nullable && !field.default && (w.kind === 'select' || ['text', 'time'].includes(field.kind));
      form.fields.push({ field, widget: w, required, input: { name: field.name, type: field.type, base: field.base, nullable: field.nullable } });
      form.copies.push({ field, input: { name: field.name }, how: 'same' });
    }
    return form;
  };
  const reuse = (input) => {
    const form = { input, fields: [], copies: [], many: [], copy: true };
    for (const sent of input.fields) {
      if (sent.hidden) continue;
      const field = columns.find((c) => c.column === sent.column);
      const many = relations.find((r) => r.relation.kind === 'belongs_to_many' && (lang === 'go' ? goColumn(r.name) : r.column) === sent.column);
      if (many && (lang === 'go' ? /^\[\]/.test(sent.type) : /^Vec</.test(sent.type))) {
        const related = models.find((m) => m.name === many.relation.related);
        const label = nameColumn(related);
        if (label && related.fields.some((f) => f.column === 'id')) {
          form.fields.push({ field: many, widget: { kind: 'many', related: { field: many, model: related, label } }, required: sent.required, input: sent });
          form.many.push({ field: many, input: sent, related });
        }
        form.copy = false;
        continue;
      }
      const how = !field || !fillable(field) || sent.base !== field.base ? undefined
        : sent.nullable === field.nullable ? 'same'
        : field.nullable ? 'some'
        : lang === 'rust' && field.kind === 'time' ? undefined
        : 'unwrap';
      if (!how) {
        form.copy = false;
        continue;
      }
      form.fields.push({ field, widget: widget(field), required: sent.required, input: sent });
      form.copies.push({ field, input: sent, how });
    }
    return form;
  };

  // What a new record can't be saved without. Rust's create! refuses to build without a column that isn't an
  // Option, a #[default] or one the database fills; in Go, text the model hides would be saved empty.
  const needed = columns.filter((f) => !f.nullable && !NOT_FILLED.has(f.column) && (lang === 'rust' ? !f.default : f.hidden && f.kind === 'text'));
  const missing = (form) => needed.filter((f) => !form.copies.some((c) => c.field === f)).map((f) => f.column);
  // The model's own input when there is one (in Rust, when it has all a create needs), else a new one.
  const existing = inputs.get(`${model.name}Input`);
  let form = existing && reuse(existing);
  if (!form || (lang === 'rust' && missing(form).length)) form = fresh();
  let note;
  const left = missing(form);
  if (left.length) {
    const hidden = left.every((c) => columns.find((f) => f.column === c).hidden);
    const why = hidden ? 'which the model hides' : `which ${left.length > 1 ? 'are' : 'is'} hidden or of a kind the form can't fill`;
    note = `No form: a new ${model.name} needs ${listed(left)}, ${why}. Write the form yourself.`;
    form = { fields: [], copies: [], many: [], copy: true };
  }
  for (const { field } of form.many) loads.push(field);
  return { model, table, loads: [...new Set(loads)], form, note };
}

const listed = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// ---------------------------------------------------------------------------------------------------------------
// Go

const q = JSON.stringify;

/** The files of a Go resource made from a model: resource.go, table.go and form.go. */
export function goModelResource(names, module, pkg, plan) {
  const { model, table, form } = plan;
  const M = `models.${model.name}`;
  const hasId = model.fields.some((f) => f.column === 'id' && !f.relation);
  const input = form.input ? `models.${form.input.name}` : 'Input';
  const chain = ['Icon("file")', 'Columns(columns()...)'];
  if (form.fields.length) chain.push(form.copy ? `Form[${input}](nil, fields()...)` : 'Form(fill, fields()...)');
  if (hasId) chain.push('DefaultSort("-id")');
  const resource = `package ${pkg}

import (
\tlarakit "github.com/larakitdev/larakit-go"

\t"${module}/models"
)

// Resource defines the ${names.title} admin resource, for ${M}. Its table is in table.go${form.fields.length ? ', its form in form.go' : ''}.
func Resource() *larakit.Resource[${M}] {
\treturn larakit.For[${M}](${q(names.kebab)}, ${q(names.title)}).
${chain.map((c) => `\t\t${c}`).join('.\n')}
}
`;

  // A Go column makes its label from its key ("published_at" is "Published at"); .Label is written only where ours differs.
  const goMade = (key) => key.replace(/[_.]/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const goColumnOf = (kind, key, label) => `larakit.${kind}(${q(key)})${goMade(key) === label ? '' : `.Label(${q(label)})`}`;
  const columnLines = table.map(({ field, related }) => {
    if (related) return `${goColumnOf('TextColumn', `${goColumn(related.field.name)}.${related.label.column}`, labelOf(goColumn(related.field.name)))},`;
    const text = goColumnOf('TextColumn', field.column, labelOf(field.column));
    if (field.kind === 'bool') return `${goColumnOf('IconColumn', field.column, labelOf(field.column))},`;
    if (field.kind === 'text') return `${text}.Searchable(),`;
    if (field.kind === 'number') return `${text}.Sortable(),`;
    if (field.kind === 'time') return `${text}.DateTime().Sortable(),`;
    return `${text},`;
  });
  const tableGo = `package ${pkg}

import larakit "github.com/larakitdev/larakit-go"

// columns are the columns of the ${names.title} table, one for each field of ${M}.
func columns() []larakit.Column {
\treturn []larakit.Column{
${columnLines.map((l) => `\t\t${l}`).join('\n')}
\t}
}
`;
  const files = { 'resource.go': resource, 'table.go': tableGo };
  if (!form.fields.length) return files;

  const fieldLines = form.fields.map(({ field, widget, required }) => {
    const name = widget.kind === 'many' ? goColumn(field.name) : field.column;
    const label = q(labelOf(widget.kind === 'select' ? goColumn(widget.related.field.name) : name));
    let line;
    if (widget.kind === 'select') line = `larakit.SelectFrom[models.${widget.related.model.name}](${q(name)}, ${label}, ${q(widget.related.label.column)}, nil)`;
    else if (widget.kind === 'many') line = `larakit.SelectMany[models.${widget.related.model.name}](${q(name)}, ${label}, ${q(widget.related.label.column)}, nil)`;
    else if (widget.kind === 'textarea') line = `larakit.Textarea(${q(name)}, ${label})`;
    else if (widget.kind === 'toggle') line = `larakit.Toggle(${q(name)}, ${label})`;
    else if (widget.kind === 'number') line = `larakit.TextInput(${q(name)}, ${label}).${widget.integer ? 'Integer()' : 'Numeric()'}`;
    else if (widget.kind === 'datetime') line = `larakit.DateTimePicker(${q(name)}, ${label})`;
    else line = `larakit.TextInput(${q(name)}, ${label})`;
    if (required) line += '.Required()';
    else if (widget.kind === 'select' && field.nullable) line += '.Clearable()';
    return `\t\t${line},`;
  });
  const usesModels = !form.copy || form.fields.some((f) => ['select', 'many'].includes(f.widget.kind));
  const usesTime = !form.input && form.fields.some((f) => /\btime\./.test(f.input.type));
  const rules = !form.input ? form.fields.filter((f) => f.required) : [];
  const imports = [
    [usesTime && '"time"'],
    ['larakit "github.com/larakitdev/larakit-go"', !form.input && '"go.laravel.com/validation"', rules.length && '"go.laravel.com/validation/rule"'],
    [usesModels && `"${module}/models"`],
  ].map((group) => group.filter(Boolean)).filter((group) => group.length);
  let formGo = `package ${pkg}

${imports.flat().length === 1 ? `import ${imports[0][0]}` : `import (\n${imports.map((group) => group.map((i) => `\t${i}`).join('\n')).join('\n\n')}\n)`}
`;
  if (!form.input) {
    const width = Math.max(...form.fields.map((f) => f.input.name.length));
    const typeWidth = Math.max(...form.fields.map((f) => f.input.type.length));
    formGo += `
// Input is what the ${names.title} form sends. Larakit checks it with Rules, then copies each field to the field of
// ${M} with the same name.
type Input struct {
${form.fields.map((f) => `\t${f.input.name.padEnd(width)} ${f.input.type.padEnd(typeWidth)} \`json:${q(f.field.column)}\``).join('\n')}
}

// Rules checks the input on the server: what is required. Add what else it must be, such as rule.Max(120).
func (f *Input) Rules() validation.Rules {
\treturn validation.For(f${rules.length ? `,\n${rules.map((f) => `\t\trule.Field(&f.${f.input.name}, rule.Required),`).join('\n')}\n\t` : ''})
}
`;
  }
  formGo += `
// fields are the fields of the ${names.title} form${form.input ? `, which sends ${input}` : ''}.
func fields() []larakit.Item {
\treturn []larakit.Item{
${fieldLines.join('\n')}
\t}
}
`;
  if (!form.copy) {
    const v = model.name[0].toLowerCase() === 'i' ? 'm' : model.name[0].toLowerCase();
    const lines = form.copies.map(({ field, input: i, how }) => (how === 'same' ? `\t${v}.${field.name} = in.${i.name}`
      : how === 'some' ? `\t${v}.${field.name} = &in.${i.name}`
      : `\tif in.${i.name} != nil {\n\t\t${v}.${field.name} = *in.${i.name}\n\t}`));
    for (const { field, input: i, related } of form.many) lines.push(`\t${v}.${field.name} = larakit.Related[models.${related.name}](in.${i.name})`);
    formGo += `
// fill copies the validated input to the ${names.title.toLowerCase()}: a new one, or the one being edited.
func fill(in ${input}, ${v} *${M}) {
${lines.join('\n')}
}
`;
  }
  files['form.go'] = formGo;
  return files;
}

// ---------------------------------------------------------------------------------------------------------------
// Rust

/** The files of a Rust resource made from a model: mod.rs, table.rs and form.rs. */
export function rustModelResource(names, plan) {
  const { model, table, loads, form } = plan;
  const M = model.name;
  const v = model.name[0].toLowerCase();
  const path = (field) => `${M}::${field.name}`;
  const query = loads.length ? `|| ${M}::query()${loads.map((l) => `.with(${path(l)})`).join('')}` : `${M}::query`;
  const hasForm = form.fields.length > 0;
  const snake = snakeOf(M);
  const record = RUST_RESERVED.has(snake) || ['input', 'larakit', 'laravel'].includes(snake) ? 'record' : snake;
  const mod = `${hasForm ? 'mod form;\n' : ''}mod table;

use larakit::Resource;

use crate::models::${M};

/// Defines the ${names.title} admin resource, for ${M}. Its table is in table.rs${hasForm ? ', its form in form.rs' : ''}.
pub fn resource() -> Resource<${M}> {
    Resource::new(${q(names.kebab)}, ${q(names.title)}, ${query})
        .icon("file")
        .columns(table::columns())${hasForm ? `\n        .form(form::fields(), form::create_${snake}, form::update_${snake})` : ''}
}
`;

  const related = new Set();
  const uses = new Set(['Column', 'TextColumn', 'Typed']);
  const columnLines = table.map(({ field, related: r }) => {
    if (r) {
      const rel = r.field;
      const name = rel.column;
      const read = rel.relation.nullable ? `${v}.${rel.name}.as_ref().map(|r| r.${r.label.name}.clone())` : `${v}.${rel.name}.${r.label.name}.clone()`;
      return `TextColumn::computed(${q(`${name}.${r.label.column}`)}, |${v}: &${M}| ${read}).label(${q(labelOf(name))}),`;
    }
    const make = `${field.kind === 'bool' ? 'IconColumn' : 'TextColumn'}::make(${path(field)})`;
    if (field.kind === 'bool') uses.add('IconColumn');
    // The label TextColumn makes is the name with spaces; ID is written in capitals.
    const made = field.column.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
    const label = labelOf(field.column) === made ? '' : `.label(${q(labelOf(field.column))})`;
    if (field.kind === 'text') return `${make}${label}.searchable(),`;
    if (field.kind === 'number') return `${make}${label}.sortable(),`;
    if (field.kind === 'time') return `${make}${label}.date_time().sortable(),`;
    return `${make}${label},`;
  });
  const tableRs = `use larakit::{${[...uses].sort().join(', ')}};

use crate::models::${M};

/// The columns of the ${names.title} table, one for each field of ${M}.
pub fn columns() -> Vec<Column<${M}, Typed>> {
    vec![
${columnLines.map((l) => `        ${l}`).join('\n')}
    ]
}
`;
  const files = { 'mod.rs': mod, 'table.rs': tableRs };
  if (!hasForm) return files;

  const fns = new Set(['Field']);
  const fieldLines = form.fields.map(({ field, widget, required }) => {
    const key = field.column;
    const label = q(labelOf(widget.kind === 'select' ? widget.related.field.column : key));
    const read = field.kind === 'text' || field.kind === 'other' ? `${v}.${field.name}.clone()` : `${v}.${field.name}`;
    let line;
    if (widget.kind === 'select' || widget.kind === 'many') {
      const R = widget.related.model.name;
      related.add(R);
      fns.add(widget.kind === 'select' ? 'select_from' : 'select_many');
      const reader = widget.kind === 'many' ? `${v}.${field.name}.iter().map(|r| r.id).collect()` : `${v}.${field.name}`;
      line = `${widget.kind === 'select' ? 'select_from' : 'select_many'}(${q(key)}, ${label}, ${R}::query, ${R}::${widget.related.label.name}, |${v}: &${M}| ${reader})`;
    } else if (widget.kind === 'toggle') {
      fns.add('toggle');
      line = `toggle(${q(key)}, ${label}, |${v}: &${M}| ${field.nullable ? `${v}.${field.name}.unwrap_or_default()` : `${v}.${field.name}`})`;
    } else if (widget.kind === 'datetime') {
      fns.add('date_time_picker');
      line = `date_time_picker(${q(key)}, ${label}, |${v}: &${M}| ${field.nullable ? `${v}.${field.name}.as_ref().map(|t| t.to_string())` : `${v}.${field.name}.to_string()`})`;
    } else if (widget.kind === 'number') {
      fns.add('text_input');
      line = `text_input(${q(key)}, ${label}, |${v}: &${M}| ${read}).${widget.integer ? 'integer()' : 'numeric()'}`;
    } else {
      fns.add(widget.kind === 'textarea' ? 'textarea' : 'text_input');
      line = `${widget.kind === 'textarea' ? 'textarea' : 'text_input'}(${q(key)}, ${label}, |${v}: &${M}| ${read})`;
    }
    if (required) line += '.required()';
    else if (widget.kind === 'select' && field.nullable) line += '.clearable()';
    return `        ${line},`;
  });
  const input = form.input ? form.input.name : 'Input';
  const usesTime = !form.input && form.fields.some((f) => f.field.kind === 'time');
  const set = form.copies.map(({ field, input: i, how }) => `${field.name}: ${how === 'same' ? `input.${i.name}` : how === 'some' ? `Some(input.${i.name})` : `input.${i.name}.unwrap_or_default()`},`);
  const syncs = form.many.map(({ field, input: i }) => `${record}.${field.name}().sync(input.${i.name}).await?;`);
  const indent = (lines, n) => lines.map((l) => `${' '.repeat(n)}${l}`).join('\n');
  let formRs = `use larakit::{${[...fns].sort((a, b) => (a === 'Field' ? -1 : b === 'Field' ? 1 : a.localeCompare(b))).join(', ')}};
use laravel::model::{create, update};
${usesTime ? 'use laravel::time::Timestamp;\n' : ''}
use crate::models::{${[...new Set([M, ...related, ...(form.input ? [form.input.name] : [])])].sort().join(', ')}};
`;
  if (!form.input) {
    const attrs = (f) => {
      const out = [];
      if (!f.required && !f.field.nullable && (f.field.kind === 'bool' || f.field.default)) out.push('#[serde(default)]');
      if (f.required) out.push('#[validate(required)]');
      return out;
    };
    formRs += `
/// What the ${names.title} form sends. Add the rules each field must meet, such as \`max_length(120)\`.
#[laravel::input]
#[validate(anyone)]
pub struct Input {
${form.fields.map((f) => `${attrs(f).map((a) => `    ${a}\n`).join('')}    pub ${f.field.name}: ${f.field.type},`).join('\n')}
}
`;
  }
  formRs += `
/// The fields of the ${names.title} form${form.input ? `, which sends ${input}` : ''}.
pub fn fields() -> Vec<Field<${M}>> {
    vec![
${fieldLines.join('\n')}
    ]
}

/// Makes a new ${names.title.toLowerCase()} from the validated input.
pub async fn create_${snake}(input: ${input}) -> laravel::Result<${M}> {
${syncs.length ? `    let ${record} = create!(${M} {\n${indent(set, 8)}\n    })\n    .await?;\n${indent(syncs, 4)}\n    Ok(${record})` : `    create!(${M} {\n${indent(set, 8)}\n    })\n    .await`}
}

/// Changes the ${names.title.toLowerCase()} being edited.
pub async fn update_${snake}(mut ${record}: ${M}, input: ${input}) -> laravel::Result<${M}> {
    update!(${record} {
${indent(set, 8)}
    })
    .await?;
${syncs.length ? `${indent(syncs, 4)}\n` : ''}    Ok(${record})
}
`;
  files['form.rs'] = formRs;
  return files;
}

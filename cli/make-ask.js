// larakit make in a terminal: it asks for what the command line leaves out, and for what make would refuse, with the
// prompts of view.js. Without a terminal it is make, with the flags only.
import {
  RESOURCE_PAGES, detectLang, findResources, make, nameProblem, normalizeName, resourceFile, resourcePages,
} from './make.js';
import { findModels, pickModel } from './model.js';
import { ask, createView, emerald, gray, interactive, select } from './view.js';

const KINDS = ['resource', 'page', 'widget'];

const TYPE_HINTS = {
  list: 'the table, with its search and filters',
  create: 'the form that makes a record',
  edit: "a record's form",
  view: "a record's view",
};

const PLACEHOLDERS = { resource: 'Order', page: 'Settings', widget: 'SalesChart' };

const listed = (files) => (files.length < 2 ? files.join('') : `${files.slice(0, -1).join(', ')} and ${files.at(-1)}`);

/**
 * Runs larakit make. `values` are the parsed flags. In a terminal (`interactive`, which defaults to whether `input`
 * and `output` are one) it asks for the kind, the language of a project that is both, the name, the model of a
 * resource (of the models found, the one with its name first), where a page goes, the type of a resource's page, how
 * a widget is drawn, the resource to put a page on, and whether to overwrite a file that is there; a flag given is
 * never asked again. Without one it runs make with the flags, as it always did.
 *
 * Answers { kind: 'user' } when the user kind was picked (the caller runs it), { unchanged: true } when an overwrite was
 * declined, or { kind, name, text, asked } with what make said. Ctrl+C or Esc throws an error with `cancelled`.
 */
export async function makeAsking(cwd, kind, name, values = {}, options = {}) {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const on = options.interactive ?? interactive(input, output);
  const opts = { ...values, dryRun: values.dryRun ?? values['dry-run'] };
  delete opts['dry-run'];
  if (!on) return { kind, name, text: make(cwd, kind, name, opts) };

  const view = options.view ?? createView((text) => output.write(text), { stream: output });
  let asked = false;
  const first = () => {
    if (!asked) view.intro('Make', 'Generate Larakit panel code');
    asked = true;
  };
  const io = { input, output };
  const choose = (question) => (first(), select(view, { ...io, ...question }));
  const type = (question) => (first(), ask(view, { ...io, ...question }));
  const confirm = (question, hint) => (first(), ask(view, { ...io, question, hint, kind: 'confirm', fallback: false }));

  try {
    if (!kind) {
      kind = await choose({
        question: 'What would you like to generate?',
        options: [
          { value: 'resource', label: 'resource', hint: 'CRUD resource + React table & form pages' },
          { value: 'page', label: 'page', hint: 'Standalone or resource custom page' },
          { value: 'widget', label: 'widget', hint: 'Dashboard widget or stats overview' },
          { value: 'user', label: 'user', hint: 'Create a panel user interactively' },
        ],
      });
    }
    if (kind === 'user') return { kind };
    // A kind make doesn't have, or flags of another kind: make says so.
    if (!KINDS.includes(kind) || ((opts.resource !== undefined || opts.type !== undefined) && kind !== 'page')) {
      return { kind, name, text: make(cwd, kind, name, opts) };
    }

    // The language: a project that is both is asked; one that is neither is an error no answer mends.
    if (opts.lang === undefined) {
      try {
        opts.lang = detectLang(cwd);
      } catch (error) {
        if (error.ask !== 'lang') throw error;
        opts.lang = await choose({
          question: 'This project is both Go and Rust. Which one?',
          options: [{ value: 'go', label: 'Go' }, { value: 'rust', label: 'Rust' }],
        });
      }
    }
    const { lang } = opts;
    const go = lang === 'go';
    // The model a resource is made from, of the models found. Without any, make says what to write.
    const chooseModel = async (resource, given) => {
      if (resourceFile(cwd, lang, resource) && !opts.force) return given;
      const { models } = findModels(cwd, lang);
      if (!models.length || (given !== undefined && pickModel(models, '', given))) return given;
      if (given !== undefined) {
        first();
        view.warn(`There is no model ${given}.`);
        view.gap();
      }
      const named = pickModel(models, normalizeName(resource).pascal);
      return choose({
        question: `Which model is the ${normalizeName(resource).title} resource for?`,
        hint: 'its table and form are written from its fields',
        options: models.map((m) => ({ value: m.name, label: m.name, hint: m.file })),
        initial: named?.name ?? 0,
      });
    };

    // The name, by the rules make uses: a refused one is said under the box and asked again.
    const problem = (raw) => (String(raw).trim() ? nameProblem(cwd, kind, raw.trim(), lang) ?? null : `Name the ${kind}, such as ${PLACEHOLDERS[kind]}.`);
    if (name !== undefined && problem(name)) {
      first();
      view.warn(problem(name));
      view.gap();
      name = undefined;
    }
    if (name === undefined) {
      name = (await type({ question: `Name for the ${kind}`, placeholder: PLACEHOLDERS[kind], check: problem })).trim();
    }

    let then = '';
    if (kind === 'page') {
      const resources = findResources(cwd, lang);
      // Where the page goes: a page of its own, or one of a resource's own pages.
      if (opts.resource === undefined && resources.length) {
        const own = opts.type === undefined || !RESOURCE_PAGES.includes(opts.type)
          ? [{ value: '', label: 'A page of its own in the menu', hint: `drawn by pages/${normalizeName(name).pascal}.tsx` }]
          : [];
        const where = await choose({
          question: 'Where does the page go?',
          options: [...own, ...resources.map((r) => ({ value: r.value, label: r.key, hint: r.file }))],
        });
        if (where) opts.resource = where;
      }
      if (opts.resource !== undefined) {
        // A resource that isn't there: one that is, or make it first.
        if (!resourceFile(cwd, lang, opts.resource)) {
          const makeable = !nameProblem(cwd, 'resource', opts.resource, lang);
          const choices = [
            ...resources.map((r) => ({ value: r.value, label: r.key, hint: r.file })),
            ...(makeable ? [{ value: '', label: `Make the resource ${opts.resource} first`, hint: 'then the page' }] : []),
          ];
          if (choices.length) {
            const picked = await choose({ question: `There is no resource ${opts.resource}. Which resource?`, options: choices });
            if (picked) opts.resource = picked;
            else {
              const resourceOpts = { ...opts, resource: undefined, type: undefined };
              resourceOpts.model = await chooseModel(opts.resource, undefined);
              const made = await withOverwrite(() => make(cwd, 'resource', opts.resource, resourceOpts), resourceOpts, confirm);
              if (made === undefined) return unchanged(output);
              then = made;
            }
          }
        }
        // The type of the resource's page, with what draws it now.
        if (opts.type === undefined || !RESOURCE_PAGES.includes(opts.type)) {
          const resource = resources.find((r) => r.value === opts.resource)
            ?? findResources(cwd, lang).find((r) => r.file === resourceFile(cwd, lang, opts.resource));
          const { pages, viewable } = resource ? resourcePages(cwd, lang, resource) : { pages: {}, viewable: true };
          opts.type = await choose({
            question: 'Which of its pages?',
            options: RESOURCE_PAGES.map((t) => ({
              value: t,
              label: t,
              hint: typeof pages[t] === 'string' ? `drawn by ${pages[t]} now`
                : pages[t] ? `has pages/${t}.${go ? 'go' : 'rs'} now`
                : t === 'view' && !viewable ? `needs ${go ? 'Viewable()' : '.viewable()'}, with a form or an infolist`
                : TYPE_HINTS[t],
            })),
          });
        }
      }
    }

    if (kind === 'widget' && opts.stats === undefined) {
      opts.stats = await choose({
        question: 'How is the widget drawn?',
        options: [
          { value: false, label: 'Drawn by your component', hint: `widgets/${normalizeName(name).pascal}.tsx` },
          { value: true, label: 'Stats that Larakit draws', hint: 'no component' },
        ],
      });
    }

    if (kind === 'resource') opts.model = await chooseModel(name, opts.model);

    // A resource made just now in a dry run isn't there, so its page can only be said.
    if (then && opts.dryRun) {
      return { kind, name, asked, text: `${then}\nThen would make the ${opts.type} page ${name} of ${opts.resource}.` };
    }
    const text = await withOverwrite(() => make(cwd, kind, name, opts), opts, confirm);
    if (text === undefined) return unchanged(output);
    return { kind, name, asked, text: then ? `${then}\n${text}` : text };
  } catch (error) {
    if (error.cancelled) view.outro('Nothing changed.');
    throw error;
  }
}

/**
 * Runs make, and when it would overwrite a file that is there, or name another component for a page that one draws
 * already, asks first (no by default) and runs it again with force. Answers what make said, or undefined when the
 * answer was no.
 */
async function withOverwrite(run, opts, confirm) {
  for (;;) {
    try {
      return run();
    } catch (error) {
      if (opts.force || (error.ask !== 'overwrite' && error.ask !== 'replace')) throw error;
      const yes = error.ask === 'overwrite'
        ? await confirm(`Overwrite ${listed(error.files)}?`)
        : await confirm(`Draw it with ${error.component} instead of ${error.by}?`,
          `${error.file} names ${error.by}${error.files.length ? `; overwrites ${listed(error.files)}` : ''}`);
      if (!yes) return undefined;
      opts.force = true;
    }
  }
}

/** After the answer no, which ends with the rail already. */
function unchanged(output) {
  output.write(`${gray('└')}  ${emerald('Nothing changed.')}\n`);
  return { unchanged: true };
}

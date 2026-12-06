// The render hooks of the panel. The server fills them with RenderHook / .render_hook(); a plugin's ui draws
// components in them with hooks (larakit.json lists them).
export const HOOK_GROUPS = [
  ['Topbar', [
    ['topbar.start', 'Start of the topbar before brand and menu toggle'],
    ['topbar.before-search', 'Before the global search input in the topbar'],
    ['topbar.after-search', 'After the global search input in the topbar'],
    ['topbar.end', 'End of the topbar near notifications and user menu'],
  ]],
  ['Sidebar', [
    ['sidebar.header', 'Top header area of the sidebar'],
    ['sidebar.nav.start', 'Before sidebar navigation items'],
    ['sidebar.nav.end', 'After sidebar navigation items'],
    ['sidebar.footer', 'Bottom footer area of the sidebar'],
  ]],
  ['Content', [
    ['content.start', 'Top of the main panel content area'],
    ['content.end', 'Bottom of the main panel content area'],
  ]],
  ['Page Header', [
    ['page.header.actions.before', 'Before page and resource header actions'],
    ['page.header.actions.after', 'After page and resource header actions'],
  ]],
  ['Table', [
    ['table.toolbar.start', 'Start of the resource table toolbar'],
    ['table.toolbar.end', 'End of the resource table toolbar'],
    ['table.before', 'Immediately above the resource table'],
    ['table.after', 'Immediately below the resource table'],
  ]],
  ['Form', [
    ['form.before', 'Immediately above form fields'],
    ['form.after', 'Immediately below form fields'],
  ]],
  ['Infolist', [
    ['infolist.before', 'Immediately above record infolist entries'],
    ['infolist.after', 'Immediately below record infolist entries'],
  ]],
  ['Body', [
    ['body.start', 'Start of the panel body wrapper'],
    ['body.end', 'End of the panel body wrapper'],
  ]],
];

export const HOOKS = HOOK_GROUPS.flatMap(([, items]) => items.map(([name]) => name));

/** Prints all 22 canonical UI render hooks grouped by location. */
export function listHooks() {
  console.log(`${HOOKS.length} UI render hooks:\n`);
  for (const [group, items] of HOOK_GROUPS) {
    console.log(`  ${group}:`);
    for (const [name, desc] of items) {
      console.log(`    ${name.padEnd(28)} ${desc}`);
    }
    console.log('');
  }
  console.log('Fill them from Go or Rust with RenderHook / .render_hook() (buttons, badges, banners, text, actions), or draw\na component in them from a plugin\'s ui (hooks in its larakit.json, hooks in definePlugin). To change a\nwhole part of the layout instead, see larakit ui list.');
}

// Plain JavaScript: no build step. React comes from the panel.
export default function ({ React, column, field, widget, page, api }) {
  const h = React.createElement;

  column('color', ({ value }) => h('span', { className: 'legacy-color' },
    h('i', { style: { background: String(value ?? '') }, 'aria-hidden': true }), String(value ?? '')));

  field('color', ({ id, value, onChange, invalid, describedBy }) =>
    h('input', { id, type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000',
      'aria-invalid': invalid, 'aria-describedby': describedBy, onChange: (e) => onChange(e.target.value) }));

  widget('hello', ({ data }) => h('p', null, String(data.text)));

  page('hello', ({ data }) => {
    const [answer, setAnswer] = React.useState('');
    const ask = () => api('/hello').then((r) => setAnswer(r.text), (e) => setAnswer(e.message));
    return h('div', null, h('p', null, String(data.text)), h('button', { className: 'btn', onClick: ask }, 'Ask the server'), h('p', { role: 'status' }, answer));
  });
}

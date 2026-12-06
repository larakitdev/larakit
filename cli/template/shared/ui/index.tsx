// The browser part of the plugin. The application copies this folder to resources/js/larakit/plugins/@@ID@@, with
// larakit.json beside it (npx larakit plugin add does that), and passes it to larakit({ plugins }) in app.tsx.
// It may import react, @larakit/react, @larakit/core and its own files: nothing else is in the application.
import { useState } from 'react';
import {
  definePlugin, pluginApi,
  type PluginColumnProps, type PluginFieldProps, type PluginPageProps, type PluginWidgetProps,
} from '@larakit/react';
import './@@ID@@.css';

const api = pluginApi('@@ID@@');

/** The cell of a @@ID@@/color column. */
function Column({ value }: PluginColumnProps) {
  const color = String(value ?? '');
  return <span className="@@ID@@-color"><i style={{ background: color }} aria-hidden />{color}</span>;
}

/** The input of a @@ID@@/color field. */
function Field({ id, value, onChange, invalid, describedBy }: PluginFieldProps) {
  const color = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
  return <input id={id} type="color" value={color} aria-invalid={invalid} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} />;
}

/** The @@ID@@/hello widget on the dashboard: what the server's load gave. */
function Widget({ data }: PluginWidgetProps) {
  return <p>{String(data.text ?? '')}</p>;
}

/** /{panel}/@@ID@@/hello. */
function Page({ data }: PluginPageProps) {
  const [answer, setAnswer] = useState('');
  const ask = () => api('/hello').then((r) => setAnswer((r as { text: string }).text), (e: Error) => setAnswer(e.message));
  return (
    <div className="surface">
      <p>{String(data.text ?? '')}</p>
      <button type="button" className="btn" onClick={ask}>Ask the server</button>
      <p role="status">{answer}</p>
    </div>
  );
}

export default () => definePlugin({
  id: '@@ID@@',
  columns: { color: Column },
  fields: { color: Field },
  widgets: { hello: Widget },
  pages: { hello: Page },
});

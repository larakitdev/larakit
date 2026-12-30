import type { PageProps } from '@larakit/react';

export default function Greeting({ data, run }: PageProps<{ message: string }>) {
  return (
    <div className="surface space-y-4 p-4">
      <p>{data.message}</p>
      <button type="button" className="btn" onClick={() => run('greet', { text: 'Ada' })}>Greet</button>
    </div>
  );
}

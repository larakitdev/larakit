import type { FormRecord } from '@larakit/core';
import type { ResourcePageProps } from '@larakit/react';

export default function Edit({ data, Default }: ResourcePageProps<FormRecord, { words: number }>) {
  return (
    <div className="space-y-4">
      <p className="muted text-sm">{data.words} words</p>
      <Default />
    </div>
  );
}

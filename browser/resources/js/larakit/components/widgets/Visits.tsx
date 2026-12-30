import type { ComponentWidgetProps } from '@larakit/react';

export default function Visits({ data }: ComponentWidgetProps) {
  return <p>{String(data.today)} visits today</p>;
}

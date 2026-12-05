import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { larakit, Part, type ColumnCellProps } from './components';

afterEach(cleanup);

/** Larakit's drawing of a part, as `Default`. */
function Plain({ value, partKey }: { value: string; partKey?: string }) {
  return <span data-key={partKey}>{value}</span>;
}

/** An application's component that wraps Larakit's drawing in one line. */
function Wrapped(props: ColumnCellProps<{ icon: string }, string>) {
  return <b title={props.data.icon}><props.Default {...props} /></b>;
}

describe('a part', () => {
  it('is Larakit\'s drawing without a component', () => {
    render(<Part partKey="orders.status" props={{ value: 'paid' }} Default={Plain} />);
    expect(screen.getByText('paid').dataset.key).toBe('orders.status');
  });

  it('is the application\'s component, which gets data and the default', () => {
    larakit({ components: { './larakit/components/Wrapped.tsx': { default: Wrapped } } });
    render(<Part name="Wrapped" data={{ icon: 'truck' }} partKey="orders.status" props={{ value: 'paid' }} Default={Plain} />);
    const own = screen.getByTitle('truck');
    expect(own.tagName).toBe('B');
    expect(own.textContent).toBe('paid');
    expect(screen.getByText('paid').dataset.key).toBe('orders.status');
  });

  it('says plainly when the application has no such file', () => {
    render(<Part name="Nope" partKey="x" props={{ value: 'paid' }} Default={Plain} />);
    expect(screen.getByRole('alert').textContent).toContain('resources/js/larakit/components/Nope.tsx');
  });
});

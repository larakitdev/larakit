import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { larakit, larakitReady, Part, type ColumnCellProps } from './components';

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

  it('loads the application\'s lazy components as soon as app.tsx names them, in the browser too', async () => {
    let loads = 0;
    larakit({ components: { './larakit/components/Early.tsx': () => { loads++; return Promise.resolve({ default: Wrapped }); } } });
    expect(loads).toBe(1);
    await act(() => larakitReady());
    // Drawn on a later click, it is there at once: no frame with Larakit's own drawing in its place.
    render(<Part name="Early" data={{ icon: 'bolt' }} partKey="x" props={{ value: 'paid' }} Default={Plain} />);
    expect(screen.getByTitle('bolt').textContent).toBe('paid');
  });

  it('never shows Larakit\'s drawing while the application\'s component is still loading', async () => {
    let done!: (m: { default: typeof Wrapped }) => void;
    const slow = new Promise<{ default: typeof Wrapped }>((r) => { done = r; });
    larakit({ components: { './larakit/components/Slow.tsx': () => slow } });
    render(<Part name="Slow" data={{ icon: 'clock' }} partKey="x" props={{ value: 'paid' }} Default={Plain} />);
    expect(screen.queryByText('paid')).toBeNull();
    await act(async () => { done({ default: Wrapped }); await slow; });
    expect((await screen.findByTitle('clock')).textContent).toBe('paid');
  });
});

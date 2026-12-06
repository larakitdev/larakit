import { describe, expect, it } from 'vitest';
import { component, componentName, larakit } from './components';

describe('the application components', () => {
  it('names a file as .component(...) does', () => {
    expect(componentName('./larakit/components/OrderSection.tsx')).toBe('OrderSection');
    expect(componentName('../js/larakit/components/orders/Header.jsx')).toBe('orders/Header');
    expect(componentName('./Other.tsx')).toBe('Other');
  });

  it('finds what app.tsx gave, eager or lazy', () => {
    const Eager = () => null;
    larakit({ components: {
      './larakit/components/Eager.tsx': { default: Eager },
      './larakit/components/orders/Lazy.tsx': () => Promise.resolve({ default: Eager }),
    } });
    expect(component('Eager')).toBe(Eager);
    expect(component('orders/Lazy')).not.toBeNull();
    expect(component('orders/Lazy')).toBe(component('orders/Lazy'));
    expect(component('Missing')).toBeNull();
  });
});

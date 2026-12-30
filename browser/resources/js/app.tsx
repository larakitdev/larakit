import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { larakit } from '@larakit/react';
import stars from './larakit/plugins/stars';

larakit({ components: import.meta.glob('./larakit/components/**/*.tsx'), plugins: [stars()] });

void createInertiaApp({ progress: { color: '#4f46e5' } });

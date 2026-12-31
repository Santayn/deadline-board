import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const nodeGlobals = Object.fromEntries(
  ['process', 'console', 'fetch', 'URL', 'Buffer', 'AbortSignal'].map((name) => [name, 'readonly']),
);

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'reports/', 'website/', '.gitlab-ci-local/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: { globals: nodeGlobals },
    rules: {
      eqeqeq: 'error',
      'prefer-const': 'error',
      complexity: ['warn', 12],
      // Предупреждение не роняет пайплайн, но видно в виджете Code Quality в MR.
      'no-warning-comments': ['warn', { terms: ['todo', 'fixme'] }],
    },
  },
);

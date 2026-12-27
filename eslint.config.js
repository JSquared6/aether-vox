import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/**
 * Which folders in src/ each folder must not import from. This is the table in docs/ARCHITECTURE.md.
 * "react" is listed too: these parts must work without a screen.
 */
const FORBIDDEN = {
  components: [],
  hooks: ['components'],
  instrument: ['components', 'hooks', 'hunt', 'data', 'content', 'react'],
  hunt: ['components', 'hooks', 'instrument', 'audio', 'data', 'device', 'react'],
  audio: ['components', 'hooks', 'hunt', 'instrument', 'data', 'device', 'react'],
  data: ['components', 'hooks', 'hunt', 'instrument', 'audio', 'device', 'content', 'react'],
  device: ['components', 'hooks', 'hunt', 'instrument', 'audio', 'data', 'content', 'react'],
  content: ['components', 'hooks', 'hunt', 'instrument', 'audio', 'data', 'device', 'react'],
};
/** Shared by all folders: App.jsx uses the parts, never the other way round, and data/ is entered through its index. */
const NOT_FROM_OUTSIDE = {
  regex: 'App\\.jsx$|\\./data/(?!index\\.js$)',
  message: 'Import saved data through data/index.js, and nothing from App.jsx.',
};
const folderRules = Object.entries(FORBIDDEN).map(([folder, forbidden]) => ({
  files: [`src/${folder}/**`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...forbidden.map((name) => ({
            regex: name === 'react' ? '^react' : `^(\\.\\./)+${name}/`,
            message: 'See "Which part may use which" in docs/ARCHITECTURE.md.',
          })),
          NOT_FROM_OUTSIDE,
        ],
      },
    ],
  },
}));

export default [
  { ignores: ['dist', 'node_modules', 'api-docs', 'src/browser.d.ts'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, ...globals.serviceworker, __APP_VERSION__: 'readonly' },
    },
    plugins: { react, 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      'react/jsx-uses-vars': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // Numbers inside functions need a name. Constants at the top of a file already have one.
    files: ['src/**/*.{js,jsx}', 'scripts/**/*.mjs'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            ':function :not(JSXExpressionContainer) > Literal[raw=/^(?!(0|0\\.5|1|2|10|60|180|1000|1024)$)[0-9.]+$/]',
          message: 'Give this number a name: move it to a constant at the top of the file.',
        },
      ],
      complexity: ['error', 12],
    },
  },
  {
    // Every function at the top level of a file says what it does, and its tags match its code.
    // The types themselves are checked by `npm run types`.
    files: ['src/**/*.{js,jsx}'],
    plugins: { jsdoc },
    settings: { jsdoc: { mode: 'typescript' } },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: { FunctionDeclaration: true },
          contexts: [
            'Program > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
            'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
          ],
        },
      ],
      'jsdoc/require-description': ['error', { contexts: ['FunctionDeclaration'] }],
      'jsdoc/check-param-names': ['error', { checkDestructured: false }],
      'jsdoc/check-tag-names': 'error',
      'jsdoc/require-param': ['error', { checkDestructured: false }],
      'jsdoc/require-param-type': 'error',
      'jsdoc/require-returns-type': 'error',
    },
  },
  ...folderRules,
];

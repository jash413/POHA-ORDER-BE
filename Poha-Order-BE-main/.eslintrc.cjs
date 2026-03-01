module.exports = {
  root: true,
  env: { node: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
    'plugin:import/errors',
    'plugin:import/warnings',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['import', 'simple-import-sort'],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'codegen*.*', '*.config.*', 'logs'],
  settings: {
    'import/extensions': ['.js', '.jsx'],
    'import/resolver': {
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
      },
    },
  },
  rules: {
    'no-var': 'error',
    'prefer-const': 'error',
    'no-undef': 'error',
    'no-shadow': 'warn',
    'one-var-declaration-per-line': 'error',
    'operator-assignment': 'error',
    'no-const-assign': 'error',
    'no-multi-assign': 'error',
    'no-plusplus': 'warn',
    'id-length': 0,
    'new-cap': [
      'error',
      {
        newIsCap: true,
        capIsNew: false,
        properties: true,
        newIsCapExceptions: [],
        capIsNewExceptions: ['@'], // Ignore decorators
      },
    ],
    'no-restricted-globals': 'error',
    'no-shadow': 'off',
    '@typescript-eslint/no-shadow': ['error'],
    'no-use-before-define': [
      'warn',
      {
        functions: false,
        allowNamedExports: true,
      },
    ],

    // exclude unused parameters from errors
    'no-unused-vars': [
      'error',
      {
        args: 'none',
        varsIgnorePattern: '^_',
      },
    ],

    // Classes
    'no-useless-constructor': 'error',
    'no-dupe-class-members': 'error',

    // Functions
    'no-prototype-builtins': 'warn',
    'prefer-arrow-callback': 'error',
    'no-loop-func': 'error',
    'no-console': 'warn',
    'no-eval': 'error',
    'prefer-rest-params': 'warn',
    'no-new-func': 'error',
    'no-param-reassign': 'warn',
    'no-confusing-arrow': 'error',

    // Objects
    'prefer-destructuring': 'warn',
    'no-new-object': 'error',
    'object-shorthand': 'warn',
    'prefer-spread': 'error',
    'dot-notation': 'error',
    'no-new-wrappers': 'error',

    // Arrays
    'no-array-constructor': 'error',
    'array-callback-return': 'error',
    'no-iterator': 'error',
    'no-restricted-syntax': 'error',
    // Blocks
    'no-fallthrough': 'warn',
    'no-case-declarations': 'error',
    'no-else-return': 'error',

    // Comparison
    eqeqeq: 'error',
    'no-unneeded-ternary': 'error',
    'no-nested-ternary': 'error',
    'no-mixed-operators': 'warn',

    // Strings
    'prefer-template': 'error',
    'no-useless-escape': 'error',
    'template-curly-spacing': 'error',

    // Imports
    'import/no-duplicates': 'error',
    'import/no-mutable-exports': 2,
    'import/prefer-default-export': 'off',
    'import/first': 2,
    'import/no-webpack-loader-syntax': 2,
    'simple-import-sort/imports': [
      'error',
      {
        // The default grouping, but with no blank lines.
        groups: [['^\\u0000', '^@?\\w', '^', '^\\.']],
      },
    ],

    'wrap-iife': ['error', 'any'],

    // Hooks
    '@typescript-eslint/ban-ts-comment': 'off',
    '@typescript-eslint/no-explicit-any': 'off',

    'import/extensions': [
      'error',
      'ignorePackages',
      {
        js: 'never',
        jsx: 'never',
        ts: 'never',
        tsx: 'never',
        mjs: 'never',
      },
    ],
    'arrow-body-style': 'off',
    'no-plusplus': 'off',
    'spaced-comment': 'off',
    'consistent-return': 'off',
    'prefer-destructuring': 'off',

    'no-param-reassign': 'off',
    'jsx-a11y/anchor-is-valid': 'off',
    'perfectionist/sort-imports': 'off',
    'import/order': 'off',
    'no-useless-escape': 'off',
    'object-shorthand': 'off',
    'no-else-return': 'off',
    'no-restricted-syntax': 'off',
    'perfectionist/sort-interfaces': 'off',
    'no-console': 'error',
    'comma-dangle': [2, 'only-multiline'],
    'import/prefer-default-export': 'off',
    'max-len': 'off',
    'no-trailing-spaces': 'warn',
    quotes: [2, 'single', { avoidEscape: true }],

    '@typescript-eslint/no-non-null-assertion': 'off',
    semi: ['warn', 'always'],
    'template-curly-spacing': 'off',
    'no-duplicate-imports': 'error',

    '@typescript-eslint/ban-ts-ignore': 'off',
    'import/no-absolute-path': 'off',
  },
};

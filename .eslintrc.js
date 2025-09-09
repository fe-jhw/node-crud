module.exports = {
  env: {
    node: true,
    es2022: true,
    jest: true
  },
  extends: [
    'standard'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  settings: {
    'import/resolver': {
      node: {
        paths: ['src'],
        extensions: ['.js']
      }
    }
  },
  rules: {
    'no-console': 'off',
    'no-underscore-dangle': 'off',
    'import/extensions': 'off',
    'max-len': ['error', { code: 120 }],
    'no-param-reassign': ['error', { props: false }],
    'no-multi-spaces': 'off',
    'no-unused-vars': 'warn'
  }
}

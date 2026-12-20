import nextVitals from 'eslint-config-next/core-web-vitals'
import eslint from '@eslint/js'

export default [
  eslint.configs.recommended,
  ...nextVitals,
]
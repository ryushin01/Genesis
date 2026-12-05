/** @type {import("stylelint").Config} */
const config = {
  extends: ['stylelint-config-standard'],
  rules: {
    // Next.js가 해석하는 문자열 형태(@import './fonts/…')를 유지합니다.
    'import-notation': 'string',
    // iOS Safari는 접두사 없는 text-size-adjust를 지원하지 않아 접두사를 유지합니다.
    'property-no-vendor-prefix': [true, { ignoreProperties: ['text-size-adjust', '-webkit-text-size-adjust'] }],
  },
  ignoreFiles: [
    '**/node_modules/**',
    '.next/**',
    '.wrangler/**',
    'out/**',
    'public/storybook/**',
    'storybook-static/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    '.lighthouseci/**',
    // pnpm fonts가 만드는 글꼴 CSS(한 줄에 한 글꼴 정의)
    'src/_app/styles/fonts/**',
    'public/fonts/**',
  ],
};

export default config;

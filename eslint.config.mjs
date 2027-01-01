// ESLint 설정(flat config): 배열의 뒤 항목이 앞 항목을 덮어씁니다(pnpm lint).
// Next 권장 규칙(Core Web Vitals 포함) + TypeScript 규칙 + 접근성 규칙(jsx-a11y) 순으로 쌓고, 서식은 Prettier에 맡깁니다.
import next from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const config = [
  ...next,
  ...nextTs,
  {
    ignores: [
      '.next/**',
      '.wrangler/**',
      'storybook-static/**',
      'public/storybook/**',
      'playwright-report/**',
      'test-results/**',
      'coverage/**',
      '.lighthouseci/**',
      'next-env.d.ts',
    ],
  },
  // 이 사이트는 일부러 일반 링크(<a href="/main">)를 쓰는 곳이 있습니다(404·오류 화면: 번들 크기, 앱 상태 새로 시작). 그래서 "next/link를 쓰라"는 규칙을 끕니다.
  { rules: { '@next/next/no-html-link-for-pages': 'off' } },
  // 인트로 머리글(40px)과 로딩 화면(36px)의 로고는 next/image(최적화 런타임, 번들 예산 초과) 대신 <img>를 씁니다.
  // 두 파일의 이 규칙만 끕니다(주석으로 줄마다 끄지 않도록 옮김, 2026-12-23 결정).
  {
    files: ['src/_pages/intro/ui/IntroExperience.tsx', 'src/_pages/intro/ui/IntroLoader.tsx'],
    rules: { '@next/next/no-img-element': 'off' },
  },
  // eslint-config-next는 jsx-a11y 규칙을 몇 개만 켭니다. 플러그인은 이미 등록되어 있으니 recommended 규칙만 더합니다.
  { files: ['**/*.{jsx,tsx}'], rules: jsxA11y.flatConfigs.recommended.rules },
  // Prettier와 겹치는 서식 규칙을 끕니다(항상 마지막).
  prettier,
];

export default config;

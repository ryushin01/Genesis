# project zero

[![CI](https://github.com/ryushin01/Genesis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/Genesis/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.11.5-8B0000)

다양한 신화관이 얽히고 우주적 규모로 확대되어 전쟁까지 이어지는 대서사시, 소설 **프로젝트 제로**의 홍보 홈페이지입니다.

**[사이트 바로 보기](https://zero.ryushin0.co.kr/)** · **[디자인 시스템(Storybook)](https://zero.ryushin0.co.kr/storybook/index.html)**

> **프로젝트 상태:** 운영 중입니다(버전은 위 배지와 [CHANGELOG](CHANGELOG.md)). 작품의 세계관·인물 자료는 작가가 정리하는 대로 더할 예정이라 기록 보관소 구역은 콘텐츠가 완성될 때까지 숨겨 두었고, 인트로 문구는 작품 요약에서 뽑은 초안입니다. 자료가 오면 [개발 가이드](docs/DEVELOPMENT.md#작품-내용-바꾸기)에 적은 파일만 바꿉니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

| 인트로: 첫 화면                                                                                                        | 인트로: 신화                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| ![진홍 결정 불사조의 날개가 화면을 가득 채운 위로 project zero 제목이 놓인 인트로 첫 화면](docs/images/intro-hero.jpg) | ![별이 가득한 우주에서 태양을 향해 날개를 뻗은 진홍 결정 불사조 위에 놓인 myths 문구](docs/images/intro-myth.jpg) |

| 인트로: 전쟁                                                                                                   | 인트로: 마지막                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| ![유성과 혜성이 쏟아지는 우주에서 태양 아래로 날아가는 진홍 결정 불사조와 war 문구](docs/images/intro-war.jpg) | ![어두워진 우주에서 깃털이 내려앉은 자리에 나타난 붉은 불사조 로고와 그 아래의 메인으로 들어가기 버튼](docs/images/intro-zero.jpg) |

| 메인: 서사 (스크롤)                                                                                                            | 모바일 서사                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| ![흰 화면에 고정된 서사 문장에서 앞 단어들은 또렷하고 뒤 단어들은 아직 흐릿하게 번져 있는 장면](docs/images/main-prologue.jpg) | <img src="docs/images/mobile-prologue.jpg" alt="모바일에서 서사 문장의 앞 두 줄은 또렷하고 나머지 줄은 아직 흐릿한 장면" width="240"> |

| 메인                                                                                                 | 세 개의 흐름                                                                                      |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| ![흰 바탕에 넓게 벌어진 검은 소문자로 project zero를 표시한 메인 첫 화면](docs/images/main-hero.jpg) | ![검은 바탕의 흰 카드에 우주를 뜻하는 궤도 선화를 넣은 구조 화면](docs/images/main-structure.jpg) |

## 주요 기능

| 화면         | 내용                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 인트로 `/`   | 스크롤에 따라 진홍 결정 불사조가 태양을 향해 날아가고(레퍼런스의 비행 궤적·카메라·날갯짓) → 우주 → 전쟁 → 태양에 닿아 터진 뒤, 결정 깃털 하나가 빛줄기를 끌며 화면 가운데로 내려와 로고로 바뀌는 적색 WebGL 장면. 여러 겹의 별(시차)·성운·먼 은하·우주 먼지, 코로나·플레어의 태양, 장면별 색 보정. 로딩 화면, 현재 장 이름 칩(누르면 장 바로가기 목록, 지금 장은 주소 `/#chapter-war`처럼 남아 그 장부터 열고 공유할 수 있음), 따라오는 커서 원. 맨 아래에서 메인으로 이동 |
| 메인 `/main` | 흑백 편집 디자인의 작품 소개: 서사, 세 개의 흐름, 전체 화면 메뉴(기록 보관소는 콘텐츠가 완성될 때까지 숨김). 인트로와 오갈 때 두 화면이 겹쳐 바뀜(뷰 전환). 스크롤하면 제목이 벌어지며 멀어지고, 고정된 서사 문장이 단어마다 또렷해지며, 흐름 카드가 떠오르며 선화가 그려짐(CSS 스크롤 타임라인). 위 가운데 구역 진행 점(지금 구역 표시, 누르면 이동), 첫 화면 아래로 내려가면 나타나는 '맨 위로' 버튼, 맺음 구역의 '링크 공유'(기기 공유 → 복사 → 주소 칸)                |
| 접근성·성능  | 동작 줄이기 대응, 배경 애니메이션 정지(멈추면 그리기도 멈춤), 키보드 조작, 본문 바로가기, 저사양 기기 해상도 자동 조절, 장면 단계별로 보이는 것만 그리기                                                                                                                                                                                                                                                                                                                   |
| 운영         | 한국어 404·오류 화면(다시 시도), 보안 헤더(CSP 등), canonical·Open Graph 공유 그림·robots·sitemap                                                                                                                                                                                                                                                                                                                                                                          |

불사조 비행 장면은 레퍼런스 [storytelling.noomoagency.com](https://storytelling.noomoagency.com/)의 리소스(결정 불사조 모델·날갯짓 클립, 비행·카메라 타임라인, 깃털 모델)를 사용자 허락을 받아 쓰고, 색과 재질은 #8B0000 진홍 결정으로 바꿨습니다. 글과 이야기는 이 작품의 것이며 그 사이트의 문구·로고·소리는 쓰지 않습니다. 흩어지는 작은 깃털은 [“Feathers”](https://sketchfab.com/3d-models/feathers-c987c56694a44559b75ed66429b04ee4) by [victorberdugo1](https://sketchfab.com/victorberdugo1), 로고는 [“Phoenix Logo”](https://sketchfab.com/3d-models/phoenix-logo-8dc1ba8095f1447fac7092d0299add27) by [Suraj-456tyu](https://sketchfab.com/Suraj-456tyu)(모두 CC BY 4.0, 색 변경)입니다. 우주 배경·불길·빛은 셰이더로 그립니다.

## 기술 스택

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-0.187-000000?logo=threedotjs)

| 구분       | 사용 기술                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript 6                                                        |
| 그래픽     | three.js, GLSL 셰이더                                                                                  |
| 스타일     | StyleX, CSS 스크롤 기반 애니메이션                                                                     |
| 아키텍처   | Feature-Sliced Design, Steiger                                                                         |
| 품질       | Vitest, Testing Library, Storybook, Playwright, axe, eslint-plugin-jsx-a11y, size-limit, Lighthouse CI |
| 모니터링   | Sentry(DSN이 있을 때만), web-vitals                                                                    |

## 시작하기

```bash
pnpm install
pnpm dev                     # 개발 서버
pnpm build && pnpm start     # 정적 내보내기(out/)를 만들고 wrangler pages dev로 실행(_headers 적용)
```

`.env` 없이 바로 됩니다(`.env.example`의 `NEXT_PUBLIC_SENTRY_DSN`은 선택이며 없으면 오류 수집을 넣지 않습니다). 3D 모델·글꼴·Storybook이 모두 저장소에 들어 있어, 설치한 뒤에는 인터넷이 없어도 빌드·실행·화면이 그대로입니다. 빌드할 때 Google Fonts에서 글꼴을 받지 않습니다. 3D 모델을 받지 못하거나 WebGL을 쓸 수 없으면 인트로는 같은 글과 적색 CSS 배경으로 뜹니다.

| 명령                               | 설명                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                         | 개발 서버 실행                                                                                                           |
| `pnpm build`                       | 프로덕션 빌드                                                                                                            |
| `pnpm lint` · `pnpm lint:fsd`      | ESLint · FSD 구조 검사(CSS는 `pnpm lint:css`, 서식은 `pnpm format`)                                                      |
| `pnpm typecheck`                   | 타입 검사                                                                                                                |
| `pnpm check`                       | CI와 같은 검사 전체(린트·FSD·타입·커버리지·빌드·E2E·시각 회귀·크기·Lighthouse)를 같은 순서로                             |
| `pnpm test` · `pnpm test:coverage` | 단위·컴포넌트 테스트 · 커버리지(로직 계층 80%, 전체 기준선)                                                              |
| `pnpm e2e`                         | 프로덕션 빌드 E2E 테스트 (오프라인·접근성·Storybook 접근성·성능)                                                         |
| `pnpm visual:docker`               | 시각 회귀 검사를 Linux 브라우저(Playwright 공식 Docker 이미지)로 (`--update-snapshots`로 기준 이미지 다시 만들기)        |
| `pnpm e2e:deployed`                | 배포한 사이트(기본 운영 주소, `E2E_BASE_URL`로 바꿈)에 같은 오프라인 검사                                                |
| `pnpm analyze`                     | 번들 분석 화면(Turbopack `next analyze`, 빌드 결과물은 만들지 않음)                                                      |
| `pnpm size` · `pnpm lhci`          | 번들 크기 예산 · Lighthouse 점수 기준 검사 (먼저 빌드 필요)                                                              |
| `pnpm fonts`                       | 한글 웹 폰트(우아한 세리프) 화면 글자 파일과 조각 다시 만들기 (화면 글자를 바꾼 뒤, `pip install fonttools brotli` 필요) |
| `pnpm screenshots`                 | README 화면 캡처(인트로·메인·모바일)와 공유 그림 다시 만들기 (먼저 서버 실행)                                            |
| `pnpm og-image`                    | 인트로 첫 화면 캡처로 공유 그림(Open Graph, 1200×630)만 다시 만들기                                                      |
| `pnpm storybook`                   | Storybook 실행                                                                                                           |

## 프로젝트 구조

```text
src/
├── app/            # Next 라우트 (재내보내기만)
├── _app/           # 루트 레이아웃, 전역 스타일, 오류 화면, 모니터링, robots·sitemap
├── _pages/
│   ├── intro/      # WebGL 인트로 (model: 문구·타임라인, lib: 장면·셰이더)
│   ├── main/       # 흑백 메인 페이지
│   └── not-found/  # 404 화면
└── shared/         # 사이트 설정, 공통 훅, 안내 화면(ui)
public/models/      # 불사조·비행 타임라인·깃털·로고 3D 파일(glTF)과 라이선스
public/intro/       # 동작 줄이기용 정지 장면·결말 이미지
public/fonts/       # 한글 글꼴 나머지 조각과 라이선스
scripts/            # 레퍼런스 리소스 줄이기(build-reference-assets), 한글 웹 폰트 만들기(fonts/), 화면 캡처·공유 그림
```

## 문서

| 문서                                            | 내용                                                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| [개발 가이드](docs/DEVELOPMENT.md)              | 문구 교체, 인트로 장면 조정, 디자인 기준, 보안 헤더·검색·품질 예산                      |
| [3D 모델 교체하기](docs/CUSTOM_MODELS.md)       | glTF를 `public/models/custom/`에 넣어 불사조·깃털·로고 바꾸기                           |
| [아키텍처](docs/ARCHITECTURE.md)                | 구성, 폴더 구조(FSD), 동작 규칙                                                         |
| [시퀀스 다이어그램](docs/sequence-diagrams.md)  | 인트로 장면 준비, 스크롤에 따른 장면 진행과 메인 이동, 메인의 진행 점·맨 위로·링크 공유 |
| [디자인 시스템](docs/DESIGN_SYSTEM.md)          | 색·글꼴·간격 토큰, 테마, 공용 컴포넌트, 움직임·접근성 기준                              |
| [배포](docs/DEPLOYMENT.md)                      | Cloudflare Pages 배포·환경 변수·되돌리기                                                |
| [운영 매뉴얼](docs/RUNBOOK.md)                  | 장애 시나리오별 조치                                                                    |
| [결정 기록](docs/adr/)                          | 주요 기술 선택                                                                          |
| [로드맵](ROADMAP.md) · [보안 정책](SECURITY.md) | 방향과 취약점 제보                                                                      |
| [CHANGELOG](CHANGELOG.md)                       | 버전 기록                                                                               |

## 웹 폰트

| 글꼴                         | 쓰는 곳                     | 굵기                   |
| ---------------------------- | --------------------------- | ---------------------- |
| Cormorant Unicase            | 인트로 영문·숫자            | 400·700                |
| Forum                        | 메인(홍보 사이트) 영문·숫자 | 400                    |
| JetBrains Mono               | 기록·수치                   | 100~800 가변           |
| 우아한 세리프 (GenesisSerif) | 한글 제목·본문              | Regular(400)·Bold(700) |

저작자·라이선스·원본은 아래 출처 표에 있습니다. 모두 같은 사이트에서 제공합니다(외부 글꼴 CDN 없음). 우아한 세리프는 화면에 쓰는 한글만 담은 파일(굵기마다 약 6KB)을 첫 화면 CSS와 함께 받고, 나머지 한글은 글자 묶음별 조각(`public/fonts/genesis-serif`)으로 나눠 페이지를 다 받은 뒤 붙입니다. 예약 글꼴 이름(우아한세리프·GraceSerif)이 있어 줄인 파일의 이름은 GenesisSerif로 바꿨습니다. 화면 글자가 바뀌면 `pnpm fonts`로 다시 만듭니다. 라이선스 원문은 `public/fonts/genesis-serif/LICENSE.txt`에 있습니다. 한글 문장에 영문이 섞이면 그 화면의 영문 글꼴(인트로 Cormorant Unicase 700, 메인 Forum)로 그려집니다. 영문 글꼴 파일과 라이선스(`OFL.txt`)는 `src/_app/styles/fonts`에 있습니다.

## 출처

| 자료                                                                                                                                                                                                      | 저작자                             | 사용 허락   | 원본                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| storytelling.noomoagency.com 리소스(사용자 허락): 결정 불사조 모델·날갯짓 클립(`phoenix-crystal.glb`, 속성 줄임·재질 변경), 비행·카메라 타임라인(`phoenix-flight*.glb`), 결정 깃털(`phoenix-feather.glb`) | Noomo Agency                       | 사용자 허락 | [storytelling.noomoagency.com](https://storytelling.noomoagency.com/)                      |
| “Feathers” 3D 모델 (터진 뒤 흩어지는 작은 깃털, 색 변경)                                                                                                                                                  | victorberdugo1                     | CC BY 4.0   | [Sketchfab](https://sketchfab.com/3d-models/feathers-c987c56694a44559b75ed66429b04ee4)     |
| “Phoenix Logo” 3D 모델 (로고, 색 변경)                                                                                                                                                                    | Suraj-456tyu                       | CC BY 4.0   | [Sketchfab](https://sketchfab.com/3d-models/phoenix-logo-8dc1ba8095f1447fac7092d0299add27) |
| “Eclipse flare” 아이콘 (파비콘·로고, 금색 #c99a2e로 칠함)                                                                                                                                                 | Lorc (game-icons.net)              | CC BY 3.0   | [game-icons.net](https://game-icons.net/1x1/lorc/eclipse-flare.html)                       |
| Cormorant Unicase 글꼴 (인트로, 라틴만 담음)                                                                                                                                                              | The Cormorant Project Authors      | SIL OFL 1.1 | [CatharsisFonts/Cormorant](https://github.com/CatharsisFonts/Cormorant)                    |
| Forum 글꼴 (메인, 라틴만 담음)                                                                                                                                                                            | Denis Masharov                     | SIL OFL 1.1 | [google/fonts](https://github.com/google/fonts/tree/main/ofl/forum)                        |
| JetBrains Mono 글꼴                                                                                                                                                                                       | The JetBrains Mono Project Authors | SIL OFL 1.1 | [JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono)                      |
| 우아한 세리프 글꼴 (필요한 글자만 담고 이름을 GenesisSerif로 바꿈)                                                                                                                                        | 이희배(페어 타입 파운드리)         | SIL OFL 1.1 | [Pear Type Foundry](https://www.peartype.kr/font.html?id=elegant-serif)                    |

아이콘의 라이선스는 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)입니다. 모델별 라이선스 원문은 `public/models/*-license.txt`에 함께 있습니다. `public/models/custom/`에 교체 모델을 넣으면 이 표에 행을 더하고 원문을 `public/models/custom/<파일 이름>-license.txt`로 둡니다. 불길·빛·배경은 셰이더로 직접 그렸습니다.

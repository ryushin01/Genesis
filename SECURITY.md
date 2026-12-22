# 보안 정책

## 취약점 제보

- 저장소의 **Security 탭 → Report a vulnerability**(비공개 제보)로 알려 주세요. 공개 이슈에 취약점 내용을 쓰지 마세요.
- 재현 방법과 영향 범위를 적어 주시면 확인한 뒤 수정 버전을 릴리스하고 `CHANGELOG.md`에 남깁니다.

## 지원 버전

가장 최근에 릴리스한 버전(`package.json`의 `version`)만 고칩니다.

## 비밀값

- 서버·DB·로그인이 없는 정적 홍보 사이트라 비밀값이 없습니다. `.env*`는 커밋하지 않고, `.env.example`에는 이름 `NEXT_PUBLIC_SENTRY_DSN`만 있습니다. 이 값은 공개해도 되는 수집 주소라 `NEXT_PUBLIC_`을 씁니다.
- 비밀값을 `NEXT_PUBLIC_*`에 넣지 않습니다.

## 응답 헤더(`public/_headers`, Cloudflare Pages)

- CSP는 정적 페이지(`○ Static`)를 지키려고 nonce 없이 씁니다. 다른 출처의 스크립트, 플러그인(`object-src`), `base`·폼 전송 주소, 프레임 끼워 넣기(`frame-ancestors 'none'`)를 막습니다.
- `'wasm-unsafe-eval'`(meshopt 디코더)과 `blob:`(glTF 텍스처)을 지우면 3D 장면이 뜨지 않습니다.
- 그 밖에 `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`(카메라·마이크·위치 등 차단)를 붙입니다. `/storybook`만 같은 출처 프레임을 위해 `SAMEORIGIN`입니다.
- `Strict-Transport-Security: max-age=31536000`(1년)으로 브라우저가 HTTPS로만 접속하게 합니다. `includeSubDomains`(ryushin0.co.kr의 다른 하위 도메인까지 묶임)와 `preload`(되돌리기 어려움)는 대표 결정 없이 넣지 않습니다.
- E2E가 모든 테스트에서 CSP 위반 콘솔 오류가 없는지 확인합니다. 새 외부 출처를 쓰면 CSP에 더합니다.

## 수집과 서드파티

- Sentry에는 오류 내용만 보내고 사용자 정보·쿠키·헤더·쿼리 문자열·세션·브레드크럼·콘솔 기록은 모으지 않습니다. DSN이 없으면 방문자가 Sentry 청크를 받지 않습니다.
- 외부 글꼴·CDN을 쓰지 않습니다(`next/font/local`, 저장소 파일). 3D 모델은 CC BY 4.0이며 출처 표기를 지우지 않습니다.
- 의존성은 Dependabot이 PR로 올리고, 검사를 통과한 것만 ryushin01 커밋으로 병합합니다.

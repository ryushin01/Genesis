# 3D 모델 교체하기 (glTF 폴더에 넣기)

인트로 장면의 3D 모델은 `public/models/custom/` 폴더에 glTF 파일을 넣기만 하면 바뀝니다. 코드나 목록을 고칠 필요가 없습니다.
폴더에 파일이 없거나, 파일이 망가져 읽지 못하면 저장소에 든 기본 모델(`public/models/*.glb`)을 그대로 씁니다(오프라인에서도 동작).

## 1. 넣을 폴더와 파일 이름

폴더: `public/models/custom/`

| 파일 이름(`.glb` 또는 `.gltf`) | 바뀌는 것                                  | 기본 모델                           |
| ------------------------------ | ------------------------------------------ | ----------------------------------- |
| `phoenix`                      | 장면 내내 나는 불사조(첫 장면의 날개 포함) | `public/models/phoenix-crystal.glb` |
| `crystal-feather`              | 불사조가 변해 내려오는 큰 결정 깃털        | `public/models/phoenix-feather.glb` |
| `feathers`                     | 터진 자리에서 흩어지는 작은 깃털           | `public/models/feathers.glb`        |
| `logo`                         | 마지막에 나타나는 로고                     | `public/models/phoenix-logo.glb`    |

- 예: `public/models/custom/phoenix.glb`, `public/models/custom/logo.gltf`
- 이름은 위의 네 가지만 알아봅니다(확장자 대소문자는 상관없음). 다른 이름의 파일은 무시합니다.
- 같은 부품에 `.glb`와 `.gltf`가 함께 있으면 `.glb`를 씁니다.
- `.gltf`는 옆에 둔 `.bin`·텍스처를 같은 폴더에서 찾습니다. 파일 하나로 끝나는 `.glb`를 권합니다.
- 비행 타임라인(`phoenix-flight*.glb`)은 모델이 아니라 Blender 애니메이션 기록이라 이 방법으로 바꾸지 않습니다.

## 2. 적용 절차

1. 파일을 `public/models/custom/`에 넣습니다.
2. 개발 서버(`pnpm dev`)는 페이지를 새로 고치면 바로 씁니다. 다시 띄울 필요가 없습니다.
3. 배포본은 다시 빌드해야 들어갑니다. 정적 사이트라 빌드할 때 폴더를 읽어 HTML에 주소를 넣기 때문입니다.
   - 파일을 커밋해 PR로 `main`에 병합하면 `deploy.yml`이 빌드·배포합니다(저장소 Git 규칙대로).
   - 로컬 확인: `pnpm build && pnpm start`.
4. 출처·라이선스를 기록합니다(아래 5절).

## 3. 대체 동작

- 파일이 없음 → 기본 모델.
- 받기 실패(404 등)·해석 실패(망가진 파일, 지원하지 않는 압축) → 기본 모델로 바꾸고 브라우저 콘솔에 `Custom model failed, using the default model instead: …` 경고를 남깁니다.
- 그래도 장면을 띄우지 못하면(WebGL 없음 등) 지금처럼 CSS 배경과 글자로만 보여 줍니다. 동작 줄이기 설정에서는 원래대로 3D를 띄우지 않습니다.

## 4. 크기·방향·위치 규칙

장면이 크기와 위치는 자동으로 맞춥니다. 방향은 모델을 내보낼 때 맞춰 주세요.

| 부품              | 자동으로 하는 것                                                       | 내보낼 때 맞출 것                                                                                  |
| ----------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `phoenix`         | 날개 폭(가로·앞뒤 중 큰 쪽)을 3.76으로 맞추고 몸의 가운데를 원점에 둠  | glTF 기준 위가 +Y, 머리가 +Z, 날개가 X축. 애니메이션이 있으면 첫 클립을 날갯짓으로 재생(아래 참고) |
| `crystal-feather` | 가장 긴 변을 0.54로 맞추고 가운데를 원점에 둠                          | 깃대가 Y축(세로)                                                                                   |
| `feathers`        | 모양을 길이 1로 맞춤. 노멀이 없으면 계산함                             | 깃대가 Y축. 메시 이름이 `feather_a…`·`feather_b…`면 두 모양으로, 아니면 모든 메시를 한 모양으로 씀 |
| `logo`            | 높이를 장면 기준 크기로 맞추고 가운데를 원점에 둠, 색은 #8B0000 계열로 | 정면이 +Z, 위가 +Y                                                                                 |

- 재질: 불사조·결정 깃털은 진홍 결정 셰이더, 로고는 적색 계열, 작은 깃털은 깃털 셰이더로 다시 칠합니다. 모델의 원래 색·텍스처는 쓰지 않습니다(디자인 기준: 인트로는 #8B0000 중심).
- 불사조 애니메이션: 클립 이름이 `Idle_MainPose_flying`(비행)·`Wing_CloseUp`(첫 장면)이면 그대로 쓰고, 없으면 첫 클립을 씁니다. 클립이 없으면 정지한 채 타임라인을 따라 움직입니다. 클립 이름을 따로 정하려면 `src/_pages/intro/config/phoenix.config.ts`의 `clips`를 고칩니다.
- 결정 셰이더는 레퍼런스 모델의 `_peaks`·`_thickness` 속성이 있으면 결정 끝·두께 표현을 더합니다. 없으면 얇은 결정처럼 고르게 빛납니다.
- 방향이 틀어져 보이면 Blender 등에서 회전을 적용(Apply Rotation)한 뒤 다시 내보내거나, `phoenix.config.ts`의 `rotation`(라디안)으로 보정합니다.

## 5. 용량·압축과 출처 기록

- 용량: 불사조는 첫 화면 전에 받으므로 **2MB 이하**(기본 모델 약 1.7MB), 나머지는 각 **500KB 이하**를 권합니다.
- 압축은 meshopt만 지원합니다(Draco·KTX2 디코더는 넣지 않았고, CSP도 meshopt 기준). Draco로 압축된 파일은 읽지 못해 기본 모델로 대체됩니다. glTF Transform CLI로 meshopt 압축을 합니다(처음 한 번은 인터넷으로 CLI를 받음):

  ```bash
  npx @gltf-transform/cli meshopt 원본.glb public/models/custom/phoenix.glb
  ```

- 불사조·결정 깃털·로고는 재질을 다시 칠하므로 텍스처가 필요 없습니다. Blender에서 내보낼 때 이미지를 빼면 용량이 크게 줄어듭니다.
- 출처·라이선스: 라이선스 원문은 같은 폴더에 `<파일 이름>-license.txt`(예: `phoenix-license.txt`)로 두고, README의 '출처' 표에 작품명·작가·라이선스·변경 사항을 적습니다. CC BY 모델은 표기를 지우지 않습니다.
- 참고 사이트의 모델은 사용자가 허락한 것만 씁니다(AGENTS.md 5절).

## 6. 구현 위치

- `src/_pages/intro/model/customModels.ts`: 파일 이름 규칙(부품 ↔ 이름), 이름 목록에서 주소 고르기.
- `src/_pages/intro/api/readCustomModels.ts`: 서버(빌드·개발 서버)에서 폴더 읽기.
- `src/_pages/intro/ui/IntroPage.tsx`: 읽은 주소를 장면에 넘기고, 교체한 불사조를 미리 받기.
- `src/_pages/intro/lib/loadPreferred.ts`: 교체 모델 → 실패하면 기본 모델.
- `src/_pages/intro/lib/createPhoenixScene.ts`: `.glb`·`.gltf` 읽기(`.gltf`의 상대 경로 기준은 파일이 있는 폴더).

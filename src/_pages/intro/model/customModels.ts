// 교체 모델(사용자가 public/models/custom에 넣은 glTF) 규칙. 파일 이름으로 어느 부품을 바꿀지 정합니다.
// 폴더를 읽는 일은 서버(빌드)에서 api/readCustomModels가 하고, 여기는 이름 목록에서 주소를 고르는 순수 함수만 둡니다(테스트하기 쉽게).

/** 교체 모델 폴더의 주소(public 기준). public/models/custom/phoenix.glb → /models/custom/phoenix.glb */
export const CUSTOM_MODEL_DIR = '/models/custom';

/** 교체할 수 있는 부품. 키는 MODEL_URLS(assets.ts)의 키와 같습니다. */
export type CustomModelSlot = 'phoenix' | 'feathers' | 'logo' | 'crystalFeather';

/** 부품과 파일 이름(확장자 뺌)의 짝. */
export const CUSTOM_MODEL_FILES: readonly (readonly [CustomModelSlot, string])[] = [
  ['phoenix', 'phoenix'],
  ['feathers', 'feathers'],
  ['logo', 'logo'],
  ['crystalFeather', 'crystal-feather'],
];

/** 넣은 파일이 있는 부품만 주소를 갖습니다. 없는 부품은 기본 모델을 씁니다. */
export type CustomModelUrls = Partial<Record<CustomModelSlot, string>>;

// 앞의 것을 먼저 고릅니다. .glb는 한 파일에 다 들어 있어 .gltf(+ .bin·텍스처)보다 덜 깨집니다.
const EXTENSIONS = ['.glb', '.gltf'];

/** 폴더의 파일 이름 목록에서 부품별 교체 모델 주소를 고릅니다. 확장자는 대소문자를 가리지 않습니다. */
export function pickCustomModels(fileNames: readonly string[]): CustomModelUrls {
  const picked: CustomModelUrls = {};
  for (const [slot, base] of CUSTOM_MODEL_FILES) {
    // find는 확장자 순서(.glb 먼저)대로 찾다가 처음 맞는 파일에서 멈춥니다.
    const file = EXTENSIONS.map((extension) => fileNames.find((name) => name.toLowerCase() === `${base}${extension}`)).find(Boolean);
    if (file) picked[slot] = `${CUSTOM_MODEL_DIR}/${file}`;
  }
  return picked;
}

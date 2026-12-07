/*
 * 인트로 불사조 장면의 설정을 한곳에 모은 파일. 불사조 모델을 바꿀 때는 이 파일만 고칩니다.
 *
 * 장면은 두 겹입니다. ① 타임라인 파일(레퍼런스의 Blender 타임라인)이 비행 궤적·카메라·태양·깃털의 움직임을 정하고,
 * ② 그 위에 불사조 "모델"을 얹습니다. 타임라인의 불사조 노드는 레퍼런스 모델(phoenix-crystal.glb)의 원래 자세·크기를
 * 기준으로 움직이므로, 다른 모델을 넣을 때는 rotation·wingspan으로 그 자세·크기에 맞추고 clips에 날갯짓 클립 이름을 적습니다.
 *
 * FSD(Feature-Sliced Design)에서 config 폴더는 이런 "설정 값"을 두는 자리입니다.
 */

/** 모델 파일 안의 애니메이션(클립) 이름표. 타임라인은 번호로 말하고, 여기서 이름으로 바꿉니다. */
export interface PhoenixClips {
  /** 평소 날갯짓(타임라인 클립 번호 0). */
  flying: string;
  /** 맨 처음 날개를 화면 가득 보여 줄 때의 클립(번호 2). 없으면 flying을 씁니다. */
  closeUp?: string;
  /** 활공(번호 3). 없으면 flying을 씁니다. */
  gliding?: string;
}

/** 불사조 모델 하나의 설정. */
export interface PhoenixModelConfig {
  /** 모델 주소(public 아래). meshopt·양자화로 압축한 glTF 바이너리. */
  url: string;
  /**
   * 날개 폭(장면 단위). 모델의 실제 크기를 이 값에 맞춥니다. 레퍼런스 모델은 약 3.76입니다.
   * 타임라인의 카메라 거리는 이 크기에 맞춰져 있으므로 바꾸면 화면 속 크기가 함께 바뀝니다.
   */
  wingspan: number;
  /** 모델을 타임라인의 자세에 맞추는 회전(라디안, XYZ 오일러). 레퍼런스 모델은 머리가 +z, 날개가 x축입니다. */
  rotation: readonly [number, number, number];
  /** 크기를 맞춘 뒤의 위치 보정(장면 단위). 몸의 중심을 타임라인 노드에 맞춥니다. */
  offset: readonly [number, number, number];
  /** 애니메이션 클립 이름. 타임라인의 클립 번호(Phoenix_animationId)를 이 이름으로 바꿔 재생합니다. */
  clips: PhoenixClips;
  /** 그리지 않을 메시 이름(레퍼런스 원본의 `trail`은 커서 꼬리용 띠라 숨김. 줄인 파일에서는 이미 뺐음). */
  hiddenMeshes: readonly string[];
}

/**
 * 레퍼런스(storytelling.noomoagency.com, 사용자 허락)의 결정 불사조. 노멀·UV를 빼고 줄인 판입니다.
 * `const CRYSTAL: PhoenixModelConfig`처럼 타입을 적어 두면 빠진 항목이나 오타를 바로 알려 줍니다.
 */
const CRYSTAL: PhoenixModelConfig = {
  url: '/models/phoenix-crystal.glb',
  wingspan: 3.76,
  rotation: [0, 0, 0],
  offset: [0, 0, 0],
  clips: { flying: 'Idle_MainPose_flying', closeUp: 'Wing_CloseUp' },
  hiddenMeshes: ['trail'],
};

/** 고를 수 있는 불사조 모델. */
export const PHOENIX_MODELS = { crystal: CRYSTAL } as const;

/** 지금 쓰는 불사조 모델. 사용자가 준 모델로 바꿀 때는 위에 항목을 더하고 여기를 바꿉니다. */
export const PHOENIX_MODEL: PhoenixModelConfig = PHOENIX_MODELS.crystal;

/** 비행 타임라인. 레퍼런스의 cam.glb·cam-mob.glb에 dev.glb의 클립 번호·포인터 영향·어둠 트랙을 합친 파일입니다. */
export const FLIGHT_TIMELINE = {
  desktop: '/models/phoenix-flight.glb',
  /** 세로 화면(화면 비율 1 미만)에서 쓰는 카메라 경로. */
  mobile: '/models/phoenix-flight-mobile.glb',
} as const;

/** 불사조가 깃털로 변해 내려오는 결정 깃털(레퍼런스의 feather.glb). */
export const CRYSTAL_FEATHER_URL = '/models/phoenix-feather.glb';

/** 카메라 시야각(도). 레퍼런스와 같이 25도이고, 스크롤이 빠를수록 최대 10도까지 넓어져 속도감을 냅니다. */
export const CAMERA_FOV = 25;
export const CAMERA_FOV_BOOST = 10;

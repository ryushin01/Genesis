// 인트로 장면이 받는 3D 파일(glb)의 주소 목록.
// 서버 컴포넌트(IntroPage, 미리 받기)와 브라우저의 장면 코드(createPhoenixScene)가 같은 주소를 쓰도록 한곳에 둡니다.
// 주소가 한 글자라도 다르면 미리 받아 둔 파일을 다시 쓰지 못하고 두 번 받게 됩니다.
import { CRYSTAL_FEATHER_URL, FLIGHT_TIMELINE, PHOENIX_MODEL } from '../config/phoenix.config';

/**
 * 주소는 public 폴더 기준입니다(/models/a.glb → public/models/a.glb).
 * 불사조·비행 타임라인·결정 깃털은 레퍼런스(storytelling.noomoagency.com, 사용자 허락) 리소스이고,
 * 작은 깃털·로고는 Sketchfab의 CC BY 4.0 모델입니다(출처는 README의 출처 표).
 */
export const MODEL_URLS = {
  /** 불사조 모델. 어떤 모델을 쓸지는 phoenix.config.ts에서 고릅니다. */
  phoenix: PHOENIX_MODEL.url,
  /** 비행 타임라인(카메라·불사조·태양의 움직임): 가로 화면용과 세로 화면용. */
  flight: FLIGHT_TIMELINE.desktop,
  flightMobile: FLIGHT_TIMELINE.mobile,
  /** 불사조가 변해 내려오는 큰 결정 깃털. */
  crystalFeather: CRYSTAL_FEATHER_URL,
  /** “Feathers” by victorberdugo1. 터진 뒤 흩어지는 작은 깃털. */
  feathers: '/models/feathers.glb',
  /** “Phoenix Logo” by Suraj-456tyu. 마지막에 나타나는 로고. */
  logo: '/models/phoenix-logo.glb',
  // as const: 값을 "문자열 아무거나"가 아니라 "바로 이 글자"로 고정하고 읽기 전용으로 만듭니다. 오타가 타입 오류로 잡힙니다.
} as const;

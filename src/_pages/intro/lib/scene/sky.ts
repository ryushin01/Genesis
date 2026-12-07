// 우주 배경: 화면 전체를 덮는 사각형 한 장에 조각 셰이더(skyFragment)로 별·성운·태양·폭발을 그립니다.
import { Matrix3, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, type Texture, Vector2, type Vector3 } from 'three';
import { skyFragment, skyVertex } from '../shaders';

/** 색 보정 값(장면 전체가 함께 봄). */
export interface GradeUniforms {
  uShadow: { value: Vector3 };
  uHighlight: { value: Vector3 };
  uSaturation: { value: number };
  uExposure: { value: number };
}

/**
 * 배경을 만듭니다(먼 별·은하수·성운·먼 은하·태양·폭발·깃털 빛·로고 잔광).
 * 화소마다 "카메라가 그 방향으로 보는 시선"을 만들어 색을 정하므로, 카메라의 회전(uCamRot)과 시야(uTan)를 매 프레임 넣습니다.
 * mask: 불사조 윤곽 텍스처. 이것으로 불사조 뒤의 빛과 불길을 그립니다.
 * 매개변수 타입의 &는 "두 타입의 속성을 모두 가진 것"(교차 타입)입니다.
 */
export function createSky(mask: Texture, shared: { uTime: { value: number }; uBurn: { value: number } } & GradeUniforms) {
  // 셰이더에 넘길 값들. 처음 값은 임시이고 장면이 매 프레임 채웁니다. 공유 유니폼(shared.*)은 같은 객체를 그대로 씁니다.
  const uniforms = {
    uMaskTex: { value: mask },
    uMaskSize: { value: new Vector2(1, 1) },
    uMaskOn: { value: 1 },
    uRes: { value: new Vector2(1, 1) },
    uTan: { value: new Vector2(0.3, 0.2) },
    uCamRot: { value: new Matrix3() },
    uBird: { value: new Vector2(0.5, 0.5) },
    uTime: shared.uTime,
    uBurn: shared.uBurn,
    uShadow: shared.uShadow,
    uHighlight: shared.uHighlight,
    uSaturation: shared.uSaturation,
    uExposure: shared.uExposure,
    uSunOn: { value: 0 },
    uSunR: { value: 0.05 },
    uSunAt: { value: new Vector2(0, 0.25) },
    uCosmos: { value: 0 },
    uWar: { value: 0 },
    uNova: { value: 0 },
    uDark: { value: 0 },
    uLogo: { value: 0 },
    uNovaAt: { value: new Vector2(0, 0) },
    uLogoAt: { value: new Vector2(0, 0) },
    uFeatherAt: { value: new Vector2(0, 0) },
    uFeatherGlow: { value: 0 },
    uShift: { value: new Vector2(0, 0) },
  };
  // 가로세로 2짜리 사각형. 아래의 직교 카메라(-1~1)로 보면 화면을 정확히 채웁니다.
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    // 배경이라 깊이를 쓰지도 남기지도 않습니다.
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  return {
    scene,
    // 직교 카메라: 원근이 없는 카메라. 화면을 채우는 사각형을 그릴 때 씁니다.
    camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

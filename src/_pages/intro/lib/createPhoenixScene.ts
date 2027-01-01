/*
 * 인트로의 3D 장면을 만들고 매 프레임 그리는 파일(three.js). 이 저장소에서 가장 큰 파일입니다.
 *
 * three.js 기본 용어
 * - Scene(장면): 그릴 물체들을 담는 그릇.  - Camera(카메라): 어디서 어느 쪽을 볼지.
 * - Renderer(렌더러): 장면을 카메라로 본 모습을 <canvas>에 그리는 기계(WebGL = GPU로 그리는 브라우저 기능).
 * - Uniform(유니폼): 자바스크립트가 셰이더(GPU에서 도는 작은 프로그램)에 넘기는 값. { value: … } 꼴입니다.
 *
 * 흐름: ① 모델 받기 → ② 렌더러·부품 만들기 → ③ 셰이더 미리 준비 → ④ 그리기 루프(render) 시작 → ⑤ 깃털·로고는 뒤에서 받아 더하기.
 * 부품(불사조, 별, 하늘, 유성우, 깃털, 로고)은 scene/ 폴더의 파일이 하나씩 만들고, 여기서는 조립하고 매 프레임 값을 넣습니다.
 *
 * 이 파일은 import()로 나중에 따로 받습니다(약 188 kB). 첫 화면 번들에 들어가지 않습니다.
 */
import {
  AmbientLight,
  DirectionalLight,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  LoaderUtils,
  PerspectiveCamera,
  RedFormat,
  Scene,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
// three.js 본체가 아닌 부가 기능은 'three/examples/jsm/…'에서 가져옵니다. meshopt: 모델 파일의 압축을 푸는 디코더, GLTFLoader: glb 파일을 읽는 로더.
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAMERA_FOV, CAMERA_FOV_BOOST, PHOENIX_MODEL } from '../config/phoenix.config';
import { MODEL_URLS } from '../model/assets';
import type { CustomModelUrls } from '../model/customModels';
import { createFollower } from '../model/follow';
import { ease, smoothstep } from '../model/math';
import { createSceneState, flightTime, SCROLL_SCREENS, sampleTimeline } from '../model/timeline';
import { type BirdUniforms, createBird } from './scene/bird';
import { CRYSTAL_FEATHER_SIZE, createCrystalFeather, type CrystalFeather } from './scene/crystalFeather';
import { createDisposer, disposeObject } from './scene/disposer';
import { createMeteorShower, createTrail } from './scene/effects';
import { createFeathers, type Feathers } from './scene/feathers';
import { createFlight } from './scene/flight';
import { createLogo, type Logo } from './scene/logo';
import { createSky } from './scene/sky';
import { createStarfield } from './scene/starfield';
import { fetchModel } from './fetchModel';
import { loadPreferred } from './loadPreferred';

/** 만든 장면을 바깥(IntroExperience)에서 조종하는 손잡이. 장면 안쪽은 숨기고 이 다섯 함수만 내놓습니다. */
export interface PhoenixScene {
  /** 스크롤 진행도(0~1)를 알립니다. */
  setProgress(progress: number): void;
  /** 마우스 위치(화면 가운데 기준 -0.5~0.5)를 알립니다. */
  setPointer(x: number, y: number): void;
  /** 배경 애니메이션을 멈추거나 다시 움직입니다. */
  setPaused(paused: boolean): void;
  /**
   * 화면을 떠나기 시작할 때 그리기를 멈춥니다. 마지막 그림은 캔버스에 그대로 남고, 자원은 dispose가 놓습니다.
   * GPU 없이 그리는 느린 기기에서는 매 프레임이 메인 스레드를 오래 붙잡아, 멈추지 않으면 다음 화면으로 바뀌는 일이 몇 초씩 밀립니다.
   */
  stop(): void;
  /** 장면이 쓴 GPU 자원과 리스너를 모두 놓아 줍니다. */
  dispose(): void;
}

export interface PhoenixSceneOptions {
  /** 장면을 불러온 정도(0~1: 모델 받기 0.8, 부품 만들기·셰이더 준비 0.2)를 알려 줄 함수. 로딩 화면의 원과 백분율에 씁니다. */
  onProgress?: (ratio: number) => void;
  /** 이 신호가 울리면(화면을 떠나면) 받던 모델과 만들던 장면을 멈춥니다. */
  signal?: AbortSignal;
  /** public/models/custom에 넣은 교체 모델 주소(IntroPage가 빌드할 때 읽음). 없거나 읽지 못한 부품은 기본 모델을 씁니다. */
  customModels?: CustomModelUrls;
}

// 깃털·로고용 고정 카메라와 물체 사이의 거리, 도(°)를 라디안으로 바꾸는 값(π/180).
const FX_DISTANCE = 12;
const DEG = Math.PI / 180;
/** 태양의 반지름(장면 단위). 타임라인의 Sun 크기가 곱해집니다. */
const SUN_RADIUS = 0.75;
/** 결말에서 깃털·로고를 화면 가운데보다 조금 위에 두려고 카메라를 내리는 양(장면 단위). */
const FINALE_LIFT = 0.2;

/**
 * 긴 준비 작업 사이에 브라우저가 입력·그리기를 처리할 틈을 줍니다.
 * 자바스크립트는 한 번에 한 가지만 하므로(메인 스레드), 무거운 준비를 한 덩어리로 하면 그동안 화면이 얼어붙습니다.
 * scheduler.yield()가 있는 브라우저는 그것을 쓰고(틈을 준 뒤 가장 먼저 돌아옴), 없으면 setTimeout(0)으로 다음 차례에 이어 갑니다.
 */
function yieldToMain() {
  // 아직 모든 브라우저와 타입 정의에 있는 API가 아니어서, 있는지 확인하며 조심스럽게 꺼냅니다(Reflect.get은 obj[key]와 같음).
  const scheduler: unknown = Reflect.get(globalThis, 'scheduler');
  const next = typeof scheduler === 'object' && scheduler !== null ? Reflect.get(scheduler, 'yield') : undefined;
  if (typeof next === 'function') return Promise.resolve(Reflect.apply(next, scheduler, []));
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/** 렌더러 이름을 읽는 데 필요한 WebGL 컨텍스트의 일부만 적은 타입. 테스트에서 가짜 객체를 넣기 쉽습니다. */
interface RendererInfoSource {
  getExtension(name: 'WEBGL_debug_renderer_info'): { readonly UNMASKED_RENDERER_WEBGL: number } | null;
  getParameter(pname: number): unknown;
}

/**
 * WebGL이 GPU 없이 소프트웨어(CPU)로 그리는지 렌더러 이름으로 판단합니다. 이름을 알 수 없으면 false.
 * 소프트웨어 렌더링은 수십 배 느리므로, 맞으면 처음부터 해상도를 낮춥니다.
 */
export function isSoftwareRenderer(gl: RendererInfoSource) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name: unknown = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  // /…/i: 대소문자를 가리지 않는 정규식. 알려진 소프트웨어 렌더러 이름(SwiftShader, llvmpipe 등)이 들어 있는지 봅니다.
  return typeof name === 'string' && /swiftshader|llvmpipe|software|softpipe|basic render/i.test(name);
}

/**
 * 캔버스에 불사조 장면을 만들어 돌려줍니다(준비가 끝나면 풀리는 Promise).
 * 두 번째 인수의 `= {}`는 옵션을 통째로 생략해도 되게 하는 기본값입니다.
 */
export async function createPhoenixScene(
  canvas: HTMLCanvasElement,
  { onProgress, signal, customModels = {} }: PhoenixSceneOptions = {},
): Promise<PhoenixScene> {
  // 멈춤 신호 두 개를 하나로 묶습니다. abort: 장면을 치울 때(dispose) 우리가 울리는 신호, signal: 화면을 떠날 때 바깥에서 울리는 신호.
  // AbortSignal.any([…])는 그중 하나라도 울리면 함께 울리는 새 신호를 만듭니다. 리스너를 손으로 달고 뗄 필요가 없습니다.
  const abort = new AbortController();
  const leaving = signal ? AbortSignal.any([signal, abort.signal]) : abort.signal;

  // glb 파일을 읽는 로더. 압축(meshopt)을 풀 디코더를 알려 줍니다.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // 주소에서 파일을 받아(fetchModel) three.js 물체로 바꿉니다(parseAsync). .glb와 .gltf 둘 다 읽습니다.
  // 두 번째 인수는 파일이 있는 폴더 주소입니다. .gltf가 옆에 둔 .bin·텍스처를 이 폴더 기준으로 찾습니다.
  const load = async (url: string, progress?: (ratio: number) => void) =>
    loader.parseAsync(await fetchModel(url, leaving, progress), LoaderUtils.extractUrlBase(url));
  // 교체 모델(custom)이 있으면 먼저 읽고, 없거나 망가졌으면 기본 모델(fallback)을 읽습니다.
  const loadSlot = (custom: string | undefined, fallback: string, progress?: (ratio: number) => void) =>
    loadPreferred((url) => load(url, progress), custom, fallback, leaving);

  // 첫 화면에 필요한 세 파일(불사조, 가로·세로 타임라인)을 동시에 받습니다. Promise.all은 모두 끝나면 결과를 배열로 줍니다.
  // 하나씩 await하면 앞의 것이 끝나야 다음을 시작해(워터폴) 느립니다. 깃털과 로고는 장면을 띄운 뒤에 받습니다.
  // 불사조(가장 큼)는 받은 바이트로 0.7까지, 타임라인 둘은 하나를 받을 때마다 0.05를 더합니다.
  let bytes = 0;
  let flightsLoaded = 0;
  const report = () => onProgress?.(bytes * 0.7 + flightsLoaded * 0.05);
  const loadFlight = async (url: string) => {
    const result = await load(url);
    flightsLoaded += 1;
    report();
    return result;
  };
  const loaded = await Promise.all([
    loadSlot(customModels.phoenix, MODEL_URLS.phoenix, (ratio) => {
      bytes = ratio;
      report();
    }),
    loadFlight(MODEL_URLS.flight),
    loadFlight(MODEL_URLS.flightMobile),
  ]);
  const [gltf, flightGltf, flightMobileGltf] = loaded;
  // 받는 사이에 화면을 떠났으면 받은 것을 놓아 주고 AbortError로 끝냅니다.
  if (leaving.aborted) {
    loaded.forEach((item) => disposeObject(item.scene));
    throw new DOMException('장면을 만들기 전에 화면을 떠났습니다.', 'AbortError');
  }
  // ?.(): 함수가 있으면 부릅니다. 모델을 다 받았다고 알립니다.
  onProgress?.(0.8);

  // disposer: 만든 자원을 적어 두었다가 한 번에 놓아 주는 도우미(scene/disposer.ts).
  const disposer = createDisposer();
  // 만드는 도중에 실패하면(WebGL을 쓸 수 없음 등) 그때까지 만든 것을 모두 놓아 주고 오류를 다시 던집니다.
  try {
    return await buildScene();
  } catch (error) {
    disposer.dispose();
    disposeObject(gltf.scene);
    throw error;
  }

  /** 렌더러와 부품을 만들고 그리기 루프를 시작합니다. 아래의 변수들을 클로저로 함께 쓰려고 함수 안의 함수로 둡니다. */
  async function buildScene(): Promise<PhoenixScene> {
    // antialias: 계단 현상을 줄임. high-performance: 그래픽카드가 둘인 기기에서 빠른 쪽을 쓰도록 부탁.
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // 가장 먼저 등록해 가장 나중에 풉니다(disposer는 등록의 반대 순서로 놓음).
    // dispose만으로는 WebGL 컨텍스트가 바로 풀리지 않습니다. forceContextLoss로 바로 놓아야, 장면을 다시 만들 때
    // 컨텍스트가 쌓여 브라우저 한도(보통 16개)에 닿지 않습니다.
    disposer.add(() => {
      renderer.dispose();
      renderer.forceContextLoss();
    });
    // 셰이더가 색 계산을 직접 하므로 three.js의 자동 색 변환을 끕니다.
    renderer.outputColorSpace = LinearSRGBColorSpace;
    // 한 프레임에 장면 셋을 겹쳐 그리므로, 그릴 때마다 화면을 자동으로 지우지 않게 합니다(직접 지움).
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);
    // 좁은 화면(휴대폰)에서는 입자 수와 해상도 상한을 줄입니다.
    const compact = window.innerWidth < 768;
    // 기기 픽셀 비율(DPR)의 상한. 3배 화면을 그대로 따르면 그릴 픽셀이 9배라 느려집니다.
    const maxDpr = compact ? 1.5 : 1.75;

    // 여러 재질이 함께 보는 유니폼. 객체를 "공유"하므로 여기서 value만 바꾸면 그 유니폼을 쓰는 모든 셰이더가 새 값을 봅니다.
    // BirdUniforms 타입은 scene/bird.ts에 있습니다.
    const shared: BirdUniforms = {
      uTime: { value: 0 },
      uBurn: { value: 0 },
      uMask: { value: 0 },
      uRim: { value: 0 },
      uDissolve: { value: 0 },
      uSunDir: { value: new Vector3(0, 0.3, -1) },
      uGlow: { value: 0 },
      uOpacity: { value: 1 },
      uShadow: { value: new Vector3() },
      uHighlight: { value: new Vector3(1, 1, 1) },
      uSaturation: { value: 1 },
      uExposure: { value: 1 },
    };
    // 내려오는 깃털은 불사조와 같은 재질을 쓰되, 윤곽·소멸·달아오름 값은 따로 둡니다.
    // ...shared로 공유 유니폼을 그대로 가져오고(같은 객체), 아래에 적은 것만 새 객체로 덮어씁니다.
    const featherUniforms: BirdUniforms = {
      ...shared,
      uMask: { value: 0 },
      uDissolve: { value: 0 },
      uGlow: { value: 1 },
      uRim: { value: 0.9 },
      uBurn: { value: 0.25 },
    };
    // 준비 단계 사이사이에 부릅니다. 화면을 떠났으면 남은 준비를 하지 않고 던집니다(만든 자원은 바깥의 catch가 놓음).
    const leaveIfAborted = () => {
      if (leaving.aborted) throw new DOMException('장면을 만들기 전에 화면을 떠났습니다.', 'AbortError');
    };

    // 여기서 한 번 쉬어 브라우저가 화면을 그리게 한 뒤 무거운 부품 만들기를 시작합니다.
    await yieldToMain();
    leaveIfAborted();
    // disposer.track(x): x를 "나중에 놓아 줄 것"에 적고 x를 그대로 돌려줍니다. 만드는 것과 치우는 것을 한 줄에 둡니다.
    const bird = disposer.track(createBird(gltf, PHOENIX_MODEL, shared));
    // 가로 화면용과 세로 화면용 타임라인.
    const flights = [disposer.track(createFlight(flightGltf)), disposer.track(createFlight(flightMobileGltf))];
    // 불티 꼬리와 별·먼지. 좁은 화면에서는 입자 수를 절반쯤으로 줄입니다.
    const trail = disposer.track(createTrail(compact ? 220 : 420, shared.uTime, PHOENIX_MODEL.wingspan));
    const stars = disposer.track(
      createStarfield(
        { near: compact ? 500 : 1100, mid: compact ? 900 : 1800, dust: compact ? 300 : 650 },
        shared.uTime,
        shared.uHighlight,
      ),
    );
    // 주 장면: 불사조, 불티 꼬리, 별.
    const scene = new Scene();
    scene.add(bird.group, trail.points, stars.points);
    // 원근 카메라(시야각, 화면 비율, 가까운·먼 한계). 비율은 resize가 고칩니다.
    const camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.05, 400);

    // 작은 깃털·로고용 장면. 움직이지 않는 카메라로 그려 화면 전체를 기준으로 놓습니다.
    const fxScene = new Scene();
    const fxCamera = new PerspectiveCamera(40, 1, 0.1, 100);
    fxCamera.position.set(0, 0, FX_DISTANCE);
    // 고정 카메라에서 화면 높이의 절반이 장면 단위로 얼마인지(화면 좌표 ↔ 장면 좌표 변환에 씀).
    const halfHeight = Math.tan((fxCamera.fov * Math.PI) / 360) * FX_DISTANCE;
    // 로고에만 닿는 빛. 깃털은 빛을 쓰지 않는 셰이더라 영향을 받지 않습니다.
    const logoKey = new DirectionalLight(0xffc8bd, 2.1);
    logoKey.position.set(-2.5, 3, 6);
    fxScene.add(logoKey, new AmbientLight(0xff7466, 0.8));

    // 렌더 타깃: 화면 대신 "텍스처"에 그리는 도화지. 여기에 불사조의 윤곽(흰 실루엣)을 그려 두면,
    // 배경 셰이더가 그 텍스처를 읽어 불사조 뒤의 빛 무리·불길·빛줄기를 그릴 수 있습니다.
    // 밉맵(절반씩 줄인 사본들)을 만들어 두면 넓게 흐린 값도 몇 번만 읽으면 됩니다. 색이 필요 없어 빨강 한 채널만 씁니다.
    const mask = disposer.track(
      new WebGLRenderTarget(1, 1, {
        format: RedFormat,
        depthBuffer: true,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
      }),
    );
    // 우주 배경(화면 전체를 칠하는 셰이더).
    const sky = disposer.track(createSky(mask.texture, shared));
    // 유성우는 배경 장면에 넣어, 불사조보다 먼저(= 뒤에) 하늘을 지나가게 합니다.
    const shower = disposer.track(createMeteorShower(compact ? 36 : 72, compact ? 2 : 3, shared.uTime));
    sky.scene.add(shower.group);

    // 나중에 받는 부품들. 받기 전에는 null이고, 그리기 루프는 있을 때만 씁니다.
    let feathers: Feathers | null = null;
    let logo: Logo | null = null;
    let crystalFeather: CrystalFeather | null = null;
    // 매 프레임 다시 쓰는 연출 값 묶음과 계산용 임시 벡터들. 루프 안에서 new를 하지 않으려고 여기서 한 번만 만듭니다.
    const state = createSceneState();
    const projected = new Vector3();
    const offset = new Vector3();
    const spherical = new Spherical();
    const target = new Vector3();
    const axis = new Vector3();
    const sunAt = new Vector2();
    const featherAt = new Vector2();
    const drawingBuffer = new Vector2();
    /** 3D 점을 배경 셰이더 좌표(세로 -0.5~0.5, 가로는 화면 비율만큼)로 옮깁니다. 카메라 뒤면 false. */
    const toScreen = (point: Vector3, out: Vector2) => {
      projected.copy(point).project(camera);
      out.set((projected.x * 0.5 * width) / height, projected.y * 0.5);
      return projected.z < 1;
    };

    // 지금의 화면 크기와 해상도 배율.
    let width = 0;
    let height = 0;
    let dpr = 0;
    // quality: 해상도 배율(1 = 그대로). GPU 없이 그리는 환경은 0.45에서 시작합니다. 배경 셰이더가 화소마다 3D 노이즈를
    // 여러 번 읽어 전체 해상도로는 한 프레임이 1초 가까이 걸리고, 그러면 아래의 자동 조절(45프레임마다)이 따라오지 못합니다.
    let quality = isSoftwareRenderer(renderer.getContext()) ? 0.45 : 1;
    let portrait = false;
    /** 화면 크기나 해상도 배율이 바뀌었을 때 렌더러·카메라·유니폼을 맞춥니다. */
    const resize = () => {
      const nextWidth = canvas.clientWidth || window.innerWidth;
      const nextHeight = canvas.clientHeight || window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr) * quality;
      // 바뀐 것이 없으면 아무것도 하지 않습니다(ResizeObserver는 같은 크기로도 불릴 수 있음).
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      // 세로 화면(가로/세로 < 1)은 레퍼런스의 모바일 카메라 경로를 씁니다.
      portrait = width / height < 1;
      // setSize의 세 번째 인수 false: 캔버스의 CSS 크기는 건드리지 않고(스타일이 정함) 그리기 버퍼 크기만 바꿉니다.
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(drawingBuffer);
      // 윤곽은 흐리게 쓸 것이라 화면의 1/3 크기로 충분합니다.
      const maskWidth = Math.ceil(width / 3);
      const maskHeight = Math.ceil(height / 3);
      mask.setSize(maskWidth, maskHeight);
      sky.uniforms.uMaskSize.value.set(maskWidth, maskHeight);
      sky.uniforms.uRes.value.copy(drawingBuffer);
      shower.uniforms.uAspect.value = width / height;
      // 유성의 굵기는 CSS 픽셀로 잽니다. 고해상도 화면에서도 가늘어지지 않고, 해상도를 낮춰도 그대로입니다.
      shower.uniforms.uPixel.value = 1 / height;
      stars.uniforms.uPixelRatio.value = dpr;
      stars.uniforms.uMaxPoint.value = 22 * dpr;
      trail.uniforms.uScale.value = drawingBuffer.y * 0.42 * 1.6;
      trail.uniforms.uMaxPoint.value = 16 * dpr;
      if (feathers) feathers.uniforms.uAspect.value = Math.min(1.6, width / height);
      // 두 카메라의 화면 비율을 고칩니다. 비율을 바꾼 뒤에는 updateProjectionMatrix를 불러야 적용됩니다.
      for (const view of [camera, fxCamera]) {
        view.aspect = width / height;
        view.updateProjectionMatrix();
      }
      // 크기를 바꾼 직후 몇 프레임은 느릴 수 있어 속도 측정에서 뺍니다. 그리고 멈춰 있었다면 한 번 그리게 깨웁니다.
      warmup = 10;
      wake();
    };

    // targetProgress: 스크롤이 알려 준 목표, progress: 부드럽게 따라간 실제 값.
    let targetProgress = 0;
    let progress = 0;
    let lastProgress = 0;
    // 스크롤·포인터를 2차 추종기로 따라가 휠 한 칸마다 속도가 튀지 않게 합니다(model/follow.ts). 숫자는 따라가는 빠르기입니다.
    const progressFollower = createFollower(9);
    const pointerXFollower = createFollower(6.5);
    const pointerYFollower = createFollower(6.5);
    // 레퍼런스처럼 스크롤이 빠를수록 시야각을 넓혀 속도감을 냅니다.
    const fovFollower = createFollower(5, CAMERA_FOV);
    let paused = false;
    // 셰이더가 모두 준비되기 전에는 그리지 않습니다. 첫 그리기에서 셰이더를 준비하느라 메인 스레드가 멈추지 않게 합니다.
    let ready = false;
    // time: 장면 안의 시각(초, 정지 중에는 흐르지 않음). previous: 지난 프레임의 시각. frame: 예약한 프레임 번호(0 = 없음).
    let time = 0;
    let previous = performance.now();
    let frame = 0;
    let contextLost = false;
    let stopped = false;
    let pointerX = 0;
    let pointerY = 0;
    // 속도 측정용. 셰이더 준비 등으로 느린 첫 프레임들(warmup)은 빼고 잽니다.
    let warmup = 20;
    let sampledFrames = 0;
    let sampledTime = 0;

    /** 멈춰 있던 그리기를 다시 시작합니다. 이미 돌고 있거나, 치웠거나, 떠나는 중이거나, 탭이 숨어 있으면 아무것도 하지 않습니다. */
    const wake = () => {
      if (!ready || frame !== 0 || disposer.disposed || contextLost || stopped || document.hidden) return;
      // 멈춰 있던 시간이 "한 프레임에 흐른 시간"으로 잡히지 않게 기준 시각을 지금으로 맞춥니다.
      previous = performance.now();
      frame = requestAnimationFrame(render);
    };

    /** 프레임 시간을 재서, 계속 느린 기기에서는 해상도를 낮춥니다(스크롤 반응을 지키려고). */
    const measure = (delta: number) => {
      if (warmup > 0) {
        warmup -= 1;
        return;
      }
      sampledFrames += 1;
      sampledTime += delta;
      // 45프레임을 모아 평균을 냅니다. 한두 프레임의 튐에 반응하지 않게 합니다.
      if (sampledFrames < 45) return;
      // 평균이 1/34초보다 길면(= 초당 34프레임 미만) 느린 것으로 봅니다.
      const slow = sampledTime / sampledFrames > 1 / 34;
      sampledFrames = 0;
      sampledTime = 0;
      // 해상도를 0.75배로 낮춥니다(화소 수는 약 56%). 0.4 아래로는 내리지 않습니다.
      if (slow && quality > 0.4) {
        quality *= 0.75;
        resize();
      }
    };

    /** 한 프레임을 그립니다. requestAnimationFrame이 화면 주사율(보통 초당 60번)에 맞춰 부르고, now는 그때의 시각(ms)입니다. */
    const render = (now: number) => {
      frame = 0;
      if (disposer.disposed || contextLost || stopped) return;
      // delta: 지난 프레임부터 흐른 시간(초). 탭이 잠깐 멈췄다 돌아와도 한 번에 크게 건너뛰지 않게 0.05초로 자릅니다.
      const delta = Math.min(0.05, Math.max(0, (now - previous) / 1000));
      previous = now;
      // 정지 중에는 시각을 흘리지 않습니다(불길·별의 깜빡임이 멈춤). 스크롤은 아래에서 계속 따라갑니다.
      if (!paused) {
        measure(delta);
        time += delta;
      }
      // 스크롤 목표를 부드럽게 따라가고, 그 속도(초당 화면 몇 개)로 시야각을 정합니다.
      progress = progressFollower.step(targetProgress, delta);
      const speed = delta > 0 ? (Math.abs(progress - lastProgress) / delta) * SCROLL_SCREENS : 0;
      lastProgress = progress;
      const fov = fovFollower.step(CAMERA_FOV + Math.min(speed, CAMERA_FOV_BOOST), delta);
      const easedX = pointerXFollower.step(pointerX, delta);
      const easedY = pointerYFollower.step(pointerY, delta);

      // s: 이 순간의 연출 값(불길·폭발·색 보정…), f: 타임라인 파일이 정한 위치 값(카메라·불사조·태양·깃털).
      const s = sampleTimeline(flightTime(progress), state);
      const f = flights[portrait ? 1 : 0].seek(s.time);
      // 공유 유니폼을 고칩니다. 이 값을 보는 모든 셰이더(불사조·깃털·배경·별)에 한 번에 전해집니다.
      shared.uTime.value = time;
      shared.uBurn.value = s.burn;
      shared.uDissolve.value = s.dissolve;
      shared.uRim.value = 0.35 + s.burn * 0.6;
      shared.uGlow.value = 0.4 + s.burn * 0.8;
      shared.uShadow.value.fromArray(s.grade.shadow);
      shared.uHighlight.value.fromArray(s.grade.highlight);
      shared.uSaturation.value = s.grade.saturation;
      shared.uExposure.value = s.grade.exposure;

      // 카메라: 타임라인의 위치에서 바라보는 점(target)을 봅니다.
      // 포인터는 그 점을 중심으로 카메라를 조금 돌립니다. 구면 좌표(Spherical: 거리·위아래 각·좌우 각)로 바꿔 각만 더하면 됩니다.
      const lift = FINALE_LIFT * smoothstep(11, 12.2, s.time);
      target.copy(f.target);
      target.y -= lift;
      offset.copy(f.camera).sub(f.target);
      spherical.setFromVector3(offset);
      spherical.theta += easedX * 2 * f.pointerInfluence * DEG;
      spherical.phi -= easedY * 2 * f.pointerInfluence * DEG;
      // makeSafe: 카메라가 정확히 머리 위·발아래로 가서 뒤집히지 않게 각을 살짝 제한합니다.
      spherical.makeSafe();
      camera.position.setFromSpherical(spherical).add(target);
      // 태양이 터지는 순간 화면 전체가 짧게 흔들립니다. 주기가 다른 sin·cos를 섞어 규칙적으로 보이지 않게 합니다.
      const shakeX = s.shake > 0 ? (Math.sin(time * 37) + Math.sin(time * 23.7) * 0.6) * 0.5 * s.shake : 0;
      const shakeY = s.shake > 0 ? (Math.cos(time * 33.1) + Math.sin(time * 19.3) * 0.6) * 0.5 * s.shake : 0;
      camera.position.y += shakeY * 0.04;
      camera.position.z += shakeX * 0.04;
      camera.lookAt(target);
      // 시야각이 눈에 띄게 바뀌었을 때만 투영 행렬을 다시 계산합니다.
      if (Math.abs(camera.fov - fov) > 1e-3) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();
      // 배경과 깃털·로고 장면도 같은 방향으로 조금 흔듭니다.
      sky.uniforms.uShift.value.set(shakeX * 0.006, shakeY * 0.006);
      fxCamera.position.set(shakeX * 0.05, shakeY * 0.05, FX_DISTANCE);

      // 불사조: 다 흩어졌으면 그리지 않습니다. 보이는 것만 그리는 것이 가장 쉬운 최적화입니다.
      const birdOn = s.dissolve < 0.999;
      const trailOn = birdOn && s.trail > 0.001;
      bird.group.visible = birdOn;
      trail.points.visible = trailOn;
      // 타임라인의 위치·자세(쿼터니언 = 회전을 나타내는 수 네 개)를 넣고, 날갯짓 클립을 고르고 진행합니다.
      if (birdOn) {
        bird.group.position.copy(f.phoenixPosition);
        bird.group.quaternion.copy(f.phoenixQuaternion);
        bird.setClip(f.clipId);
        if (!paused) bird.update(delta);
        bird.group.updateMatrixWorld();
        // 불사조의 화면 위치를 배경 셰이더에 알립니다(그 뒤에 빛 무리를 그리려고).
        toScreen(f.phoenixPosition, sunAt);
        sky.uniforms.uBird.value.set(sunAt.x / (width / height) + 0.5, sunAt.y + 0.5);
      }
      // 불티 꼬리: 불사조의 위치와 뒤·오른쪽·위 방향을 넘깁니다. 방향은 기본 축을 불사조의 자세만큼 돌려 구합니다.
      if (trailOn) {
        trail.uniforms.uIntensity.value = s.trail;
        trail.uniforms.uOrigin.value.copy(f.phoenixPosition);
        trail.uniforms.uBack.value.set(0, 0.12, -1).applyQuaternion(f.phoenixQuaternion).normalize();
        trail.uniforms.uRight.value.set(1, 0, 0).applyQuaternion(f.phoenixQuaternion);
        trail.uniforms.uUp.value.set(0, 1, 0).applyQuaternion(f.phoenixQuaternion);
      }

      // 태양: 화면에 투영한 자리와 크기를 구합니다. 결정이 받는 빛의 방향도 여기서 정합니다.
      const sunVisible = toScreen(f.sun, sunAt);
      const sunDistance = Math.max(0.1, axis.copy(f.sun).sub(camera.position).length());
      // 시야각 절반의 탄젠트. "거리 1에서 화면 높이의 절반"이라, 3D 크기를 화면 크기로 바꿀 때 씁니다.
      const tanHalf = Math.tan((camera.fov * DEG) / 2);
      // 카메라에서 태양을 향하는 방향을 카메라 기준 좌표로 바꿔 셰이더에 넘깁니다.
      shared.uSunDir.value.copy(axis).normalize().transformDirection(camera.matrixWorldInverse);
      // 화면에서의 태양 반지름. 태양이 꺼질 때는(sunOpacity ↓) 불사조 쪽으로 오그라들며 사라지고, 그 자리에서 터집니다.
      const sunR = ((SUN_RADIUS * f.sunScale) / (2 * sunDistance * tanHalf)) * (0.35 + 0.65 * f.sunOpacity);
      // 배경 셰이더의 유니폼에 이 프레임의 값을 넣습니다(su는 줄임 이름).
      const su = sky.uniforms;
      su.uSunAt.value.copy(sunAt);
      su.uSunR.value = sunR;
      su.uSunOn.value = sunVisible ? f.sunOpacity : 0;
      su.uNovaAt.value.copy(sunAt);
      su.uCosmos.value = s.cosmos;
      su.uWar.value = s.war;
      su.uNova.value = s.nova;
      su.uDark.value = f.darkness;
      su.uLogo.value = s.logo;
      su.uMaskOn.value = birdOn ? 1 : 0;
      su.uTan.value.set(tanHalf * (width / height), tanHalf);
      su.uCamRot.value.setFromMatrix4(camera.matrixWorld);
      // 별의 화면 크기 배율과 밝기.
      stars.uniforms.uScale.value = drawingBuffer.y / (2 * tanHalf);
      stars.uniforms.uDust.value = 1 - s.logo * 0.7;
      stars.uniforms.uStars.value = 1 - f.darkness * 0.35;

      // 유성우는 전쟁 장면에서만 그립니다.
      shower.group.visible = s.war > 0.001;
      shower.uniforms.uIntensity.value = s.war;
      shower.uniforms.uSun.value.copy(sunAt);
      shower.uniforms.uShift.value.copy(su.uShift.value);

      // 터진 자리(태양)에서 작은 깃털이 흩어집니다. 태양의 화면 좌표를 고정 카메라의 장면 좌표로 옮겨 넘깁니다.
      if (feathers) {
        feathers.uniforms.uFall.value = s.fall;
        feathers.uniforms.uSun.value.set(sunAt.x * 2 * halfHeight, sunAt.y * 2 * halfHeight);
        feathers.setVisibility(s.fall);
      }

      // 내려오는 결정 깃털: 타임라인의 Feather 노드를 따르고, 로고가 나타나면 빛으로 풀립니다(uDissolve).
      let featherOn = false;
      if (crystalFeather) {
        featherOn = f.featherScale > 0.001 && s.logo < 0.999;
        crystalFeather.group.visible = featherOn;
        if (featherOn) {
          crystalFeather.group.position.copy(f.featherPosition);
          crystalFeather.group.quaternion.copy(f.featherQuaternion);
          crystalFeather.group.scale.setScalar(f.featherScale);
          crystalFeather.update(time);
          featherUniforms.uDissolve.value = smoothstep(0.15, 0.95, s.logo);
        }
      }
      // 깃털의 화면 위치를 배경에 알려 그 자리에 빛 무리와 빛줄기를 그리게 합니다.
      toScreen(f.featherPosition, featherAt);
      su.uFeatherAt.value.set(featherAt.x, featherAt.y - 0.02);
      su.uFeatherGlow.value = featherOn || s.logo > 0 ? s.featherGlow : 0;
      su.uLogoAt.value.copy(featherAt);
      // 로고는 깃털이 내려앉은 자리에서 돌며 커지고, 다 나타난 뒤에는 천천히 흔들립니다. ?.: 아직 받지 못했으면 건너뜁니다.
      logo?.update(ease(s.logo), time, featherAt.x * 2 * halfHeight, featherAt.y * 2 * halfHeight);

      // 1단계(윤곽): 불사조가 보일 때만, 불사조만 남기고(꼬리 불티·별·깃털은 잠시 숨김) 렌더 타깃에 흰 실루엣으로 그립니다.
      // uMask를 1로 두면 결정 셰이더가 색 대신 흰색만 냅니다. 그린 뒤에는 숨긴 것들을 원래대로 돌려놓습니다.
      if (birdOn) {
        trail.points.visible = false;
        stars.points.visible = false;
        if (crystalFeather) crystalFeather.group.visible = false;
        shared.uMask.value = 1;
        renderer.setRenderTarget(mask);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();
        renderer.render(scene, camera);
        shared.uMask.value = 0;
        trail.points.visible = trailOn;
        stars.points.visible = true;
        if (crystalFeather) crystalFeather.group.visible = featherOn;
      }
      // 2단계(화면): 렌더 타깃을 null로 두면 다시 캔버스에 그립니다. 뒤에서 앞으로 세 장면을 겹칩니다.
      // ① 배경(하늘·유성우) → ② 불사조·별 → ③ 깃털·로고. 사이사이 깊이 버퍼만 지워(clearDepth) 앞 장면에 가려지지 않게 합니다.
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(sky.scene, sky.camera);
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.clearDepth();
      renderer.render(fxScene, fxCamera);

      // 정지 중에는 스크롤·포인터·시야각이 목표를 따라잡으면 그리기를 멈춥니다(배터리 절약). 다음 입력이 오면 wake가 다시 깨웁니다.
      const settled =
        paused &&
        progressFollower.settled(targetProgress, 1e-4) &&
        pointerXFollower.settled(pointerX, 1e-3) &&
        pointerYFollower.settled(pointerY, 1e-3) &&
        fovFollower.settled(CAMERA_FOV, 1e-2);
      // 다음 프레임을 예약합니다. 이 프레임 안에서 이미 예약했으면(해상도를 낮추며 wake가 부른 경우) 또 하지 않습니다.
      // 두 번 예약하면 그리기 루프가 둘로 갈라지고, 장면을 닫아도 하나가 남아 계속 돕니다(E2E가 이 경우를 검사).
      if (!settled && frame === 0) frame = requestAnimationFrame(render);
    };

    /** WebGL 컨텍스트를 잃었을 때(GPU 드라이버 재시작, 메모리 부족 등). 그리기를 멈춥니다. */
    const onContextLost = (event: Event) => {
      // 기본 동작을 막아야(preventDefault) 브라우저가 컨텍스트를 되살려 줍니다.
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frame);
      frame = 0;
    };
    /** 컨텍스트가 되살아나면 다시 그립니다. */
    const onContextRestored = () => {
      contextLost = false;
      wake();
    };
    /** 탭이 숨으면 그리기를 멈추고, 다시 보이면 이어 그립니다(숨은 동안의 시간은 건너뜀). */
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        wake();
      }
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    document.addEventListener('visibilitychange', onVisibility);
    // ResizeObserver: 요소의 크기가 바뀌면 알려 줍니다. window의 resize 대신 캔버스 상자를 지켜봐서,
    // 모바일 주소창이 접히고 펼쳐질 때(창 크기는 바뀌지만 캔버스는 그대로)마다 버퍼를 다시 만들지 않습니다.
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    // 치울 때 리스너와 관찰자를 모두 뗍니다.
    disposer.add(() => {
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibility);
    });

    resize();
    // 첫 자세를 잡아 둔 뒤 셰이더를 준비합니다(뼈대 행렬이 있어야 결정 셰이더가 준비됨).
    const first = flights[portrait ? 1 : 0].seek(0);
    bird.group.position.copy(first.phoenixPosition);
    bird.group.quaternion.copy(first.phoenixQuaternion);
    bird.setClip(first.clipId);
    bird.update(0);
    await yieldToMain();
    leaveIfAborted();
    onProgress?.(0.9);
    // 셰이더를 미리 준비해 둡니다(compileAsync: 준비가 끝날 때까지 메인 스레드를 막지 않고 기다림).
    // 미리 하지 않으면 유성우처럼 나중에 보이는 것이 처음 나타나는 순간에 준비하느라 화면이 멈칫합니다.
    await Promise.all([
      renderer.compileAsync(scene, camera),
      renderer.compileAsync(fxScene, fxCamera),
      renderer.compileAsync(sky.scene, sky.camera),
    ]);
    leaveIfAborted();
    onProgress?.(1);
    // 이제 그려도 됩니다.
    ready = true;
    wake();

    // 끝 장면의 부품(작은 깃털, 로고, 결정 깃털)은 불사조를 띄운 "뒤에" 받습니다. 첫 화면을 늦추지 않으려는 것입니다.
    // await하지 않고 then으로 이어 두어, 이 함수는 기다리지 않고 바로 장면을 돌려줍니다. 받지 못해도 나머지 장면은 그대로 보입니다.
    Promise.all([
      loadSlot(customModels.feathers, MODEL_URLS.feathers),
      loadSlot(customModels.logo, MODEL_URLS.logo),
      loadSlot(customModels.crystalFeather, MODEL_URLS.crystalFeather),
    ])
      .then(([featherGltf, logoGltf, crystalGltf]) => {
        // 받는 사이에 장면을 치웠으면 받은 것을 바로 놓아 줍니다.
        if (disposer.disposed) {
          [featherGltf, logoGltf, crystalGltf].forEach((item) => disposeObject(item.scene));
          return;
        }
        const nextFeathers = disposer.track(createFeathers(featherGltf, { count: compact ? 26 : 44, uTime: shared.uTime }));
        nextFeathers.uniforms.uAspect.value = Math.min(1.6, width / height);
        const nextLogo = disposer.track(createLogo(logoGltf));
        // 교체한 결정 깃털만 레퍼런스 크기에 맞춥니다(기본 모델은 타임라인이 이미 그 크기를 기준으로 함).
        const crystalFit = customModels.crystalFeather ? CRYSTAL_FEATHER_SIZE : undefined;
        const nextCrystal = disposer.track(createCrystalFeather(crystalGltf, featherUniforms, crystalFit));
        // 셰이더를 먼저 준비한 뒤에 장면에 넣습니다(넣는 순간 멈칫하지 않게). 임시 그룹에 담아 장면의 빛 조건으로 준비합니다.
        const pending = new Group().add(...nextFeathers.meshes, nextLogo.group);
        return Promise.all([
          renderer.compileAsync(pending, fxCamera, fxScene),
          renderer.compileAsync(nextCrystal.group, camera, scene),
        ]).then(() => {
          if (disposer.disposed) return;
          fxScene.add(...nextFeathers.meshes, nextLogo.group);
          scene.add(nextCrystal.group);
          feathers = nextFeathers;
          logo = nextLogo;
          crystalFeather = nextCrystal;
          wake();
        });
      })
      .catch(() => {
        // 깃털과 로고 없이도 폭발과 마지막 문구는 보입니다.
      });

    // 바깥에 내놓는 손잡이(PhoenixScene). 안쪽 변수는 클로저로 붙잡고 있어 바깥에서는 이 함수들로만 바꿀 수 있습니다.
    return {
      setProgress(value) {
        targetProgress = value;
        wake();
      },
      setPointer(x, y) {
        pointerX = x;
        pointerY = y;
        wake();
      },
      setPaused(value) {
        paused = value;
        // 다시 움직이기 시작할 때는 속도 측정을 새로 시작합니다(멈춰 있던 동안의 값이 섞이지 않게).
        if (!paused) {
          warmup = 5;
          sampledFrames = 0;
          sampledTime = 0;
        }
        wake();
      },
      stop() {
        stopped = true;
        cancelAnimationFrame(frame);
        frame = 0;
      },
      // 두 번 불려도 안전하게 합니다. 예약한 프레임을 취소하고, 받던 모델을 멈추고, 자원을 모두 놓습니다.
      dispose() {
        if (disposer.disposed) return;
        cancelAnimationFrame(frame);
        frame = 0;
        abort.abort();
        disposer.dispose();
      },
    };
  }
}

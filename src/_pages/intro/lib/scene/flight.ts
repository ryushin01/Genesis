// 비행 타임라인 읽기: 레퍼런스의 Blender 타임라인(glb 안의 애니메이션)을 "시각"으로 넘겨 가며 위치 값을 꺼냅니다.
import { AnimationMixer, LoopOnce, Object3D, Quaternion, Vector3 } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** 타임라인에서 이름으로 노드를 찾습니다. 찾지 못하면 원점·기본 자세의 빈 노드를 돌려줘 장면이 멈추지 않게 합니다. */
function nodeOf(root: Object3D, name: string) {
  return root.getObjectByName(name) ?? new Object3D();
}

/**
 * 타임라인 재생기를 만듭니다.
 * 영상처럼 재생하지 않고, 모든 클립을 멈춘 채 재생 위치만 옮깁니다(seek). 스크롤이 곧 재생 위치입니다.
 *
 * 노드: Phoenix(불사조 위치·자세), Camera(카메라 위치), Target(카메라가 바라보는 점), Sun(태양 위치·크기),
 * Sun_opacity(x: 태양 밝기), Feather(내려오는 깃털), Phoenix_animationId(x: 날갯짓 클립 번호),
 * Camera_pointerInfluence(x: 포인터로 카메라를 돌리는 세기), Env_darkness(x: 우주가 어두워지는 정도).
 * 숫자 하나짜리 값(밝기, 번호…)은 빈 노드의 x 위치에 담아 두는 것이 이 타임라인 파일의 약속입니다.
 */
export function createFlight(gltf: GLTF) {
  const root = gltf.scene;
  const mixer = new AnimationMixer(root);
  // 클립마다 재생 상태(action)를 만들고, 한 번만 재생·끝에서 멈춤으로 둔 뒤 일시 정지합니다.
  const actions = gltf.animations.map((clip) => {
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;
    return { action, duration: clip.duration };
  });
  const phoenix = nodeOf(root, 'Phoenix');
  const camera = nodeOf(root, 'Camera');
  const target = nodeOf(root, 'Target');
  const sun = nodeOf(root, 'Sun');
  const sunOpacity = nodeOf(root, 'Sun_opacity');
  const feather = nodeOf(root, 'Feather');
  const clipId = nodeOf(root, 'Phoenix_animationId');
  const pointer = nodeOf(root, 'Camera_pointerInfluence');
  const darkness = nodeOf(root, 'Env_darkness');

  // 읽어 낸 값을 담는 객체. 매번 새로 만들지 않고 이 객체의 값을 고쳐 돌려줍니다(초당 60번 불리므로).
  const state = {
    phoenixPosition: new Vector3(),
    phoenixQuaternion: new Quaternion(),
    camera: new Vector3(),
    target: new Vector3(),
    sun: new Vector3(),
    sunScale: 1,
    sunOpacity: 1,
    featherPosition: new Vector3(),
    featherQuaternion: new Quaternion(),
    featherScale: 0,
    clipId: 0,
    pointerInfluence: 0,
    darkness: 0,
  };

  return {
    state,
    /** 타임라인을 time초로 옮기고 그때의 값을 state에 씁니다. */
    seek(time: number) {
      for (const { action, duration } of actions) {
        action.enabled = true;
        action.paused = true;
        // 클립 길이보다 뒤의 시각은 마지막 값에 둡니다.
        action.time = Math.max(0, Math.min(time, duration));
      }
      // update(0): 시간은 흘리지 않고, 옮긴 재생 위치의 값을 노드에 적용만 합니다.
      mixer.update(0);
      state.phoenixPosition.copy(phoenix.position);
      state.phoenixQuaternion.copy(phoenix.quaternion);
      state.camera.copy(camera.position);
      state.target.copy(target.position);
      state.sun.copy(sun.position);
      state.sunScale = sun.scale.x;
      // 밝기·어둠은 0~1로 자르고, 클립 번호는 정수로 반올림합니다.
      state.sunOpacity = Math.min(1, Math.max(0, sunOpacity.position.x));
      state.featherPosition.copy(feather.position);
      state.featherQuaternion.copy(feather.quaternion);
      state.featherScale = Math.max(0, feather.scale.x);
      state.clipId = Math.round(clipId.position.x);
      state.pointerInfluence = pointer.position.x;
      state.darkness = Math.min(1, Math.max(0, darkness.position.x));
      return state;
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}

export type Flight = ReturnType<typeof createFlight>;
// Flight['state']: Flight 타입에서 state 속성의 타입만 꺼냅니다.
export type FlightState = Flight['state'];

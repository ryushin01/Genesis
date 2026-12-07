// 불사조: 모델을 타임라인에 얹을 수 있게 크기·자세를 맞추고, 재질을 진홍 결정으로 바꾸고, 날갯짓을 재생합니다.
import {
  type AnimationAction,
  type AnimationClip,
  AnimationMixer,
  Box3,
  type Color,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  type Vector3,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PhoenixClips, PhoenixModelConfig } from '../../config/phoenix.config';
import { birdAlbedo, birdEmissive, birdFragmentHead, birdOutput, crystalFragment, crystalVertex } from '../shaders';
import { disposeObject } from './disposer';
import { smoothLoopClip } from './smoothClip';

/**
 * 불사조 재질이 보는 유니폼(셰이더에 넘기는 값). 장면이 매 프레임 value를 바꿉니다.
 * { value: 값 } 꼴인 까닭: 객체로 감싸 두면 여러 재질이 같은 객체를 함께 보고, value만 바꿔도 모두에게 전해집니다.
 */
export interface BirdUniforms {
  uTime: { value: number };
  uBurn: { value: number };
  uMask: { value: number };
  uRim: { value: number };
  uDissolve: { value: number };
  /** 결정을 비추는 태양 방향(카메라 공간). */
  uSunDir: { value: Vector3 };
  /** 얇은 조각이 달아오르는 세기. */
  uGlow: { value: number };
  uOpacity: { value: number };
  uShadow: { value: Vector3 };
  uHighlight: { value: Vector3 };
  uSaturation: { value: number };
  uExposure: { value: number };
  /** 예전 텍스처 재질에서만 씀: 공기의 옅은 막. */
  uHaze: { value: Color };
  uHazeAmount: { value: number };
}

/** 타임라인의 클립 번호를 설정(phoenix.config.ts)의 클립 이름으로 바꿉니다. 번호는 레퍼런스의 순서입니다(0 비행, 2 날개 확대, 3 활공). */
export function clipNameFor(id: number, clips: PhoenixClips) {
  // ?? : 왼쪽이 없으면(undefined) 오른쪽. 모델에 그 클립이 없으면 평소 날갯짓을 씁니다.
  if (id === 2) return clips.closeUp ?? clips.flying;
  if (id === 3) return clips.gliding ?? clips.flying;
  return clips.flying;
}

/** 이름으로 클립을 찾고, 없으면 평소 날갯짓(fallback), 그것도 없으면(이름이 비었거나 다른 모델) 첫 클립을 씁니다. */
export function findClip(clips: readonly AnimationClip[], name: string, fallback = name) {
  return clips.find((clip) => clip.name === name) ?? clips.find((clip) => clip.name === fallback) ?? clips[0];
}

/**
 * 결정 재질을 만듭니다. 같은 셰이더를 내려오는 깃털도 씁니다.
 * ShaderMaterial: 꼭짓점 셰이더(점의 위치 계산)와 조각 셰이더(화소의 색 계산)를 직접 적는 재질. 셰이더 글은 ../shaders.ts에 있습니다.
 * { ...uniforms }로 얕게 복사해 재질마다 자기 목록을 갖되, 안의 { value } 객체는 공유합니다.
 */
export function createCrystalMaterial(uniforms: BirdUniforms) {
  return new ShaderMaterial({ uniforms: { ...uniforms }, vertexShader: crystalVertex, fragmentShader: crystalFragment });
}

/** 예전 텍스처 모델용: three.js 표준 재질의 셰이더에 진홍 색조·불길·소멸·윤곽 코드를 끼워 넣습니다. */
function patchTextured(material: MeshStandardMaterial, uniforms: BirdUniforms) {
  material.transparent = false;
  material.alphaTest = 0.35;
  // 깃털 가장자리(알파로 잘라 내는 부분)를 MSAA 표본으로 부드럽게 해, 날갯짓할 때 계단이 깜빡이지 않게 합니다.
  material.alphaToCoverage = true;
  material.depthWrite = true;
  material.metalness = 0;
  material.roughness = 0.7;
  // onBeforeCompile: three.js가 셰이더를 준비하기 직전에 그 글을 고칠 기회를 줍니다. 정해진 자리(#include …) 뒤에 우리 코드를 덧붙입니다.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      birdFragmentHead +
      shader.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n${birdAlbedo}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${birdEmissive}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${birdOutput}`);
  };
  // 셰이더를 고친 재질이라는 표시. 같은 표시의 재질끼리만 준비된 셰이더를 함께 씁니다.
  material.customProgramCacheKey = () => 'phoenix-crimson';
  material.needsUpdate = true;
}

/**
 * 불사조를 만듭니다. 돌려주는 group에 타임라인의 위치·자세를 넣으면 됩니다.
 * 안쪽의 모델은 설정의 회전·크기·위치 보정을 따릅니다(group > pose > model 세 겹).
 * Pick<GLTF, "scene" | "animations">: GLTF 타입에서 두 속성만 고른 타입. 테스트에서 가짜를 넣기 쉽습니다.
 */
export function createBird(gltf: Pick<GLTF, 'scene' | 'animations'>, config: PhoenixModelConfig, uniforms: BirdUniforms) {
  const model = gltf.scene;
  // 모델의 크기를 잽니다(상자 = Box3). 뼈대를 적용하지 않은 원래 형상으로 재는 까닭: 뼈대를 적용해 재면 정점마다
  // 뼈 행렬을 곱해 느린 기기에서 한 작업이 100ms를 넘깁니다.
  const box = new Box3();
  const part = new Box3();
  model.updateMatrixWorld(true);
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const local = object.geometry.boundingBox;
    if (local) box.union(part.copy(local).applyMatrix4(object.matrixWorld));
  });
  // 가로(x)와 앞뒤(z) 가운데 큰 쪽을 날개 폭으로 보고, 설정의 날개 폭에 맞출 배율을 구합니다. 1e-6은 0으로 나누지 않으려는 아주 작은 값입니다.
  const width = Math.max(box.max.x - box.min.x, box.max.z - box.min.z, 1e-6);
  const scale = config.wingspan / width;
  const pose = new Group();
  // ...(전개)로 [x, y, z] 배열을 인수 셋으로 풀어 넣습니다.
  pose.rotation.set(...config.rotation);
  pose.position.set(...config.offset);
  model.scale.multiplyScalar(scale);
  pose.add(model);
  const group = new Group();
  group.add(pose);

  // 재질을 바꿉니다. 결정 재질은 하나를 만들어 모든 조각이 함께 씁니다.
  const replaced: Material[] = [];
  const crystal = config.material === 'crystal' ? createCrystalMaterial(uniforms) : null;
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (config.hiddenMeshes.includes(object.name)) object.visible = false;
    // 화면 밖 판정(절두체 컬링)을 끕니다. 뼈대로 움직이는 모델은 원래 상자와 실제 위치가 달라 잘못 사라질 수 있습니다.
    object.frustumCulled = false;
    if (crystal) {
      if (Array.isArray(object.material)) replaced.push(...object.material);
      else replaced.push(object.material);
      object.material = crystal;
    } else if (object.material instanceof MeshStandardMaterial) {
      patchTextured(object.material, uniforms);
    }
  });
  // 결정 재질로 바꾼 원래 재질은 한 번도 그리지 않았으므로 바로 놓아 줍니다.
  replaced.forEach((material) => material.dispose());

  // 설정에서 켰을 때만 클립을 부드럽게 다시 만듭니다(smoothClip.ts). 레퍼런스 모델은 이미 촘촘해 그대로 씁니다.
  const clips = config.smoothLoop ? gltf.animations.map((clip) => smoothLoopClip(clip, model)) : gltf.animations;
  // AnimationMixer: 모델의 애니메이션을 재생하는 재생기. action은 클립 하나의 재생 상태입니다.
  const mixer = new AnimationMixer(model);
  const actions = new Map<string, AnimationAction>();
  // 이름으로 action을 찾되, 한 번 만든 것은 Map에 넣어 두고 다시 씁니다(캐시).
  const actionFor = (name: string) => {
    const clip = findClip(clips, name, config.clips.flying);
    if (!clip) return null;
    let action = actions.get(clip.name);
    if (!action) {
      action = mixer.clipAction(clip);
      actions.set(clip.name, action);
    }
    return action;
  };
  let current: AnimationAction | null = null;
  let currentId = -1;

  return {
    group,
    /** 타임라인의 클립 번호로 날갯짓을 고릅니다. 바뀌면 0.4초 동안 앞 동작과 섞어 자연스럽게 넘어갑니다(crossFade). */
    setClip(id: number) {
      if (id === currentId) return;
      currentId = id;
      const next = actionFor(clipNameFor(id, config.clips));
      if (!next || next === current) return;
      next.reset().play();
      if (current) current.crossFadeTo(next, 0.4, false);
      current = next;
    },
    /** 날갯짓을 delta초 진행합니다(레퍼런스와 같이 스크롤과 상관없이 제 속도로). */
    update(delta: number) {
      mixer.update(delta);
    },
    /** 재생기와 재질, 모델의 지오메트리를 놓아 줍니다. */
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      crystal?.dispose();
      disposeObject(model);
    },
  };
}

export type Bird = ReturnType<typeof createBird>;

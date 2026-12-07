// GPU 자원 정리 도우미.
// three.js가 만든 지오메트리·재질·텍스처는 GPU 메모리에 있어서 자바스크립트의 가비지 컬렉터가 치워 주지 않습니다.
// dispose()를 직접 불러야 하고, 빠뜨리면 인트로와 메인을 오갈 때마다 메모리가 샙니다.
import type { Material, Object3D, Texture } from 'three';

// dispose()만 있으면 무엇이든 받겠다는 최소한의 타입.
interface Disposable {
  dispose(): void;
}

/**
 * 만든 자원을 모아 두었다가 한 번에, 만든 순서의 "반대로" 놓아 줍니다(나중에 만든 것이 먼저 만든 것에 기대므로).
 * 이미 정리한 뒤에 들어온 자원(늦게 끝난 로딩 등)은 받자마자 바로 놓아 줍니다.
 */
export function createDisposer() {
  const tasks: Array<() => void> = [];
  let disposed = false;
  const add = (task: () => void) => {
    if (disposed) task();
    else tasks.push(task);
  };
  return {
    // getter: disposer.disposed로 읽기만 할 수 있습니다.
    get disposed() {
      return disposed;
    },
    add,
    // <T extends Disposable>: "dispose()가 있는 어떤 타입 T". 받은 것을 같은 타입으로 그대로 돌려주므로
    // const bird = disposer.track(createBird(…))처럼 만들면서 등록할 수 있습니다.
    track<T extends Disposable>(item: T): T {
      add(() => item.dispose());
      return item;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      // 뒤에서부터 실행합니다.
      for (let i = tasks.length - 1; i >= 0; i -= 1) tasks[i]();
      tasks.length = 0;
    },
  };
}

export type Disposer = ReturnType<typeof createDisposer>;

// 값이 three.js 텍스처인지 확인하는 "타입 가드". 돌려주는 타입 `value is Texture` 덕분에 true인 곳에서는 Texture로 다룰 수 있습니다.
const isTexture = (value: unknown): value is Texture =>
  typeof value === 'object' && value !== null && (value as Texture).isTexture === true;

/** 물체 아래의 모든 메시·점이 쓰는 지오메트리와 재질, 재질이 쓰는 텍스처를 놓아 줍니다. */
export function disposeObject(root: Object3D) {
  // 같은 재질을 여러 메시가 함께 쓰므로 Set에 모아 한 번씩만 놓습니다.
  const materials = new Set<Material>();
  // traverse: 물체와 그 아래의 모든 자식을 차례로 방문합니다.
  root.traverse((object) => {
    const drawable = object as Object3D & { geometry?: { dispose(): void }; material?: Material | Material[] };
    drawable.geometry?.dispose();
    const material = drawable.material;
    if (Array.isArray(material)) material.forEach((item) => materials.add(item));
    else if (material) materials.add(material);
  });
  materials.forEach((material) => {
    // 재질의 속성 가운데 텍스처인 것(map, normalMap 등)을 찾아 놓습니다.
    Object.values(material).forEach((value) => {
      if (!isTexture(value)) return;
      const image: unknown = value.image;
      value.dispose();
      // 디코딩된 이미지(ImageBitmap)는 가비지 컬렉터를 기다리지 않고 바로 닫습니다(두 번 닫아도 괜찮음).
      if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close();
    });
    material.dispose();
  });
}

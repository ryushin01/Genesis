// 교체 모델을 먼저 읽고, 없거나 망가졌으면 기본 모델로 대신하는지 확인합니다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPreferred } from './loadPreferred';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadPreferred', () => {
  it('교체 모델이 없으면 기본 모델만 읽는다', async () => {
    const load = vi.fn(async (url: string) => url);
    await expect(loadPreferred(load, undefined, '/models/a.glb', new AbortController().signal)).resolves.toBe('/models/a.glb');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('교체 모델이 있으면 그것을 쓴다', async () => {
    const load = vi.fn(async (url: string) => url);
    await expect(loadPreferred(load, '/models/custom/a.glb', '/models/a.glb', new AbortController().signal)).resolves.toBe(
      '/models/custom/a.glb',
    );
  });

  it('교체 모델을 읽지 못하면 경고를 남기고 기본 모델로 대신한다', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const load = vi.fn(async (url: string) => {
      if (url.includes('custom')) throw new Error('망가진 파일');
      return url;
    });
    await expect(loadPreferred(load, '/models/custom/a.glb', '/models/a.glb', new AbortController().signal)).resolves.toBe('/models/a.glb');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('화면을 떠나 멈춘 경우에는 기본 모델을 받지 않고 그대로 끝낸다', async () => {
    const leaving = new AbortController();
    const load = vi.fn(async () => {
      leaving.abort();
      throw new DOMException('멈춤', 'AbortError');
    });
    await expect(loadPreferred(load, '/models/custom/a.glb', '/models/a.glb', leaving.signal)).rejects.toThrow('멈춤');
    expect(load).toHaveBeenCalledTimes(1);
  });
});

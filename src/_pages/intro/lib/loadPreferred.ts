// 교체 모델을 먼저 읽고, 없거나 망가졌으면 기본 모델로 대신하는 도우미.
// 기본 모델은 저장소에 들어 있으므로 오프라인에서도 장면이 그대로 뜹니다.

/**
 * @param load 주소를 받아 모델을 읽는 함수(받기 + 해석)
 * @param custom 교체 모델 주소(없으면 기본 모델만 읽음)
 * @param fallback 기본 모델 주소
 * @param signal 화면을 떠날 때 울리는 신호. 울렸으면 기본 모델을 받지 않고 오류를 그대로 던집니다.
 */
export async function loadPreferred<T>(
  load: (url: string) => Promise<T>,
  custom: string | undefined,
  fallback: string,
  signal: AbortSignal,
): Promise<T> {
  if (!custom) return load(fallback);
  try {
    return await load(custom);
  } catch (error) {
    if (signal.aborted) throw error;
    // 화면에는 기본 모델이 보이므로, 왜 교체가 안 되었는지 개발자 도구에서 알 수 있게 경고만 남깁니다.
    // 문구는 영어로 둡니다. 문자열의 한글은 화면 글꼴(GenesisSerif)에 들어가야 해서, 화면에 안 보이는 경고 때문에 글꼴이 커지지 않게 합니다.
    console.warn(`Custom model failed, using the default model instead: ${custom}`, error);
    return load(fallback);
  }
}

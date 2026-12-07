// 3D 모델 파일(glb)을 받는 함수. HTTP 요청 라이브러리 ky를 씁니다(fetch를 감싸 진행률·오류 처리를 쉽게 해 줌).
import ky, { isHTTPError } from 'ky';

/**
 * 모델 파일을 받아 ArrayBuffer(날것의 바이트 묶음)로 돌려줍니다.
 * @param url 받을 주소
 * @param signal 이 신호가 울리면 받기를 멈춥니다
 * @param onProgress 받은 비율(0~1)을 알려 줄 함수(없어도 됨)
 */
export async function fetchModel(url: string, signal: AbortSignal, onProgress?: (ratio: number) => void): Promise<ArrayBuffer> {
  // try { … } catch: 안에서 난 오류를 잡아, 쓰는 쪽이 다루기 쉬운 모양으로 바꿔 다시 던집니다.
  try {
    return await ky
      .get(url, {
        signal,
        // 같은 주소를 다시 시도하지 않고(ky의 기본은 재시도), 큰 모델을 느린 망에서도 받을 수 있게 시간 제한을 두지 않습니다.
        retry: 0,
        timeout: false,
        // 진행률은 알려 달라고 했을 때만 잽니다. 전체 크기(Content-Length)를 서버가 알려 주지 않으면 비율을 낼 수 없어 건너뜁니다.
        onDownloadProgress: onProgress
          ? ({ transferredBytes, totalBytes }) => {
              if (totalBytes) onProgress(Math.min(1, transferredBytes / totalBytes));
            }
          : undefined,
      })
      .arrayBuffer();
  } catch (error) {
    // 우리가 멈춘 경우: 예전 Fetch API와 같이 이름이 AbortError인 오류로 끝냅니다(쓰는 쪽이 "실패"와 "그만둠"을 가릴 수 있게).
    if (signal.aborted) throw new DOMException('장면을 만들기 전에 화면을 떠났습니다.', 'AbortError');
    // 서버가 404·500 등으로 답한 경우: 어느 주소가 어떤 상태였는지 담아 던집니다.
    if (isHTTPError(error)) throw new Error(`${url}: ${error.response.status}`);
    throw error;
  }
}

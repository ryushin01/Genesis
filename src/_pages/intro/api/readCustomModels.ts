// 교체 모델 폴더(public/models/custom)를 읽는 서버 전용 함수. 서버 컴포넌트 IntroPage만 부릅니다.
// 정적 내보내기라 빌드할 때 한 번 읽어 HTML에 주소를 넣고, 개발 서버(pnpm dev)에서는 새로 고칠 때마다 다시 읽습니다.
// 그래서 파일을 넣기만 하면 목록을 손으로 고치지 않아도 바로 쓰입니다.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { type CustomModelUrls, pickCustomModels } from '../model/customModels';

/** 저장소의 교체 모델 폴더. next dev·next build는 저장소 맨 위에서 돌므로 process.cwd()가 기준입니다. */
const DEFAULT_DIR = join(process.cwd(), 'public', 'models', 'custom');

/** 폴더의 glTF 파일을 부품별 주소로 돌려줍니다. 폴더가 없거나 읽을 수 없으면 기본 모델만 쓰도록 빈 결과를 돌려줍니다. */
export function readCustomModels(dir = DEFAULT_DIR): CustomModelUrls {
  try {
    return pickCustomModels(readdirSync(dir));
  } catch {
    return {};
  }
}

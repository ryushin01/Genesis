// 정적 내보내기(output: 'export')에서는 서버가 없으므로, 이 파일을 빌드할 때 한 번만 만들어 두라고 알립니다(force-static).
export const dynamic = 'force-static';

export { robots as default } from '@/_app/seo';

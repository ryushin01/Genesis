// Next가 브라우저에서 "화면을 그리기 전에" 가장 먼저 실행해 주는 파일(파일 이름이 약속).
// 첫 화면을 그리다 난 오류도 놓치지 않도록 여기서 모니터링을 켭니다.
import { initMonitoring } from '@/_app/monitoring';

initMonitoring();

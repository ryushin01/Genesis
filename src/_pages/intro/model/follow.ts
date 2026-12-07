/*
 * 목표 값을 부드럽게 따라가는 "추종기"(임계 감쇠 2차 추종기).
 *
 * 왜 필요한가? 마우스 휠을 한 칸 굴리면 스크롤 위치가 계단처럼 뚝 바뀝니다. 장면이 그 값을 그대로 쓰면 카메라가 덜컥거립니다.
 * 그래서 "목표(스크롤 위치)"와 "실제로 쓰는 값" 사이에 이 추종기를 두어, 실제 값이 목표를 부드럽게 쫓아가게 합니다.
 *
 * 왜 2차인가? 1차(단순 지수 감쇠)는 목표가 갑자기 바뀌는 순간 속도가 튑니다. 추종기 두 개를 이어 붙이면
 * (middle이 목표를 쫓고, value가 middle을 쫓는 꼴) 위치와 속도가 모두 매끄럽게 이어집니다.
 *
 * 아래 식은 "목표가 dt초 동안 그대로"라고 보고 미분방정식을 정확히 푼 결과입니다. 근사식이 아니라서 프레임 간격이
 * 달라도(60Hz·120Hz 화면, 프레임이 밀릴 때) 같은 궤적을 그립니다(follow.test.ts가 확인).
 */
/**
 * 추종기를 하나 만듭니다.
 * @param rate 따라가는 빠르기. 클수록 목표에 빨리 붙습니다(장면은 스크롤 9, 포인터 6.5, 시야각 5를 씀).
 * @param initial 처음 값. 적지 않으면 0입니다(= 0은 "기본값" 문법).
 */
export function createFollower(rate: number, initial = 0) {
  // value: 바깥에서 실제로 쓰는 값. middle: 목표와 value 사이의 중간 단계(속도가 튀지 않게 하는 완충 역할).
  let value = initial;
  let middle = initial;
  // 함수 안의 변수(value, middle)를 기억하는 객체를 돌려줍니다. 이렇게 함수가 만든 변수를 계속 붙잡고 있는 것을 "클로저"라고 합니다.
  return {
    // get value(): 읽기 전용 속성(getter). follower.value처럼 괄호 없이 읽고, 바깥에서 값을 바꿀 수는 없습니다.
    get value() {
      return value;
    },
    /** dt초만큼 시간이 흘렀다고 보고 target을 향해 움직인 뒤 새 값을 돌려줍니다. 매 프레임 한 번씩 부릅니다. */
    step(target: number, dt: number) {
      // e^(−rate·dt): dt초 뒤에 목표와의 차이가 얼마나 남는지(0~1). dt가 길수록 0에 가까워져 더 많이 따라잡습니다.
      const decay = Math.exp(-rate * dt);
      // value의 새 값. (value - target)은 지금의 차이, rate * dt * (middle - target)은 중간 단계가 끌고 오는 몫입니다.
      value = target + (value - target + rate * dt * (middle - target)) * decay;
      // middle은 단순 지수 감쇠로 목표를 쫓습니다. value를 먼저 계산해야 합니다(위 식이 고치기 전의 middle을 쓰기 때문).
      middle = target + (middle - target) * decay;
      return value;
    },
    /**
     * 목표에 충분히 가까워 더 움직이지 않아도 되는지 알려 줍니다.
     * 장면은 정지 중에 이 값이 true가 되면 그리기를 멈춰 배터리를 아낍니다. value와 middle 둘 다 가까워야 정말 멈춘 것입니다.
     */
    settled(target: number, epsilon: number) {
      return Math.abs(target - value) < epsilon && Math.abs(target - middle) < epsilon;
    },
  };
}

// ReturnType<typeof 함수>: 그 함수가 돌려주는 값의 타입을 뽑아냅니다. 타입을 손으로 다시 적지 않아도 함수와 항상 같습니다.
export type Follower = ReturnType<typeof createFollower>;

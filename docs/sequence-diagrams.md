# 시퀀스 다이어그램

project zero 홍보 홈페이지는 서버 데이터 없이 정적으로 동작합니다. 핵심은 스크롤로 움직이는 인트로 장면입니다. (1~3절은 1.5.0, 4절은 1.11.0 기준)

## 1. 인트로 장면 준비

불사조 모델과 비행 타임라인은 HTML에서 미리 받기 시작하고, 장면은 그 셋만 받으면 띄웁니다. 깃털·로고는 그 뒤에 받습니다.

```mermaid
sequenceDiagram
    actor 방문자
    participant 페이지 as IntroPage<br/>(서버 컴포넌트)
    participant 인트로 as IntroExperience<br/>(클라이언트 컴포넌트)
    participant 장면 as createPhoenixScene<br/>(three.js, import()로 받음)
    participant 모델 as /models

    방문자->>페이지: / 열기
    페이지-->>방문자: HTML + preload(phoenix-crystal.glb, phoenix-flight*.glb)<br/>동작 줄이기면 받지 않음
    방문자->>인트로: 하이드레이션(useReducedMotion: null → true/false)
    alt 동작 줄이기 켬
        인트로-->>방문자: 캔버스 없이 정지 장면·결말 이미지와 모든 글
    else 꺼짐
        인트로->>인트로: 이펙트 ① 스크롤·크기 리스너(signal로 묶음), --progress·--reveal 맞춤
        인트로->>인트로: ref 콜백: 마우스를 따라오는 원(창 밖으로 나가면 숨김)
        인트로->>장면: 이펙트 ② import() 후 createPhoenixScene(canvas, { onProgress, signal })
        장면->>모델: 불사조 + 가로·세로 타임라인을 동시에(미리 받던 요청을 그대로 씀)
        모델-->>장면: 받은 비율
        장면-->>인트로: onProgress → 상태 { status: 'loading', percent }
        alt WebGL을 쓸 수 없거나 받지 못함
            장면-->>인트로: 실패 → 상태 { status: 'failed' }
            인트로-->>방문자: CSS 배경과 글자만
        else 장면을 띄우기 전에 화면을 떠남
            인트로->>장면: signal 중단(AbortSignal.any로 묶인 신호)
            장면->>장면: 받던 모델을 멈추고 만든 자원을 놓음
        else 준비됨
            장면->>장면: 부품 만들기 → 셰이더 준비(compileAsync), 단계 사이에 브라우저에 틈 주기
            장면-->>인트로: PhoenixScene (setProgress, setPointer, setPaused, stop, dispose)
            인트로->>장면: adoptScene(useEffectEvent): 그 순간의 정지 상태와 스크롤 위치를 넘김
            인트로-->>방문자: 상태 { status: 'ready' } → 정지 버튼 표시, 카운트다운이 끝나면 로딩 화면이 서서히 사라지며 장면으로 이어짐
            장면->>모델: feathers.glb, phoenix-logo.glb, phoenix-feather.glb (뒤에서)
            모델-->>장면: 셰이더를 준비한 뒤 끝 장면의 깃털·로고·결정 깃털 추가
        end
    end
```

## 2. 스크롤에 따른 장면 진행

```mermaid
sequenceDiagram
    actor 방문자
    participant 창 as 브라우저
    participant 인트로 as IntroExperience
    participant 장면 as PhoenixScene
    participant 시각 as flightTime · sampleTimeline<br/>(model/timeline)
    participant 비행 as createFlight<br/>(lib/scene/flight)

    방문자->>창: 스크롤
    창->>인트로: scroll (requestAnimationFrame으로 프레임마다 한 번)
    인트로->>인트로: 장 위치를 모두 읽은 뒤 --progress, --reveal, 장 이름 쓰기
    인트로->>장면: setProgress(진행도 0~1)
    loop 매 프레임 (정지 중에는 따라잡을 때까지만)
        장면->>장면: 진행도·포인터·시야각을 2차 추종기로 부드럽게 따라감
        장면->>시각: flightTime(진행도) → 시각(초), sampleTimeline(시각)
        시각-->>장면: 불길·폭발·흩어짐·깃털 빛·로고·색 보정 값
        장면->>비행: seek(시각) (가로 또는 세로 화면용 타임라인)
        비행-->>장면: 카메라·불사조·태양·깃털의 위치, 날갯짓 클립 번호, 어둠
        장면->>장면: 불사조가 보일 때만 윤곽(밉맵 렌더 타깃)을 그림
        장면->>장면: 배경·유성우 → 불사조·불티·별 → 작은 깃털·로고 순으로 그림
        alt 45프레임 평균이 34fps 아래
            장면->>장면: 렌더링 해상도를 0.75배씩 낮춤(0.4배까지)
        end
    end
    방문자->>인트로: 정지 버튼
    인트로->>장면: setPaused(true)
    장면->>장면: 스크롤과 포인터를 따라잡은 뒤 그리기를 멈춤
    인트로->>인트로: 스크롤 안내 선의 CSS 애니메이션도 멈춤
```

## 3. 메인으로 이동(화면 전환)

```mermaid
sequenceDiagram
    actor 방문자
    participant 인트로 as IntroExperience
    participant 장면 as PhoenixScene
    participant 라우터 as Next 라우터<br/>(next/link)
    participant 전환 as ViewTransition<br/>(RootLayout)

    방문자->>인트로: 맨 아래 "메인으로 들어가기" (키보드 초점이면 먼저 맨 아래로 스크롤)
    인트로->>장면: stop() (마지막 그림은 캔버스에 남음)
    인트로->>라우터: /main 으로 이동(트랜지션)
    라우터->>전환: 화면 교체
    alt View Transitions 지원 + 동작 줄이기 꺼짐
        전환-->>방문자: 인트로와 메인이 겹쳐 바뀜
    else 그 밖
        전환-->>방문자: 바로 바뀜
    end
    인트로->>장면: 이펙트 정리 → dispose()
    장면->>장면: 자원과 WebGL 컨텍스트를 놓아 줌(forceContextLoss)
    방문자->>라우터: 메인의 "Return to Intro"
    라우터-->>방문자: 인트로를 새로 그리고 장면을 다시 만듦(1번 흐름)
```

## 4. 메인 화면의 진행 점·맨 위로·링크 공유

메인(`/main`)은 서버 컴포넌트이고, 스크롤 위치나 브라우저 기능이 필요한 세 부품만 클라이언트 컴포넌트입니다(`src/_pages/main/ui`의 `SectionProgress`·`BackToTop`·`ShareLink`, 1.9.0~1.11.0).

```mermaid
sequenceDiagram
    actor 방문자
    participant 점 as SectionProgress<br/>(nav "구역 진행")
    participant 관찰 as IntersectionObserver
    participant 위로 as BackToTop
    participant 공유 as ShareLink
    participant 기기 as 브라우저 기능<br/>(navigator.share · clipboard)

    방문자->>점: 스크롤
    관찰-->>점: 구역마다 보이는 비율(1% 눈금)
    점-->>방문자: 가장 많이 보이는 구역 점에 aria-current="true"
    방문자->>점: 점(<a href="#구역">) 누름
    점-->>방문자: 그 구역으로 이동, 초점을 구역으로(스크립트가 없어도 링크 이동은 됨)

    방문자->>위로: 첫 화면 높이 이상 스크롤
    위로-->>방문자: 오른쪽 아래 "↑ Top" 버튼이 생김(맨 위에서는 그리지 않음)
    방문자->>위로: 버튼 누름
    위로-->>방문자: scrollTo(0, instant), 초점을 본문 시작(#content)으로
    Note over 위로: PageUp·Home으로 올라가 버튼이 사라질 때 초점이 버튼에 있었으면 #content로 옮김(1.9.1)

    방문자->>공유: '링크 공유' 누름(처리 중에는 aria-disabled)
    alt navigator.share 있음
        공유->>기기: share({ title, url: 대표 주소/main })
        기기-->>방문자: 기기 공유 창(취소도 실패로 보지 않음)
    else 공유 기능이 없거나 취소 외 오류
        공유->>기기: clipboard.writeText(대표 주소/main)
        공유-->>방문자: role="status" "링크를 복사했어요"
    else 둘 다 실패
        공유-->>방문자: role="status" "복사하지 못했어요…" + 읽기 전용 주소 칸
    end
```

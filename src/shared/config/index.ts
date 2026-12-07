// 사이트 전체가 함께 쓰는 고정 값. FSD의 shared 계층은 어느 화면에서든 가져다 쓸 수 있는 가장 아래층입니다.
// 같은 글자를 여러 파일에 따로 적으면 하나만 고치고 잊기 쉬워서 한곳에 모읍니다.
/** 운영 주소. canonical·Open Graph·sitemap처럼 "절대 주소"가 필요한 곳에 씁니다. 주소가 바뀌면 여기만 고칩니다. */
export const SITE_URL = 'https://zero.ryushin0.co.kr';

/** 사이트 이름. 브라우저 탭 제목과 공유 미리보기에 씁니다. */
export const SITE_NAME = '프로젝트 제로';

/** 사이트 설명. 검색 결과와 공유 미리보기에 보이는 한 문장입니다. */
export const SITE_DESCRIPTION = '다양한 신화관이 얽히고 우주적 규모로 확대되어 SF 전쟁까지 이어지는 대서사시, 소설 프로젝트 제로.';

/** 3D 모델·글꼴의 출처(CC BY 4.0 등)는 화면이 아니라 README의 출처 표에 적고, 화면에서는 이 주소로 잇습니다. */
export const SOURCES_URL = 'https://github.com/ryushin01/Genesis#출처';

/**
 * 메인의 기록 보관소(세계관·인물·세력·연대기) 구역과 메뉴의 "기록" 항목을 보일지.
 * 작품 콘텐츠가 완성될 때까지 숨깁니다(1.6.1, 사용자 결정). 다시 켤 때는 true로 바꾸고,
 * 시각 회귀 기준 이미지를 다시 만듭니다(개발 가이드 '작품 내용 바꾸기').
 */
export const SHOW_ARCHIVE: boolean = false;

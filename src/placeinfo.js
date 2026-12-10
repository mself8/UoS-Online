// 장소 카드 (사용자 2026-12-08 "채팅에 사진도 넣어줄래? 보건소 퀘스트는 보건소 사진을 넣고 몇층에 있다 등등을 정보를 넣는 거지 … 정보 제공이 돼야돼").
//   투어 한 칸이나 퀘스트를 끝내면 정송윤 선배가 개인톡으로 "실제로는 이렇게 하면 돼" 하고 보낸다 (game.js sendCard). 사진·정보는 서울시립대학교 공식 홈페이지에서 가져와 출처를 단다
//   (사용자가 고른 1안 '학교 공식 사진'). 학교 밖 장소(회기역 등)는 사진 없이 정보만.
//   PLACE_CARDS[key] = { name, img: data/places/ 사진(없으면 null), where 위치, hours 운영, steps 이용 절차, tip 한 줄, src 출처 주소, srcName 출처 이름, say 선배 말, pos F 창 사진 세로 위치 % }
import { DEPT_OFFICES } from './professors_data.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

//   사진 © 서울시립대학교 (홈페이지·중앙도서관 홈페이지, 카드마다 실린 페이지를 src 로). 2026-12-08 조사.
//   공식 사진이 없는 곳(보건소·증명 발급기·장학팀)은 그 건물 사진을 쓰고 imgOf 로 밝힌다
//   2026-12-09 사람이 나온 사진 4장(학생식당 배식대·IT Help Center 개소식·자주터 동아리 부스·후문 개소식)은 얼굴을 모두 모자이크해서 쓴다 (사용자 "모자이크 해서 넣어줘")
const U = 'https://www.uos.ac.kr/kor/html/';
// 2026-12-09 사진 조사(사용자 "학식이나 스시마루 등등은 서칭해줘 그리고 다른 건물이나 가게들도 다 서칭해줘"): 건물 외관은 학교 홈페이지 갤러리의 2023~2026 전경 사진,
//   운동 시설은 영문 홈페이지 사진. 사진을 정보와 다른 곳에서 가져왔으면 imgSrc·imgSrcName 으로 사진 출처를 따로 단다 (credit). 폭 960px 로 줄였다
const GAL = (seq) => `https://www.uos.ac.kr/korEventPhoto/view.do?list_id=JC3&seq=${seq}&sort=1&viewAuth=Y&writeAuth=N&menuid=2000001008003000000&identified=anonymous`;
const GALN = '서울시립대학교 홈페이지 갤러리', ENG = 'https://www.uos.ac.kr/eng/web/contents/UOS_CampusLife_04_04', ENGN = '서울시립대학교 영문 홈페이지', MAPN = '서울시립대학교 캠퍼스맵';
const SH = { imgSrc: GAL(34), imgSrcName: GALN }; // 학생회관 사진 (studenthall.jpg, 2023년 여름 전경)
// 건물 안 편의시설 카드의 출처 (2026-12-09): 학교 편의시설 안내(etc.do~etc11.do), 식당 및 식단표, 스포츠건강진흥원
const ETC = (n) => `${U}life/facility/etc/etc${n}.do`, FOOD = (c) => `https://www.uos.ac.kr/food/placeList.do${c ? `?rstcde=${c}` : ''}`, FOODN = '서울시립대학교 식당 및 식단표';
const SPORT = (p) => `https://his.uos.ac.kr/physical/web/contents/${p}`, SPORTN = '서울시립대학교 스포츠건강진흥원', LIBN = '서울시립대학교 중앙도서관';
export const PLACE_CARDS = {
  cafeteria: { name: '학생회관 학생식당', img: 'data/places/cafeteria.jpg', imgSrc: GAL(308), imgSrcName: GALN, // 1층 B코너 배식대 (2026 사랑의 야식)
    where: '학생회관 1층', hours: '아침 08:30~09:10, 점심 11:00~14:00, 저녁 17:00~18:30',
    tip: 'B코너 5,000원, C코너 3,800원, A코너 라면 2,500원이에요. 라면은 오후 3~5시에도 팔아요. 메뉴는 학교 홈페이지 식단표에서 날마다 볼 수 있어요.', src: FOOD(''), srcName: FOODN },
  libseat: { name: '중앙도서관 열람실 좌석 발권', img: 'data/places/libseat.jpg', imgOf: '3층 좌석 키오스크',
    where: '중앙도서관 3층 (0dB 집중열람실, 0ZONE, 노트북실), 키오스크는 1층·3층',
    hours: '06:00~24:00 (0dB·0ZONE 중 하루씩 번갈아 24시간), 노트북실 24시간',
    steps: ['키오스크에 학생증 찍기, 또는 "시립대 중앙도서관 좌석관리시스템" 앱에 포털 아이디로 로그인', '열람실과 자리 고르기', '좌석표 뽑기 (앱이면 바로 발권)', '끝나기 3시간 전부터 도서관 안에서 연장', '나갈 땐 앱으로 반납'],
    tip: '한 번에 6시간, 연장은 3번까지. 반납 안 하고 나가면 90분 뒤 자동 반납되고 경고가 쌓여요 (3번이면 10일 정지).',
    src: 'https://library.uos.ac.kr/htmlmanager/service/5280', srcName: '서울시립대학교 중앙도서관', say: '자리 잘 뽑았지? 실제 도서관 좌석은 이렇게 써. 반납 꼭 해 📚' },
  studyroom: { name: '중앙도서관 스터디룸', img: 'data/places/studyroom.jpg', imgOf: '3층 스터디룸',
    where: '중앙도서관 3층 노트북실 옆 (4·6·8인실), 1층 커뮤니티라운지 (1인실·오픈스터디·세미나룸)', hours: '06:00~24:00',
    steps: ['좌석관리시스템 앱에 로그인', '스터디룸 현황표에서 시간 고르기 (1시간 단위, 최대 4시간, 7일 전부터)', '시작 앞뒤 10분 안에 대표와 최소 인원이 배석기에 학생증 찍기', '입실', '취소는 시작 1시간 전까지'],
    tip: '10분 안에 확정 안 하면 노쇼예요. 노쇼 3번이면 30일 동안 예약 못 해요.',
    src: 'https://library.uos.ac.kr/htmlmanager/service/5270', srcName: '서울시립대학교 중앙도서관', say: '회의 잘 했어? 스터디룸 예약은 이렇게 해. 노쇼 조심!' },
  print: { name: '복사점 (글뱅크)', img: 'data/places/print.jpg', where: '학생회관 지하 1층 B120', hours: '학기 중 평일 09:00~19:30, 방학 10:00~18:00',
    tip: '복사·출력 말고도 제본, 포스터, 큰 출력을 맡길 수 있어요. 문의 02-6490-2963, 카카오채널 "시립대학교 복사실". 중앙도서관에도 무인 복합기가 있어요 (흑백 50원, 컬러 300원, 교통카드·학생증 태그).',
    src: U + 'life/facility/etc/etc6.do', say: '출력 잘 했지? 복사실은 학생회관 지하야. 제본도 여기서 해 🖨️' },
  irum: { name: '이루매 굿즈샵 (cafe이룸 안)', img: 'data/places/irum.jpg', where: '전농관 1층 cafe이룸 안', hours: '굿즈샵 평일 09:00~18:00',
    tip: '시립대 굿즈는 매장에 직접 가서 사요. 단체 구매 문의 02-6490-5867.',
    src: U + 'life/facility/etc/etc8.do', say: '이룸 가 봤지? 안쪽에 이루매 굿즈샵도 있어 ☕' },
  clinic: { name: '대학보건소', img: 'data/places/studenthall.jpg', imgOf: '학생회관', ...SH, where: '학생회관 2층', hours: '월~금 09:00~18:00 (의사 진료는 목요일 14:00~16:00, 방학엔 없음)',
    tip: '상비약, 응급처치, 쉬는 침대, 목발·휠체어 빌리기까지 다 무료예요. 전화 02-6490-6590.',
    src: 'https://www.uos.ac.kr/eng/web/contents/UOS_CampusLife_04_02', say: '보건소는 학생회관 2층이야. 아프면 참지 말고 가, 다 무료야 🏥' },
  ithelp: { name: 'IT Help Center', img: 'data/places/ithelp.jpg', imgSrc: GAL(191), imgSrcName: GALN, where: '학생회관 2층', hours: '평일 09:00~18:00 (12:00~13:00 쉼)',
    steps: ['포털 → IT서비스 신청 → "[학생용] 다기능사무기기 대여" 신청', '학생증을 들고 IT Help Center 방문', '노트북(150대)이나 태블릿(15대) 받기, 기간 30일', '연장은 노트북 5번(최대 6개월), 태블릿 최대 3개월'],
    tip: '보조배터리도 24시간 빌려요. 여기서 빌리면 무료이고, 교내 무인 대여함(학생회관 2층, 중앙도서관 1층 등)에 반납해요. Office 365, Adobe CC, MATLAB, SPSS는 전산정보원 홈페이지에서 무료로 받아 써요.',
    // 마지막 문장 무료 소프트웨어 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): https://cis.uos.ac.kr/ithelpdesk/html/hw-sw/sw-install.do?identified=anonymous , https://cis.uos.ac.kr/ithelpdesk/html/hw-sw/office365.do?identified=anonymous
    src: 'https://cis.uos.ac.kr/ithelpdesk/html/itservice/ithelpcenterservice.do', srcName: '서울시립대학교 전산정보원', say: '노트북 빌렸지? IT Help Center는 학생회관 2층이야. 보조배터리도 여기서 빌리면 공짜야 💻' },
  lounge: { name: '21세기관 학생라운지', img: 'data/places/lounge.jpg', where: '21세기관 101호 (1층)', hours: '평일 09:00~22:00 (주말·공휴일 쉼)',
    tip: '학생용 PC와 세미나실이 있어요. 문의 학생과 02-6490-6213.',
    src: U + 'life/facility/etc/etc4.do', say: '21세기관 라운지 좋지? 공강 때 쉬기 딱이야 🛋️' },
  cert: { name: '무인 증명서 발급기', img: 'data/places/studenthall.jpg', imgOf: '학생회관', ...SH, where: '학생회관 2층 학생서비스센터 앞, 미래관 1층 로비', hours: '24시간',
    steps: ['발급기에서 포털 아이디·비밀번호로 로그인', '필요한 증명서 고르기', '수수료 결제 (신용·체크카드, 휴대폰 소액결제)', '출력'],
    tip: '국문·영문 한 통에 600원. 교육비 납입증명서, 학생활동 경력증명서는 무료예요.',
    src: U + 'life/minwon/certificate.do?menuid=2000005001002000000', say: '재학증명서 뗐지? 발급기는 학생회관이랑 미래관에 있어. 순서는 이래 🧾' },
  post: { name: '교내 우체국', img: 'data/places/post.jpg', where: '자연과학관 1층', hours: '평일 09:00~18:00 (금융 업무 09:00~16:00), 주말·공휴일 쉼',
    steps: ['인터넷우체국·우체국 앱에서 등기 사전접수하고 바코드 받기', '주소 라벨을 뽑아 우편물에 붙이기', '자연과학관 1층 우체국 창구에서 사전접수 번호(바코드) 보여 주기'],
    tip: '우편 말고도 우체국 예금·보험 업무를 봐요. 전화 02-6490-2960.',
    src: U + 'life/facility/etc/etc9.do', say: '등기 잘 부쳤어? 다음엔 앱으로 미리 접수하면 창구에서 금방 끝나 📮' },
  scholar: { name: '장학팀 (학생처 학생과)', img: 'data/places/studenthall.jpg', imgOf: '학생회관', ...SH, where: '학생회관 2층',
    steps: ['이루넷(wise.uos.ac.kr) 로그인', '장학 → 장학금신청 메뉴', '장학금 고르고 증빙 서류 올리기 (본인 통장 사본 필수)', '"나의 장학금 신청 현황"에서 신청 완료 확인'],
    tip: '교내 가계곤란장학을 받으려면 국가장학금도 꼭 신청해야 해요. 문의 02-6490-6221~6223.',
    src: U + 'auos/organization/center/center4.do', say: '장학금 신청서 냈지? 실제론 포털에서 이렇게 해 💰' },
  nscholar: { name: '국가장학금 신청 (한국장학재단)', img: null, where: '한국장학재단 홈페이지·앱',
    steps: ['인증서 준비', '회원 가입하고 신청서 쓰기 (인적사항, 가족, 학교, 계좌)', '부모님(배우자) 정보 제공 동의', '서류 제출 대상이면 증빙 올리기 (신청 다음 날 확인)', '사이버창구에서 심사 결과 확인'],
    tip: '학기마다 신청 기간이 따로 있어요. 놓치면 그 학기는 못 받아요.',
    src: 'https://www.kosaf.go.kr/ko/scholar.do?pg=scholarship05_12_05', srcName: '한국장학재단', say: '국가장학금 신청했지? 실제 순서는 이래. 부모님 동의 잊지 마 🎓' },
  bill: { name: '등록금 고지서·납부', img: null, where: '학교 포털 (WISE)',
    steps: ['포털(WISE) 등록금 메뉴에서 고지서 확인 (우편으로 안 와요)', '고지서에 적힌 우리은행 가상계좌로 "학생납부금액"을 그대로 입금', '카드로 내려면 카드사 홈페이지에서', '다음 날 오전 11시 뒤 포털 등록정보에서 "완납" 확인'],
    tip: '신입생은 카드 납부와 분할납부가 안 돼요. 메뉴 이름은 해마다 조금씩 바뀔 수 있어요. 학교 공지를 같이 보세요.',
    // 첫 문장 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): 카드 https://www.uos.ac.kr/kor/html/life/scholarship/tuition/tuition.do?identified=anonymous , 분할납부 https://www.uos.ac.kr/kor/html/life/scholarship/tuition/tuition2.do?identified=anonymous
    src: 'https://www.uos.ac.kr/korNotice/view.do?list_id=FA2&seq=6845&identified=anonymous', srcName: '서울시립대학교 공지', say: '고지서 봤지? 납부는 이렇게 하고, 다음 날 완납 확인까지 꼭 해 🧾' },
  jajuteo: { name: '자주터', img: 'data/places/jajuteo.jpg', where: '학생회관 앞 광장', // 사진도 서울시립대신문 기사 (동아리홍보제 부스)
    tip: '동아리홍보제 무대와 부스가 서는 곳이에요. 축제 때 총학생회 부스와 심야영화제도 여기서 열려요.',
    src: 'https://press.uos.ac.kr/news/articleView.html?idxno=14123', srcName: '서울시립대신문', say: '동아리 들었구나! 자주터는 학생회관 앞 광장이야. 행사 때마다 여기 모여 🌳' },
  field: { name: '대운동장', img: 'data/places/field.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '캠퍼스맵 28번', hours: '07:00~21:00',
    tip: '축구장, 농구장, 족구장, 육상 트랙이 있어요. 시설 예약은 스포츠건강진흥원 홈페이지에서 해요.',
    src: U + 'life/facility/physical/physical.do?menuid=2000005006003000000', say: '체전 수고했어! 운동장은 평소에도 저녁 9시까지 열려 있어 ⚽' },
  hall: { name: '대강당', img: 'data/places/hall.jpg', imgSrc: GAL(35), imgSrcName: GALN, where: '캠퍼스맵 27번 (1층 무대·객석, 2층 객석)',
    tip: '1981년에 지은 약 1,500석 강당이에요. 입학식, 졸업식, 큰 공연이 여기서 열려요.',
    src: U + 'auos/guide/map/map_view27.do', say: '대강당은 입학식 했던 거기야 🎭' },
  wellness: { name: '웰니스센터 피트니스룸', img: 'data/places/wellness.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '웰니스센터 1층 (지하 1층 스쿼시, 1층 실내 테니스장)',
    hours: '평일·토 07:00~22:00, 일·공휴일 09:00~21:00', 
    steps: ['스포츠건강진흥원 홈페이지 공지에서 이달 접수 안내 보기', '전자식권 등록된 학생증 챙기기', '평일 09:00~18:00에 웰니스센터 안내데스크 가기', '본인이 직접 등록하고 카드 결제 (대리 등록 안 됨)'],
    tip: '학생 한 달 2만 원 (6개월 11만 4천 원). 운동화·운동복 안 입으면 못 들어가요.',
    src: 'https://his.uos.ac.kr/physical/web/contents/wellness', srcName: '서울시립대학교 스포츠건강진흥원', say: '운동 시작했네? 실제 웰니스 등록은 이렇게 해 💪' },
  centennial: { name: '100주년 기념관', img: 'data/places/centennial.jpg', imgSrc: GAL(6), imgSrcName: GALN,
    where: '2층 100주년기념도서관, 3층 파리바게뜨, 4층 이룸라운지 식당, 8층 스포츠과학과', hours: '100주년 체육관 주중 09:00~21:00',
    tip: '체육관에 농구·배구·배드민턴 코트와 실내 골프 연습장이 있어요. 이룸라운지 식당은 평일 점심 11:30~14:00, 저녁 17:30~19:00.',
    src: U + 'auos/guide/map/map_view37.do', say: '배구 재밌었지? 100주년 기념관엔 체육관 말고도 식당, 빵집이 있어 🏐' },
  dorm: { name: '기숙사 (생활관·국제학사)', img: 'data/places/dorm.jpg', imgOf: '생활관', where: '생활관 캠퍼스맵 22번, 국제학사 34번',
    steps: ['생활관 홈페이지 공지에서 선발 계획 보기', '기간 안에 온라인 신청', '포털(wise.uos.ac.kr/dormitory)에서 추첨 결과 조회', '특약에 동의하고 가상계좌로 관리비 내기 (늦으면 입사 취소)', '입실 날 결핵검사 확인서(6개월 안)와 신분증 내고 입실'],
    tip: '한 학기 관리비: 생활관 76만 4천 원, 국제학사 112만 원 (밥값 따로). 추첨으로 뽑아요.',
    src: U + 'life/facility/house/house.do?menuid=2000005006001000000', say: '기숙사 생활 어때? 입사 신청은 실제로 이렇게 해 🛏️' },
  pond: { name: '하늘못', img: 'data/places/pond.jpg', imgSrc: GAL(298), imgSrcName: GALN, where: '중앙도서관 앞 연못',
    tip: '2004년 이름 공모로 "청명한 하늘빛처럼 늘 맑은 연못"이란 뜻의 하늘못이 됐어요.',
    src: 'https://www.uos.ac.kr/html/prom/newsletter_vol_87/vol87/sub5.htm', srcName: '서울시립대학교 뉴스레터', say: '소원 빌었어? 하늘못 이름엔 이런 뜻이 있어 🌊' },
  lawn: { name: '음악관 앞 잔디', img: 'data/places/lawn.jpg', imgSrc: GAL(126), imgSrcName: GALN, where: '음악관 앞 (음악관 3층 콘서트홀)',
    tip: '잔디에 앉아 연못을 보며 쉬기 좋은 곳이에요. 음악관은 2016년에 지었어요.',
    src: U + 'auos/guide/map/map_view09.do', say: '짜장면 맛있었지? 음악관 앞 잔디는 날 좋을 때 최고야 🥢' },
  // 건물 안 편의시설 (사용자 2026-12-09 "나머지 건물들도 21라운지 처럼 추가적인 시설이 잇는 건 다 표시해줘(ex 법학관 라운지. 학관 식당. 미래관 서브웨이 등등)").
  //   F 장소 창에서 이름만 접어 두고, 누르면 사진·정보. 정보는 학교 편의시설 안내·식당 및 식단표·스포츠건강진흥원·중앙도서관 누리집.
  //   사진은 같은 안내 페이지의 공식 사진(작은 것은 그대로), 큰 공식 사진이 있으면 갤러리·영문 누리집·도서관 것. 학생식당(cafeteria, 맨 위)·IT Help Center 는 이미 있던 사진.
  //   아느칸은 공식 사진이 없어 네이버 블로그 사진에 출처를 단다. 얼굴이 보이는 사람은 모자이크 (아느칸 1명, 실내 테니스장 1명, 커뮤니티라운지 4명)
  //   자연과학관 식당은 서울시립대신문 2023-03-02 기사 사진 (사용자 2026-12-10 "자과관 사진 없어?", 얼굴은 모두 모자이크)
  ankan: { name: '양식당 아느칸', img: 'data/places/ankan.jpg', imgSrc: 'https://blog.naver.com/honestbread/223991755132', imgSrcName: '네이버 블로그 honestbread',
    where: '학생회관 2층', hours: '점심 11:30~13:50',
    tip: '돈가스, 파스타, 스테이크 같은 양식과 샐러드를 팔아요 (대부분 5,000~8,000원). 면·밥·스테이크는 11:30부터 30분마다 10~30개씩 준비해요.', src: FOOD('030'), srcName: FOODN },
  sccafe: { name: '학생회관 카페', img: 'data/places/sccafe.jpg', where: '학생회관 1층', hours: '평일 08:00~19:00',
    tip: '커피, 케이크, 음료를 팔아요. 편하게 쉬어 가는 자리도 있어요. 전화 02-6490-5865.', src: ETC(2) },
  sclounge: { name: '학생회관 라운지', img: 'data/places/sclounge.jpg', where: '학생회관 1층', hours: '자율 운영',
    tip: '학생들이 쉬고 모이는 공간이에요. 문의 학생과 02-6490-6213.', src: ETC(4) },
  screst: { name: '학생 휴게실 (남·여)', img: 'data/places/screst.jpg', where: '학생회관 2층', hours: '평일 09:00~22:00 (주말·공휴일 쉼)',
    tip: '남학생 휴게실과 여학생 휴게실이 따로 있어요. 시설 점검 때는 못 쓸 수 있어요. 문의 학생과 02-6490-6213.', src: ETC(4) },
  sccu: { name: '학생회관 CU', img: 'data/places/sccu.jpg', where: '학생회관 지하 1층', hours: '학기 중 평일 08:30~20:00, 방학 평일 08:50~19:30 (주말·공휴일 쉼)',
    tip: '과자, 음료, 생활용품을 팔아요. 전화 02-6490-5861.', src: ETC('') },
  books: { name: '서점·문구점', img: 'data/places/books.jpg', where: '학생회관 지하 1층 B102호', hours: '학기 중 09:00~19:00, 방학 10:00~16:00 (주말·공휴일 쉼)',
    tip: '수업 책, 고시·자격증 책과 문구, 선물 포장 용품을 팔아요. 전화 02-6490-2962.', src: ETC(5) },
  seminar: { name: '세미나실', img: 'data/places/seminar.jpg', where: '학생회관 지하 1층 B101호', hours: '평일 09:00~18:00',
    tip: '예약해서 쓰는 방이에요. 문의 학생과 02-6490-6213.', src: ETC(4) },
  subway: { name: '써브웨이', img: 'data/places/subway.jpg', where: '미래관 1층', hours: '학기 중 평일 09:00~20:00, 방학 평일 10:00~19:00',
    tip: '여러 가지 샌드위치를 팔아요. 전화 02-6490-5866.', src: ETC(2) },
  mirlounge: { name: '미래관 학생라운지', img: 'data/places/mirlounge.jpg', where: '미래관 지하 1층', // 층은 사용자 2026-12-10 "지하 1층이야"
    hours: '자율 운영',
    tip: '학생들이 쉬고 모이는 공간이에요. 문의 학생과 02-6490-6213.', src: ETC(4) },
  rtlounge: { name: '법학관 알티라운지', img: 'data/places/rtlounge.jpg', where: '법학관 3층', hours: '평일 09:00~22:00 (주말·공휴일 쉼)',
    tip: '학생용 PC와 세미나실이 있어요. 문의 학생과 02-6490-6213.', src: ETC(4) },
  jncafe: { name: '카페 이룸 (전농관 카페)', img: 'data/places/jncafe.jpg', where: '전농관 1층', hours: '평일 08:00~19:00, 토 11:00~17:00',
    tip: '케이크와 음료를 팔아요. 안쪽에 이루매 굿즈샵이 있어요. 전화 02-6490-5872.', src: ETC(2) },
  woori: { name: '우리은행', img: 'data/places/bank.jpg', where: '대학본부 1층', hours: '평일 09:00~16:00 (주말·공휴일 쉼)',
    tip: '학생증 체크카드를 만들 수 있어요. 예금·적금, 인터넷·모바일 뱅킹 가입, 대출, 환전도 해요. 전화 02-2243-7825.', src: ETC(11) },
  natfood: { name: '자연과학관 식당', img: 'data/places/natfood.jpg', imgSrc: 'https://press.uos.ac.kr/news/articleView.html?idxno=13565', imgSrcName: '서울시립대신문', where: '자연과학관',
    tip: '점심과 저녁에 한식 백반을 내요. 메뉴는 학교 홈페이지 식단표에서 날마다 볼 수 있어요. 문의 02-6490-5855.', src: FOOD('040'), srcName: FOODN },
  cgym: { name: '100주년 체육관', img: 'data/places/cgym.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '100주년 기념관', hours: '평일 09:00~21:00',
    tip: '농구, 배구, 배드민턴을 해요. 한 시간에 농구 코트 10,000원, 배드민턴 코트 5,000원이에요. 예약은 스포츠건강진흥원 홈페이지에서 하고, 실내화와 운동복을 챙겨요.', src: SPORT('indoor'), srcName: SPORTN },
  golf: { name: '실내 골프 연습장', img: 'data/places/golf.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '100주년 기념관 (체육관 안)', hours: '평일 07:00~21:00',
    tip: '12타석이 있어요 (왼손 1타석 포함). 한 타석 한 시간 6,000원, 30분 더 하면 4,000원이에요. 예약은 스포츠건강진흥원 홈페이지에서 해요.', src: SPORT('ingolf'), srcName: SPORTN },
  irumlounge: { name: '이룸라운지 (식당)', img: 'data/places/irumlounge.jpg', imgSrc: GAL(148), imgSrcName: GALN, where: '100주년 기념관 나동 4층',
    hours: '평일 아침 08:00~09:00 (김밥), 점심 11:30~14:00, 저녁 17:30~19:00',
    tip: '일반식은 7,000원이고 샐러드·음료 코너가 있어요. 문 닫기 20분 전까지 들어가야 해요. 전화 02-6490-5858.', src: FOOD('010'), srcName: FOODN },
  pb: { name: '파리바게뜨', img: 'data/places/pb.jpg', where: '100주년 기념관 가동 3층', hours: '평일 08:30~19:00',
    tip: '빵, 커피, 음료를 팔아요. 전화 02-6490-5864.', src: ETC(2) },
  dormcvs: { name: '기숙사 편의점', img: 'data/places/dormcvs.jpg', where: '국제학사 1층', hours: '1년 내내 08:00~22:00 (밤 22:00~08:00엔 무인 운영)',
    tip: '빵, 과자, 음료, 생활용품을 팔아요. 쉬어 가는 자리도 있어요. 전화 02-6490-5863.', src: ETC('') },
  itennis: { name: '실내 테니스장', img: 'data/places/itennis.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '웰니스센터 1층', hours: '07:00~22:00 (수업·행사 때는 못 써요)',
    tip: '한 시간에 평일 15,000원, 주말·공휴일 20,000원이에요. 예약은 스포츠건강진흥원 홈페이지에서 하고, 돈은 웰니스센터 카운터에서 카드로 내요.', src: SPORT('wellness2'), srcName: SPORTN },
  squash: { name: '스쿼시장', img: 'data/places/squash.jpg', imgSrc: ENG, imgSrcName: ENGN, where: '웰니스센터 지하 1층', hours: '07:00~22:00',
    tip: '한 시간에 평일 6,000원, 주말·공휴일 7,500원이에요. 예약은 스포츠건강진흥원 홈페이지에서 해요.', src: SPORT('wellness2'), srcName: SPORTN },
  community: { name: '커뮤니티라운지', img: 'data/places/community.jpg', where: '중앙도서관 1층', hours: '24시간',
    tip: 'PC와 창가 좌석, 자유석, 1인 스터디룸, 오픈스터디룸이 있어요. 번호가 붙은 자리는 키오스크로 배정받고, 번호 없는 자리는 그냥 앉아요.',
    src: 'https://library.uos.ac.kr/htmlmanager/service/5280', srcName: LIBN },
  librest: { name: '도서관 휴게실 (남·여)', img: 'data/places/librest.jpg', imgSrc: ETC(4), imgSrcName: '서울시립대학교 홈페이지', where: '중앙도서관 3층', hours: '06:00~23:00 (시험 기간엔 24시간)',
    tip: '남학생 휴게실과 여학생 휴게실이 따로 있어요. 평일 14~15시 청소 시간엔 못 쓸 수 있어요.', src: 'https://library.uos.ac.kr/htmlmanager/service/5151', srcName: LIBN },
  // 책 대출 (사용자 2026-12-10 신입생 정보 "웅 좋다 넣어줘"): 학부생 20책·14일, 1번 연장, 연체일수만큼 대출 정지 https://library.uos.ac.kr/htmlmanager/service/5230
  libloan: { name: '중앙도서관 책 대출', img: null,
    tip: '학부생은 20권을 14일 빌리고, 한 번 연장할 수 있어요. 늦게 내면 늦은 날수만큼 못 빌려요.', src: 'https://library.uos.ac.kr/htmlmanager/service/5230', srcName: LIBN },
  // 싸게 출력하는 곳 (사용자 2026-12-10 "다 채워줘", 아이디어 '저렴하게 인쇄 가능한 교내 전산실·복사실'). 2026-12-10 중앙도서관 홈페이지
  //   복사/출력(service/3322: 값·위치·결제)과 #UOS(전자정보실)(service/5290: 운영시간·좌석·소프트웨어 존). 전자정보실 사진은 없어 정보만
  libpc: { name: '#UOS 전자정보실 (PC·출력)', img: null, where: '중앙도서관 4층', hours: '월~금 09:00~18:00',
    steps: ['입구 자리배석시스템에서 자리 발권 (한 번에 3시간, 1번 연장)', 'PC에서 파일 인쇄', '무인 복합기 오른쪽 단말기에 교통카드나 학생증 대기 (처음엔 회원가입)', '출력물 받기'],
    tip: '출력·복사는 흑백 한 장 50원, 컬러 300원이에요. SAS·SPSS·AutoCAD가 깔린 PC도 있어요. 1층 북토피아 무인 복합기는 24시간 써요.',
    src: 'https://library.uos.ac.kr/htmlmanager/service/3322', srcName: LIBN },
  // 건물·시설 외관 (F 장소 창 맨 위 사진만, 정보 줄 없음). 창의혁신관·시대인재관은 위키미디어 공용 CC BY-SA 4.0 사진(저작자 표기 필수)
  //   2026-12-09: 시설 사진이 맨 위에 있던 4곳(21세기관·중앙도서관·자연과학관·웰니스센터)과 학생회관에 건물 사진 카드를 따로 둔다
  sc: { name: '학생회관', img: 'data/places/studenthall.jpg', ...SH },
  c21: { name: '21세기관', img: 'data/places/c21.jpg', imgSrc: GAL(8), imgSrcName: GALN },
  lib: { name: '중앙도서관', img: 'data/places/lib.jpg', imgSrc: GAL(32), imgSrcName: GALN },
  natb: { name: '자연과학관', img: 'data/places/natb.jpg', imgSrc: GAL(34), imgSrcName: GALN },
  wellcenter: { name: '웰니스센터', img: 'data/places/wellcenter.jpg', imgSrc: U + 'auos/guide/map/map_view32.do', imgSrcName: MAPN },
  gate: { name: '정문', img: 'data/places/gate.jpg', imgSrc: GAL(298), imgSrcName: GALN },
  hq: { name: '대학본부', img: 'data/places/hq.jpg', imgSrc: GAL(3), imgSrcName: GALN },
  it: { name: '정보기술관', img: 'data/places/it.jpg', imgSrc: GAL(34), imgSrcName: GALN },
  mirae: { name: '미래관', img: 'data/places/mirae.jpg', imgSrc: GAL(36), imgSrcName: GALN },
  law: { name: '법학관', img: 'data/places/law.jpg', imgSrc: GAL(35), imgSrcName: GALN },
  humb: { name: '인문학관', img: 'data/places/humb.jpg', imgSrc: U + 'auos/guide/map/map_view05.do', imgSrcName: MAPN },
  civil: { name: '건설공학관', img: 'data/places/civil.jpg', imgSrc: GAL(35), imgSrcName: GALN },
  eng2: { name: '창의혁신관', img: 'data/places/eng2.jpg', imgSrc: 'https://commons.wikimedia.org/wiki/File:%EC%B0%BD%EC%9D%98%ED%98%81%EC%8B%A0%EA%B4%80(%EA%B5%AC.%EC%A0%9C2%EA%B3%B5%ED%95%99%EA%B4%80).jpg', imgSrcName: '대외협력과, CC BY-SA 4.0, 위키미디어 공용' },
  aihall: { name: '시대인재관', img: 'data/places/aihall.jpg', imgSrc: 'https://commons.wikimedia.org/wiki/File:%EC%84%9C%EC%9A%B8%EC%8B%9C%EB%A6%BD%EB%8C%80%ED%95%99%EA%B5%90_%EC%8B%9C%EB%8C%80%EC%9D%B8%EC%9E%AC%EA%B4%80(%EA%B5%AC.%EC%96%B8%EB%AC%B4%EA%B4%80).jpg', imgSrcName: '대외협력과, CC BY-SA 4.0, 위키미디어 공용' },
  baebong: { name: '배봉관', img: 'data/places/baebong.jpg', imgSrc: GAL(34), imgSrcName: GALN },
  jeonnong: { name: '전농관', img: 'data/places/jeonnong.jpg', imgSrc: GAL(37), imgSrcName: GALN },
  gyeongnong: { name: '경농관', img: 'data/places/gyeongnong.jpg', imgSrc: GAL(35), imgSrcName: GALN },
  art: { name: '조형관', img: 'data/places/art.jpg', imgSrc: U + 'auos/guide/map/map_view16.do', imgSrcName: MAPN },
  music: { name: '음악관', img: 'data/places/music.jpg', imgSrc: GAL(33), imgSrcName: GALN },
  scitech: { name: '과학기술관', img: 'data/places/scitech.jpg', imgSrc: GAL(124), imgSrcName: GALN },
  fusion: { name: '시대융합관', img: 'data/places/fusion.jpg', imgSrc: GAL(37), imgSrcName: GALN },
  changgong: { name: '창공관', img: 'data/places/changgong.jpg', imgSrc: GAL(33), imgSrcName: GALN },
  media: { name: '미디어관', img: 'data/places/media.jpg', imgSrc: U + 'auos/guide/map/map_view25.do', imgSrcName: MAPN },
  museum: { name: '박물관', img: 'data/places/museum.jpg', imgSrc: GAL(5), imgSrcName: GALN },
  jajak: { name: '자작마루', img: 'data/places/jajak.jpg', imgSrc: GAL(35), imgSrcName: GALN },
  greenhouse: { name: '자동화온실', img: 'data/places/greenhouse.jpg', imgSrc: U + 'auos/guide/map/map_view26.do', imgSrcName: MAPN },
  tennis: { name: '실외 테니스장', img: 'data/places/tennis.jpg', imgSrc: ENG, imgSrcName: ENGN },
  bball: { name: '농구장', img: 'data/places/bball.jpg', imgSrc: ENG, imgSrcName: ENGN },
  backgate: { name: '후문 (하늘문)', img: 'data/places/backgate.jpg', imgSrc: GAL(146), imgSrcName: GALN }, // 2024 후문 환경개선공사 개소식, 지금 이름은 하늘문
  // 학생회관 카페·CU 카드(sccafe·sccu)는 위 '건물 안 편의시설'에 위치·운영과 함께 있다
  // 학교 밖: 역 2곳과 회기역 파전골목 (위키미디어 공용의 자유 이용 사진, 저작자·라이선스 표기)
  hoegi: { name: '회기역 2번 출구', img: 'data/places/hoegi.jpg', imgSrc: 'https://commons.wikimedia.org/wiki/File:Korail-Hoegi-station-entrance-2-20191023-112252.jpg', imgSrcName: 'LERK, CC BY-SA 4.0, 위키미디어 공용' },
  cheongnyangni: { name: '청량리역', img: 'data/places/cheongnyangni.jpg', imgSrc: 'https://commons.wikimedia.org/wiki/File:Korail-Cheongnyangni_Stn-Building.jpg', imgSrcName: 'IRTC1015, 퍼블릭 도메인, 위키미디어 공용' },
  pajeon: { name: '회기역 파전골목', img: 'data/places/pajeon.jpg', imgSrc: 'https://commons.wikimedia.org/wiki/File:Hoegi_Station_Pajeon_Alley.jpg', imgSrcName: '한국관광공사(촬영 이범수), 공공누리 제1유형, 위키미디어 공용' },
};

// '알고 있나요?' (F 장소 창 카드 밑에 한 줄씩 골라 보여 준다): 장소 id → 이야기 여러 줄.
//   나무위키 '서울시립대학교' 문서들(캠퍼스·상징·역사·이야기·학풍)과 배봉산·전농동·회기역·역동전·대학 언론 문서에서 고른 사실을
//   우리 말로 다시 썼다 (사용자 2026-12-09 "다 좋아", 조사 목록 scratchpad/namu/ideas.md). 판본마다 다르거나 소문인 것은 '~대요'로 쓴다
const POND = [
  '밤에 하늘못 나무다리를 둘이 손잡고 건너면 사귀게 된다는 소문이 있어요. 밤이면 다리 밑에 불이 켜져 분위기가 좋아서 생긴 말이래요.',
  '별명 "배봉탕"은 옆에 배봉산이 있어서 붙었다고들 해요. 옛날에 술 취한 학생이 여기 들어가 목욕을 했다는 소문도 있고요. 그렇게까지 마시진 마세요!',
  '학생들은 하늘못 오리를 "봉덕이"라고 불러요. 평일 오후나 주말엔 잘 안 보여서 "공무원 오리"라는 별명도 있대요.',
  '2011년 무렵부터 붕어 떼와 잉어가 살고 있대요.',
  '1학년 수업에서 하늘못 물로 수질을 재는 실습을 한대요. 미생물 실험 시료로도 쓰고요.',
];
const EMBLEM = '교표는 서울의 S를 바탕으로 했어요. 안쪽으로 모이는 모양은 화합을 뜻한대요.';
const SEONBYEOK = '경농관·박물관·자작마루를 고친 "선벽원"은 2013년 서울시 건축상 최우수상을 받았대요.';
const LAWN = ['음악관 앞 계단식 잔디(노천극장)는 주말이면 동네 주민들이 돗자리를 펴고 쉬거나 운동하러 와요. 2008년 전엔 그냥 잔디 언덕이었대요.'];
const PAJEON = ['회기 파전골목은 1960년대부터 주머니 가벼운 대학생들에게 크고 싼 파전을 팔던 곳이래요.', '한 번 부친 파전을 기름에 다시 튀기듯 구워 내는 집도 있대요.'];
const SUGANG = ['우리 학교는 2021학년도 1학기부터 수강신청 때 창이나 탭을 여러 개 띄우면 안 된대요.'];
export const PLACE_KNOW = {
  pond: POND, deck: POND,
  gate: ['전농동이라는 이름은 조선 임금이 농사 시범을 보이던 밭(적전)이 이 동네에 있어서 붙었어요.',
    '정문 진입로 가운데 흰 ㅅ자 탑은 2010년 12월에 세웠대요. 서울의 "ㅅ"과 사람 "人"을 본뜬 모양이래요.', EMBLEM, '정문에서 후문까지는 걸어서 15분쯤 걸려요.'],
  fusion: [EMBLEM],
  hq: ['대학본부 앞 동문탑 위의 새는 학교 상징 동물 장산곶매예요. 작지만 강하고 도전하는 새라서 골랐대요.'],
  sc: ['학교 교훈은 진리·창조·봉사예요. 학생회관 근처에 교훈탑이 있대요.'],
  gyeongnong: ['경농관은 농업학교 시절인 1937년에 지은 건물이에요. 2020년 12월 서울시 등록문화유산이 됐대요.', SEONBYEOK],
  museum: ['박물관 건물도 1937년에 지었어요. 경농관, 자작마루와 함께 농업학교 시절부터 있던 건물이에요.', '박물관은 한 해에 두 가지 주제로 전시를 연대요.', SEONBYEOK],
  jajak: ['자작마루도 1937년 건물이에요. 고친 뒤 안에 소강당이 생겨서 동아리 공연 장소로 인기래요.', SEONBYEOK],
  jeonnong: ['전농관 앞 전농광장에선 해마다 조각 전공 학생들의 조각작품전이 열린대요.'],
  mirae: ['미래관은 2011년에 지은 12층 건물이에요. 청량리역에서 보이는 시립대 건물은 미래관뿐이래요.'],
  field: ['운동장 북쪽 쪽문은 미래관에서 이름을 따 "미래문"이라고 불러요.'],
  changgong: ['창공관의 옛 이름은 경상관이에요.'],
  aihall: ['시대인재관의 옛 이름은 "언무관"이에요. 신문·방송사(언론)와 학군단(武)이 같이 써서 붙은 이름이래요.'],
  law: ['법학관은 2008년에 지었고, 서울시 건축상을 받았대요.'],
  c21: ['21세기관은 2017년에 카페처럼 고쳤대요.'],
  baebong: ['배봉관은 1977년에 지었고, 처음엔 중앙도서관이었대요.', '배봉관 앞 분수는 2005년 조경학과 30주년을 기념해 놓았대요.'],
  lawn: LAWN, music: LAWN,
  media: ['미디어관엔 학내 언론이 모여 있어요. 서울시립대신문, 방송국 JBS, 영자신문 The UOS Times, 1978년에 창간한 교지 "대학문화"까지요.'],
  dorm: ['생활관은 2006년에 지었어요. 1층 식당은 2019년에 문을 닫고 학생들이 쓰는 주방·카페테리아가 됐대요.', '국제학사는 2011년, 신관은 2018년에 지었어요.'],
  hall: ['2010학년도 입학식 때는 입구에서 서울 수돗물 "아리수" 병을 나눠 줬대요.', '2022학년도 입학식에선 이루매가 내레이션을 맡았대요.'],
  jajuteo: ['가을엔 동아리 축제 인향제가 열려요. 세 학교 체육 교류전 역동전과 같은 때 열린대요.'],
  peak: ['배봉산은 해발 108m예요. 2015년까지 꼭대기에 군부대가 있어서 정상이 넓고 평평해요.',
    '사도세자의 첫 무덤(수은묘, 뒤에 영우원)이 배봉산 자락에 있었대요. 정조가 1789년에 수원으로 옮겼어요.', '1968년 옛 무덤 자리에서 묘지석이 나왔대요.'],
  backgate: ['회기역 쪽 후문의 이름은 하늘못에서 딴 "하늘문"이에요.',
    '회기역에서 하늘문까지 길이 복잡해서 "회기 던전"이라고 불러요. 길바닥 흰 화살표를 계속 따라가면 후문 언덕이 나온대요.', '후문 너머 휘경동엔 하숙을 하는 집이 많아요.'],
  // 회기 세 학교 (나무위키 '역동전': 2019년부터 가을, 트로이카 행사의 한 부분)
  hoegi: ['회기엔 경희대·한국외대·서울시립대 세 학교가 모여 있어요. 세 학교가 함께 여는 행사가 트로이카예요.',
    '가을엔 세 학교가 축구·농구·e스포츠로 겨루는 체육 교류전 "역동전"이 열려요. 2019년부터 해 왔대요.'],
  food_n19873214: PAJEON, food_n20601524: PAJEON, // 버드나무파전·이모네왕파전
  pcbang: SUGANG, ark: SUGANG,
};

// 끝낸 퀘스트(주·서브 id) → 카드
export const QUEST_CARDS ={ club: 'jajuteo', jeonnong: 'field', fest: 'natb', /* 대동제 무대는 자연과학관 앞 (사용자 2026-12-09) */ q6: 'pond', jjajang: 'lawn', gym: 'wellness', volley: 'centennial', dorm: 'dorm', laptop: 'ithelp' };
// 끝낸 투어 칸(행동 종류, content.js goal.tour) → 카드
export const TOUR_CARDS = { libseat: 'libseat', print: 'print', cafe: 'irum', clinic: 'clinic', lounge: 'lounge', cert: 'cert', post: 'post', scholar: 'scholar', nscholar: 'nscholar', bill: 'bill', teammeet: 'studyroom' };

// 출처 줄. what = 사진·정보를 한 곳에서 가져왔을 때 붙일 이름. 사진 출처(imgSrc)가 따로 있으면 '사진: …' 과 '정보: …' 두 줄로 단다
const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
function credit(P, what) {
  const info = esc(P.srcName || '서울시립대학교 홈페이지');
  if (!P.imgSrc) return P.src ? link(P.src, `${what}: ${info}`) : '';
  return link(P.imgSrc, `사진${P.imgOf ? `(${esc(P.imgOf)})` : ''}: ${esc(P.imgSrcName)}`) + (P.src ? link(P.src, `정보: ${info}`) : '');
}

// 개인톡 말풍선 밑 카드 (chat.js render)
export function placeCard(k) {
  const P = PLACE_CARDS[k];
  if (!P) return '';
  const src = credit(P, P.img ? `사진${P.imgOf ? `(${esc(P.imgOf)})` : ''}·정보` : '정보');
  return `<div class="ph-place">${P.img ? `<img src="${esc(P.img)}" alt="${esc(P.name)}" loading="lazy">` : ''}<div><b>📍 ${esc(P.name)}</b>`
    + (P.where ? `<span><em>위치</em>${esc(P.where)}</span>` : '') + (P.hours ? `<span><em>운영</em>${esc(P.hours)}</span>` : '')
    + (P.steps?.length ? `<ol>${P.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '')
    + (P.tip ? `<p>${esc(P.tip)}</p>` : '') + src + '</div></div>';
}

// F 장소 창 맨 위 실제 사진·정보 (사용자 2026-12-08 "웰니스 센터 F 누르면 웰니스 센터 정보랑 사진이 나오게, 그 밑에 버튼들(운동하기, 청강하기)").
//   선배 개인톡 카드(placeCard)와 같은 내용. 장소 id → 카드. 첫 카드 = 건물 사진 (사용자 2026-12-09 "우선 건물 f누르면 건물사진과 밑에 추가적인 시설 이름만 잇고
//   누르면 시설 사진과 설명으로"): 그 밑의 시설은 이름만 접어 두고, 누르면 그 시설 사진과 정보. 건물 안 시설 순서는 층 순서 (1층 → 2층 → 지하)
export const PLACE_MENU_CARDS = {
  lib: ['lib', 'libloan', 'libseat', 'studyroom', 'community', 'librest', 'libpc'],
  sc: ['sc', 'cafeteria', 'sccafe', 'sclounge', 'ankan', 'clinic', 'ithelp', 'scholar', 'cert', 'screst', 'sccu', 'books', 'print', 'seminar'],
  // 가게 장소(print·sccafe·sccu·irum)는 자기 카드가 첫 카드 (shopBg 바탕 사진 출처가 첫 카드). 학생회관 안에선 sc 와 같이 열려 학생회관 순서를 따른다
  print: ['print'], sccafe: ['sccafe'], sccu: ['sccu'], backgate: ['backgate'], irum: ['irum'], c21: ['c21', 'lounge'], mirae: ['mirae', 'subway', 'mirlounge', 'cert'], natb: ['natb', 'post', 'natfood'],
  jajuteo: ['jajuteo'], field: ['field'], hall: ['hall'], wellness: ['wellcenter', 'wellness', 'itennis', 'squash'], centennial: ['centennial', 'cgym', 'golf', 'irumlounge', 'pb'], dorm: ['dorm', 'dormcvs'],
  pond: ['pond'], deck: ['pond'], lawn: ['lawn'], music: ['music', 'lawn'],
  // 2026-12-09 건물 외관 사진
  gate: ['gate'], hq: ['hq', 'woori'], it: ['it'], law: ['law', 'rtlounge'], humb: ['humb'], civil: ['civil'], eng2: ['eng2'], aihall: ['aihall'], baebong: ['baebong'],
  jeonnong: ['jeonnong', 'jncafe', 'irum'], gyeongnong: ['gyeongnong'], art: ['art'], scitech: ['scitech'], fusion: ['fusion'], changgong: ['changgong'], media: ['media'],
  museum: ['museum'], jajak: ['jajak'], greenhouse: ['greenhouse'], tennis: ['tennis'], bball: ['bball'],
  hoegi: ['hoegi'], cheongnyangni: ['cheongnyangni'], food_n19873214: ['pajeon'], food_n20601524: ['pajeon'], // 버드나무파전·이모네왕파전 = 파전골목 사진
};

// 동네 가게 사진 (사용자 2026-12-09 "걍 넣어줘"): 네이버 플레이스의 업체 사진·방문자 리뷰 사진, 네이버 블로그 사진. 3:2 로 잘라 폭 960px(작으면 그대로)로 줄이고
//   EXIF 를 지웠다. 사람 얼굴은 모자이크, 간판·광고 속 그림 얼굴은 그대로. 사진은 data/places/shops/<가게 id>.jpg, 가게 F 창 맨 위에 나오고 출처를 단다.
//   [장소 id, 가게 이름, 출처 (p:플레이스 번호 · r:플레이스 방문자 리뷰 · b:블로그 id/글 번호), 사진 세로 위치 %(간판이 보이게, 없으면 가운데)]
const SHOP_PHOTOS = [
  ['food_kimbapae', '김밥에빠지다', 'p:1918533705'],
  ['food_fourhands', '포핸즈', 'r:1411631795'],
  ['food_jokbo', '낙소당', 'p:2013730180'],
  ['food_jeyuk', '제육볶음나라', 'p:1542038224'],
  ['food_daebok', '대복칼국수', 'p:1458227476', 19],
  ['food_jeonju', '전주식당', 'p:1794944765'],
  ['food_sushimaru', '스시마루', 'p:1608048174'],
  ['food_ogwang', '오광수산', 'p:1094573560', 15],
  ['food_gachiroa', '가치로아', 'b:aofl514/224507615424'],
  ['food_chunha', '춘하추우동', 'b:mom_restart10/224426153860'],
  ['food_green', '그린김밥', 'p:1230565962', 25],
  ['food_maengja', '맹자네 떡볶이', 'b:superstar917/224498293892', 0],
  ['food_juya', '주야식탁', 'p:1288371910'],
  ['food_mara', '마라대국', 'p:1474742592', 38],
  ['food_n35368305', '전주콩나물국밥 회기점', 'p:35368305'],
  ['food_n1413008941', '153구포국수 회기역점', 'b:83079796/224486489069'],
  ['food_n2081513383', '파찌', 'b:kub1231/224451404531', 24],
  ['food_n1104393067', '화계전통 서울시립대점', 'p:1104393067'],
  ['food_n1378597960', '윌리하우스', 'b:dido05_/224502622944'],
  ['food_n1144780269', '카츠정연', 'p:1144780269', 10],
  ['food_n1226458672', '꽃닭', 'p:1226458672'],
  ['food_n2095387791', '우정식당', 'p:2095387791'],
  ['food_n1277439274', '국수천천히', 'p:1277439274'],
  ['food_n37026590', '맘스터치 서울시립대점', 'r:37026590'],
  ['food_n32448657', '맘스터치 휘경점', 'p:32448657'],
  ['food_n1971638204', '등갈비의신화', 'b:ludy_archive/224330779842', 38],
  ['food_n1713641730', '백두산국밥집', 'r:1713641730'],
  ['food_n1505242058', '고기호랑이', 'p:1505242058', 37],
  ['food_n1259979615', '돈돈돼지갈비후라이드 짬뽕', 'p:1259979615'],
  ['food_n1018664890', '진주돈까스', 'p:1018664890', 19],
  ['food_n1435965657', '새마을식당 청량리점', 'b:syanslem/224418076859', 23],
  ['food_n1081849096', '한우개비싸서차린집', 'b:roridays/224505336249'],
  ['food_n18107992', '보성장', 'r:18107992'],
  ['food_n1233205579', '하오짬 중화요리', 'p:1233205579'],
  ['food_n1414769961', '정가양갈비', 'b:dtr_forest/224462232968', 23],
  ['food_n1171803897', '스시준', 'b:idmine4391/224448614771'],
  ['food_n1908897855', '지노돈까스', 'p:1908897855', 9],
  ['food_n1902396116', '세븐패티버거 청량리점', 'b:yuni_blog/224503944488'],
  ['food_n1717353429', '정육정', 'p:1717353429', 4],
  ['food_n55808346', '칼리앤메리', 'b:ch_xny/224482086809'],
  ['food_n1750816654', '착한초밥', 'p:1750816654', 4],
  ['food_n33399508', '마카나이 시립대점', 'r:33399508'],
  ['food_n166828417', '한솥도시락 시립대앞점', 'p:166828417'],
  ['food_n1224760848', 'BBQ치킨 휘경점', 'p:1224760848'],
  ['food_n1621228936', '김밥천국 회기점', 'p:1621228936', 12],
  ['food_n1183391464', '김밥천국', 'p:1183391464', 5],
  ['food_n35483039', '휘경할매순대국', 'p:35483039'],
  ['food_n1210709283', '이문동그집 회기역 직영점', 'p:1210709283', 38],
  ['food_n31744096', '숙이네김밥', 'p:31744096'],
  ['food_n20923317', '피자스쿨 시립대점', 'p:20923317', 41],
  ['food_n1935023558', '마루한', 'p:1935023558'],
  ['food_n881873613', '청년다방 서울시립대점', 'p:881873613'],
  ['food_n18092388', '피자스쿨 경희대점', 'r:18092388'],
  ['food_n1554370905', '밥은화 시립대점', 'p:1554370905', 23],
  ['food_n38232283', '역전우동0410 회기역점', 'b:sisblog/224494814515'],
  ['food_n11626056', '혜성칼국수', 'p:11626056', 9],
  ['food_n1062947147', '타코비 회기점', 'p:1062947147'],
  ['food_n12027076', '안씨네쭈꾸미', 'p:12027076'],
  ['food_n1519069792', '장군뽈따구', 'b:rladkfks6782/224282923390'],
  ['food_n1004869182', '최원석의돼지한판&서해쭈꾸미 시립대점', 'b:yoo_familytrip/224490134737'],
  ['food_n762086477', '봄솔레씨네', 'b:hannahgo_/224270688184'],
  ['food_n36727976', '김치만선생', 'r:36727976'],
  ['food_n20881593', '서울뼈구이 본점', 'p:20881593', 0],
  ['food_n139393560', '카레집', 'p:139393560', 37],
  ['food_n1000180565', '골목족발', 'p:1000180565'],
  ['food_n20691128', '놀부만두', 'p:20691128'],
  ['food_n20601515', '독', 'p:20601515'],
  ['food_n1603223353', '일구19고깃집', 'b:m_zzi_/224497085275'],
  ['food_achieve', '어치브먼트', 'r:1017599940'],
  ['food_n1465450152', '오앤디', 'r:1465450152'],
  ['food_n1840071083', '포엠베이크', 'r:1840071083'],
  ['food_n2026625205', '카페우르르', 'p:2026625205'],
  ['food_n1038429378', '파랑', 'p:1038429378'],
  ['food_n1126748882', '코미토리', 'b:yang_e123/224381253528'],
  ['food_n1069120180', '웰컴투마이홈', 'b:yeobyeobyeoby/224467680784'],
  ['food_n1126255190', '미드나잇 롤러코스터 클럽', 'b:mom_restart10/224408447327'],
  ['food_n1137823573', '싸가지', 'p:1137823573'],
  ['food_n1431249739', '디스위크커피', 'b:seoa__257/224367707614'],
  ['food_n1412876805', '한시십일분', 'p:1412876805'],
  ['food_n35756594', '설빙 서울 회기역점', 'b:ttukk2/224498992187'],
  ['food_n1030255415', '투썸플레이스 휘경점', 'r:1030255415'],
  ['food_n1426290427', '솔리드웍스 경희대점', 'b:djdy1616/224459552292'],
  ['food_n1788281621', '이포크', 'p:1788281621', 62],
  ['food_n37049594', '여느일', 'b:qndbgjti/224468381617'],
  ['food_n1928266959', '망우로30', 'p:1928266959'],
  ['food_n1606902512', '카페시사', 'b:jsweet06/224424429195'],
  ['food_n81033019', '너디블루', 'p:81033019'],
  ['food_n1989742554', '잭펍 회기점 홀덤펍', 'p:1989742554'],
  ['food_n1803377347', '설맥 회기역점', 'b:yonzzzang/224461483420'],
  ['food_n1478848889', '육회왕자연어공주 회기점', 'b:pure1924/224484470683'],
  ['food_n1827502637', '이십세기분식포차', 'p:1827502637'],
  ['food_n2074325264', '엔 회기점', 'p:2074325264'],
  ['food_n2054888262', '구팔영', 'p:2054888262'],
  ['food_n1959202312', '회기호프', 'p:1959202312'],
  ['food_n2012524790', '바다생산 대광어 동대문본점', 'b:bigstar_nh/224497118137'],
  ['food_n1188030507', '할매포차', 'p:1188030507'],
  ['food_n1050979600', '청량회관', 'p:1050979600'],
  ['food_n1626562405', '광어2마리착한횟집', 'p:1626562405', 9],
  ['food_n1015685446', '명동이발관', 'p:1015685446'],
  ['food_n33831606', '개인의 취향', 'p:33831606'],
  ['food_n1286348940', '피식', 'p:1286348940'],
  ['food_n1189862594', '봉구비어 서울시립대점', 'r:1189862594'],
  ['food_n37021094', '이팔사팔공사팔', 'b:zzzzzzzzzzzzz298/223845628958'],
  ['food_n916488048', '간데메소주집', 'p:916488048'],
  ['food_n1283176721', '쏘맥치기 본점', 'p:1283176721'],
  ['food_n32873483', '별주점 시립대점', 'p:32873483', 43],
  ['food_n11762184', '투다리 경희대점', 'p:11762184'],
  ['food_n1040181218', '부산슈퍼', 'p:1040181218', 17],
  ['food_n36215494', '실크로드', 'p:36215494'],
  ['food_n1585227152', '다사리아닭꼬치', 'p:1585227152'],
  ['food_n11763327', '투다리 전농2점', 'p:11763327'],
  ['food_n1875756148', '화야', 'p:1875756148'],
  ['food_n33868942', '북촌가는길', 'p:33868942'],
  ['food_n1843495292', '해피디쉬클럽', 'b:sksk0127/224480787496'],
  ['food_n1082353698', '와인처럼 청량리점', 'p:1082353698'],
  ['food_n1005819918', '후루사토', 'p:1005819918', 25],
  ['pcbang', '레드포스 PC방', 'p:1637243826'],
  ['ark', '아크 PC방', 'p:2054108910'],
  ['billiards', '프라자당구장', 'p:20850595'],
  ['gs25', 'GS25 휘경럭키점', 'p:36210500'],
  ['ourera', '아워에라 시대네컷', 'p:2097376037'],
];
// 블로그 이름: rss.blog.naver.com/<id>.xml 의 제목 (2026-12-09)
const BLOGS = {
  '83079796': 'Trip to trip',
  aofl514: 'sᴇɪᴢᴇ ᴛʜᴇ ᴅᴀʏ, sᴇʀᴇɴᴅɪᴘɪᴛʏ',
  bigstar_nh: '황뚠뚠의 미식은 경험이다',
  ch_xny: 'EVERYTHING RECORD',
  dido05_: '추억은 방울방울',
  djdy1616: '도란찌의 일상생활',
  dtr_forest: '도토리숲 일상생활 :)',
  hannahgo_: 'My favorite things',
  idmine4391: '하다밍의 여행/맛집/리뷰♡',
  jsweet06: '솔로그의 지구별 탐방기',
  kub1231: '벤자민 여행 일기',
  ludy_archive: 'ludy_archive님의 블로그',
  m_zzi_: '나는 나를 지나가는 중',
  mom_restart10: '리텐의 온도| 따듯한 집밥, 초등교육, 엄마의 성장',
  pure1924: '퓨어의 냠냠룰루 —̳͟͞͞♡',
  qndbgjti: '대추나무 인생 걸렸네',
  rladkfks6782: '애러니의 작은 공간',
  roridays: '로리데이즈',
  seoa__257: '배부르면 행복하잖아요',
  sisblog: '배 부 른 삶 ♥',
  sksk0127: '나루의 일상 속 이야기',
  superstar917: '댕조쉬 BLOG',
  syanslem: '::♥ 데일리셔스 라이프 ♥:: 감칠맛나는 맛있는 인생',
  ttukk2: '콩이는 놀거야',
  yang_e123: '소소한 졍',
  yeobyeobyeoby: '여비',
  yonzzzang: 'an ordinary day',
  yoo_familytrip: '육아해Yoo',
  yuni_blog: 'daily archive',
  zzzzzzzzzzzzz298: '고슴이의 맛집탐방기',
};
const SHOP_BG = { food_n19873214: 'pajeon', food_n20601524: 'pajeon', irum: 'irum', print: 'print', sccafe: 'sccafe', sccu: 'sccu' }; // 장소 id → 흐린 바탕 파일 (가게 사진 표 밖)
for (const [id, name, src, pos] of SHOP_PHOTOS) {
  const [k, ref] = src.split(':'), file = id.replace(/^food_/, '');
  PLACE_CARDS[id] = { name, img: `data/places/shops/${file}.jpg`, pos, imgSrc: k === 'b' ? `https://blog.naver.com/${ref}` : `https://map.naver.com/p/entry/place/${ref}?placePath=/photo`,
    imgSrcName: k === 'b' ? `네이버 블로그 '${BLOGS[ref.split('/')[0]]}'` : `네이버 플레이스 '${name}'${k === 'r' ? ' 방문자 리뷰' : ''}` };
  PLACE_MENU_CARDS[id] = [id];
  SHOP_BG[id] = file;
}
// 가게 F 창·가게 안 화면 바탕에 까는 흐린 가게 사진 (사용자 2026-12-09 "배경으로 그 가게 사진을 블러 처리해서 넣어줘"): 미리 흐리게 만든 64px 사진(1KB 안팎, 너무 밝은 사진은 글씨가 읽히게 어둡게)을
//   늘려 깐다 → 큰 사진에 CSS 흐림을 걸지 않아 가볍고, 그 가게를 열 때만 받는다. 사진 없는 가게는 null. credit = 화면 구석 출처 한 줄
export function shopBg(id) {
  if (!SHOP_BG[id]) return null;
  const P = PLACE_CARDS[PLACE_MENU_CARDS[id]?.[0]];
  return { bg: `data/places/shops/bg/${SHOP_BG[id]}.jpg`, credit: `바탕 사진: ${P?.imgSrcName || P?.srcName || '서울시립대학교 홈페이지'}` };
}
// noPhoto(카드): 사진이 다른 건물이면 true (미래관 무인 발급기 카드의 사진은 학생회관) → 사진은 빼고 정보만
// know: 그 장소들의 '알고 있나요?' 줄 (PLACE_KNOW) → 창을 열 때마다 하나를 골라 카드 맨 밑에 펼쳐 둔다
export function placeMenuCard(keys, noPhoto = () => false, know = []) {
  const cards = [...new Set(keys)].map((k) => PLACE_CARDS[k]).filter(Boolean);
  const tip = know.length ? `<details open><summary>💡 알고 있나요?</summary><p>${esc(know[Math.floor(Math.random() * know.length)])}</p></details>` : '';
  if (!cards.length) return tip ? `<div class="pm-card">${tip}</div>` : '';
  const pic = cards.find((P) => P.img && !noPhoto(P));
  const has = (P) => !!(P.where || P.hours || P.tip || P.steps?.length);
  const own = (P) => P !== pic && P.img && P.img !== pic?.img && !noPhoto(P); // 펼친 칸 안 시설 사진: 맨 위 사진과 다를 때만
  const fig = (P, cap) => `<figure><img src="${esc(P.img)}" alt="${esc(P.name)}" loading="lazy"${P.pos != null ? ` style="object-position:50% ${P.pos}%"` : ''}>${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
  const info = (P) => (own(P) ? fig(P, P.imgOf) : '') + (P.where ? `<span><em>위치</em>${esc(P.where)}</span>` : '') + (P.hours ? `<span><em>운영</em>${esc(P.hours)}</span>` : '')
    + (P.tip ? `<p>${esc(P.tip)}</p>` : '') + (P.steps?.length ? `<ol>${P.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '')
    + (own(P) ? credit(P, '사진·정보') : P.src ? link(P.src, `정보: ${esc(P.srcName || '서울시립대학교 홈페이지')}`) : ''); // 사진 출처는 그 사진이 보이는 곳에만
  // 맨 위 사진 바로 밑에 사진 출처 한 줄. 시설은 모두 접어 두고 이름만 (사용자 2026-12-09 "기본은 접힌 상태로")
  return `<div class="pm-card">${pic ? fig(pic, pic.imgOf || pic.name) + credit(pic.imgSrc ? { ...pic, src: null } : pic, '사진') : ''}`
    + cards.map((P) => (has(P) ? `<details><summary>📍 ${esc(P.name)}</summary>${info(P)}</details>` : '')).join('') + tip + '</div>';
}

// 학과 사무실 카드 'office:학과' (사용자 2026-12-10 "과마다 학과 사무실이 다를텐데 그거 반영해서 넣어줘"): 위치·출처는 professors_data.js DEPT_OFFICES,
//   사진은 그 건물 사진. 하는 일: 장학금·복수전공 같은 학사 문의(환경공학부 누리집 "학사 일반 사항은(장학금, 교직이수, 복수전공 등) 학과사무실로 문의하세요"),
//   학과에 내는 서류(인공지능융합대학 공지 '성적취득원 … 학과사무실 제출'), 공지는 학과 누리집. 운영 시간은 단과대학·학과 누리집. 단추는 errands.js officeAction
for (const [dept, [b, where, src]] of Object.entries(DEPT_OFFICES)) {
  const B = PLACE_CARDS[b];
  PLACE_CARDS[`office:${dept}`] = { name: `${dept} 사무실`, img: B.img, imgSrc: B.imgSrc, imgSrcName: B.imgSrcName, imgOf: B.name, where, hours: '평일 09:00~18:00 (점심 12:00~13:00 쉼)',
    tip: '장학금·복수전공 같은 학사 일을 물어보고, 학과에 낼 서류를 내는 곳이에요. 학과 공지는 학과 누리집에 올라와요.',
    src, srcName: src.startsWith(U) ? '서울시립대학교 홈페이지' : '학과·단과대학 누리집', say: `${dept} 사무실 다녀왔지? 장학금이나 복수전공처럼 학과 일은 여기 물어보면 돼 📁` };
}

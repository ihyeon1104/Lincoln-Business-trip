# Lincoln Business Trip Guide V1.1 Preview
2026년 12월–2027년 1월 · 한국어 모바일 우선 출장 생활 가이드

## 먼저 확인
- index.html을 브라우저에서 열면 사이트를 미리 볼 수 있습니다. 일부 모바일 파일 미리보기는 JavaScript를 지원하지 않으므로 데스크톱 브라우저 또는 HTTPS 웹사이트에서 확인하세요.
- 숙소 선택, 검색, 카테고리, 즐겨찾기, 팁·환율 계산기, 시간 표시, 주소 복사, 외부 링크를 제공합니다.
- 날씨는 NWS 공식 API를 브라우저에서 호출합니다. 연결 실패 시 공식 예보 링크를 이용하세요. 환율은 직접 입력하는 방식입니다.
- 좌표 확인 4곳(Holiday Inn, Hampton Inn, Shokunin, Panda Garden)은 A(JSON) 및 B(Universal Link) 방식으로 연결합니다. Hampton은 건물 위치, Panda는 소수점 4자리 공개 좌표로 실제 승하차 위치는 확인 필요합니다. 나머지 장소는 주소 복사 후 Uber에서 직접 입력합니다. iOS에서는 사용자 테스트가 성공했지만 최종 사이트 및 Android에서는 미검증 상태입니다.
- 좌표 출처: https://www.ibegin.com/directory/us/nebraska/lincoln/holiday-inn-express-suites-lincoln-downtown-905-o-street/ ; https://en.wikipedia.org/wiki/Gold_and_Company_Store_Building ; https://www.latlong.net/poi/shokunin-sushi-and-japanese-cuisine-136660 ; https://hashtag.org/local/ne/lincoln/restaurants/panda-garden-node13363938803
- 전체 주소/좌표 및 NWS 실제 수신은 검증 완료 전입니다. 공개 배포 전 또는 배포된 HTTPS 사이트에서 확인하세요.
- 주소 불확실 후보와 구역 단위 목적지는 Uber 버튼을 제외했습니다. 최신 영업시간, 요금, 식당 리뷰는 링크에서 확인하세요.
- 사용자 제공 2024 지도는 구역 분류에 참고했으며 원본 PDF는 공개 재배포용 패키지에 포함하지 않았습니다.

## 무료 배포 (GitHub Pages)
1. https://github.com/ 에서 로그인 후 새 공개 저장소(예: lincoln-guide)를 생성합니다.
2. ZIP 압축을 해제하고 index.html, sw.js, README.md를 저장소 최상위에 업로드합니다.
3. Settings > Pages > Build and deployment에서 Deploy from a branch를 선택합니다.
4. Branch: main, folder: / (root)를 선택하고 Save합니다.
5. Pages 설정 화면에 표시된 실제 URL을 스마트폰에서 확인한 후 공유합니다. URL이 확정되면 QR코드를 생성할 수 있습니다.
6. 공개 저장소이므로 직원 개인 정보, 객실 번호, 회사 내부 일정 등은 업로드하지 마세요.

## 배포 후 확인
- iOS Safari/Android Chrome에서 두 숙소 선택·저장, Google Maps, Uber 호출 화면의 목적지를 테스트합니다(차량 요청은 확정하지 않아도 됩니다).
- NWS 날씨/기상특보 자동 갱신과 °C/°F 전환을 확인합니다. API 미수신 또는 특보 조회 실패 시 경고와 공식 링크를 제공합니다.
- HTTPS 배포 후 최초 접속을 완료하면 서비스 워커가 기본 HTML을 캐시합니다. 외부 지도, Uber, 최신 날씨는 인터넷 연결이 필요합니다.
- 연말연시 영업 여부, 후보 업체 주소, 호텔 편의시설을 최종 확인합니다.
- 장소 편집은 index.html의 raw 배열을 수정하면 됩니다. 배포 후 캐시 변경이 필요하면 sw.js의 CACHE 버전을 바꾸세요.

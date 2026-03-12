# Yeouidogold Packing Uploader

여의도금거래소 패킹 업로드용 탬퍼몽키 스크립트입니다.

## 설치 방법

1. 크롬 또는 엣지에 **Tampermonkey** 확장 프로그램을 설치합니다.
2. 아래 설치 링크를 엽니다.
3. 탬퍼몽키 설치 화면이 뜨면 **설치**를 누릅니다.

## 설치 링크

[Yeouidogold Packing Uploader 설치하기](https://raw.githubusercontent.com/kiwonjin-hash/pickup/main/yeouidogold-packing-uploader.user.js)
## 적용 페이지

- `*://*/*get_order_print_popup.cm*`

## 기능

- 주문 출력 팝업 페이지에서 패킹 업로드 작업 보조
- Google Apps Script 연동 요청 처리

## 업데이트 방법

스크립트가 GitHub Raw 기준으로 연결되어 있으면  
코드 수정 후 `@version` 값을 올리고 GitHub에 다시 올리면 됩니다.

예시:

- `1.0.0` → `1.0.1`

## 파일 구성

- `yeouidogold-packing-uploader.user.js` : 실제 탬퍼몽키 스크립트
- `README.md` : 설치 및 안내 문서

## 주의사항

- Tampermonkey가 설치되어 있어야 합니다.
- 권한 없는 내부 주소나 민감한 키는 스크립트에 넣지 마세요.
- 사이트 구조가 바뀌면 스크립트가 동작하지 않을 수 있습니다.
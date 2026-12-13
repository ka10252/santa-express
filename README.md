# 산타 익스프레스 🎂

크리스마스 케이크를 꾸미고 편지를 써서 링크로 보내는 웹앱.
받는 사람은 상자를 열고, 봉투를 뜯고, 엽서를 뒤집어 편지를 읽어요.

**사이트:** https://santaexpress.pages.dev

- 로그인 없이 만들기 → 링크 공유(카카오톡 등) → 받는 화면
- 배경 · 케이크 · 케이크 문구 · 엽서 · 편지 글씨체 고르기
- 비밀번호 잠금(선택), 여러 명에게 각자 링크, 답장 케이크
- 케이크 + 편지 이미지 저장

## 기술

- [Vite](https://vitejs.dev) + [Preact](https://preactjs.com) + TypeScript (`web/src`)
- Cloudflare Pages + Pages Functions(`web/functions`) + D1(카드 저장)
- 링크 미리보기는 `functions/c/[id].ts` 에서 HTMLRewriter 로 제목 · 설명을 바꿔 넣음

## 실행

```sh
cd web
npm install
npm run db:local     # 로컬 D1 테이블 만들기
npm run build
npx wrangler pages dev dist --port 8788
```

배포 방법은 [docs/deploy.md](docs/deploy.md).

## 저장소에 없는 파일

- **배경음악** `web/public/audio/bgm.mp3`: Pixabay 라이선스상 음원 파일을 따로 배포할 수 없어서 뺐어요.
  [Jingle Bells (lNPLUSMUSIC)](https://pixabay.com/music/christmas-jingle-bells-445113/)를 받아
  [design-src/audio/README.md](design-src/audio/README.md)의 명령으로 소리를 줄여 넣으면 돼요. 없으면 소리 버튼이 숨겨져요.
- **편지 글씨체 3종** (그리운 야옹이엄마 · 히조이 · 부산단디손글씨): 배포 조건을 확인하지 못해 뺐어요.
  각 배포처에서 받아 `web/public/fonts/` 에 `NostalgicYaongiMom.woff2`, `Heejoy.woff2`, `BusanDandiHandwriting.woff2` 로 넣어 주세요.
- **디자인 원본**(그림 원본 · 시안): 코드 주석의 `design-src/...` 경로는 이 저장소에 없어요. 앱에 쓰는 완성 그림은 `web/public/img` 에 있어요.

## 문서

- [docs/decisions.md](docs/decisions.md) — 정한 것과 이유
- [docs/user-flows.md](docs/user-flows.md) — 화면 흐름
- [docs/qa-flow.md](docs/qa-flow.md) — 점검 목록

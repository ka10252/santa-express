# 그림 목록 (산타 익스프레스 · 1차 출시)

기준: 2026-12-09. 출시: 2026-12-12.
파일 위치는 모두 `design-src/imagegen/out/` 기준이다. 정한 이유와 날짜는 [decisions.md](decisions.md)에 있다.

## 만드는 원칙
- **생성 도구**: OpenAI 이미지 모델 `gpt-image-2.6-sunburst`, 품질 medium. 설정 파일은 `design-src/imagegen/*.json`, 실행은 `gen.py`로 한다.
- **그림체**: 케이크·스티커·상자는 붓 질감 그림(배경 투명 PNG)이고, 배경은 반실사 그림이다. 빛은 왼쪽 위에서 온다.
- **화풍 통일 (2026-12-09)**: 상자·봉투 종이·엽서 뒷면을 케이크와 같은 붓 질감으로 다시 만들었다(원본 편집, 위치·크기 유지). 상자는 무늬 없는 매끈한 크림 종이.
- **나눠서 만든다**: 배경, 케이크, 스티커를 따로 만든다. 케이크를 바꿔도 배경은 그대로 쓴다.
- **생성 수**: 종류별로 1장만 만든다. 생성하기 전에 목록을 먼저 확인받는다.
- **일부만 바꿀 때**: 원본 그림을 수정(edits)해서 위치와 크기를 유지한다.
- **참고 그림**: AI에 넣지 않고, 말로만 묘사한다.
- **코드로 만드는 것**: 글씨, 움직임, 색 변형은 코드로 만든다.

## 1차 출시에 쓰는 그림

### 배경 6종 (세로 장면, 케이크 없음)
| 이름 | 파일 |
|---|---|
| 벽난로 거실 | `layer_test/bg_fireplace__2.png` |
| 트리 옆 거실 | `batch_2/bg_tree__1.png` |
| 디너 테이블 | `batch_2/bg_dinner__1.png` |
| 다락방 창가 | `batch_2/bg_attic__1.png` |
| 야외 테라스 (파란 밤, 체크 식탁보, 의자 없음) | `batch_8/bg_terrace_v3__1.png` |
| 초록 벨벳 방 | `batch_3/bg_velvet__1.png` |

### 케이크 5종 (투명 PNG, 트리 케이크와 같은 크림색 두꺼운 원형 받침)
- 화면에서 가로 60% 크기로, 아래에서 12% 위치에 놓는다.

| 이름 | 파일 | 레터링 |
|---|---|---|
| 눈사람 (2단, 하늘색 목도리·모자) | `batch_9/cake_snowman_v4__1.png` | 없음 |
| 트리 (러플 가랜드, 진주, 리본) | `batch_6/cake_tree_v2__1.png` | 없음 |
| 산타 | `batch_9/cake_santa_v3__1.png` | 없음 |
| 딸기 사각 | `batch_9/cake_strawberry_square_v3__1.png` | 앞면, 글씨색 #ad2a24 |
| 리스 (빨간 높은 케이크) | `batch_9/cake_wreath_front_v3__1.png` | 앞면, 원통을 따라 휨, 글씨색 #f2d9b4 |

**케이크 레터링** (코드, `lettering/letter.js`)
- 영문 필기체 2종 중 사용자가 고른다: Yellowtail(자간 0.5) / Pacifico(자간 3).
- 납작한 붓 질감 필터를 쓴다.

### 꾸미기 스티커 4종 (투명 PNG, 화면 꾸미기용, 케이크 위에는 안 올림)
| 이름 | 파일 |
|---|---|
| 호랑가시 | `batch_2/stickers/st_holly.png` |
| 진저브레드 | `batch_2/stickers/st_gingerbread.png` |
| 선물상자 | `batch_2/stickers/st_gift.png` |
| 지팡이 사탕 | `batch_2/stickers/st_candycane.png` |

### 엽서
| 부품 | 파일 |
|---|---|
| A 귀여운 낙서 | `postcard_1/card_A_cute_doodle__1.png` |
| B 클래식 줄무늬 + 트리 | `postcard_1/card_B_classic_tree__1.png` |
| C 빈티지 체크 | `postcard_1/card_C_vintage_check__1.png` |
| D 동화 산타 밤하늘 (글씨 뺀 것) | `postcard_2/card_D_notext__1.png` |
| E 심플 리스 | `postcard_1/card_E_simple__1.png` |
| F 펜 그림 | `postcard_2/card_F_pen__1.png` |
| G 반복 패턴 | `postcard_2/card_G_pattern__1.png` |
| H 타원 창 + 아기 사슴 | `postcard_3/card_H_oval_v2__1.png` |
| 뒷면 (우표 칸 없음, 붓 선 테두리 + 오른쪽 아래 작은 가지) | `restyle_1/card_back_v3__1.png` |
| 봉투 종이 (질감만, 버건디 위에 곱하기로 겹침) | `restyle_1/env_paper_v2__1.png` |

**편지 글씨체 5종**
- 04 그리운 야옹이엄마, 28 나눔 나무정원(굵게), 16 히조이, 22 나눔 손편지체, 17 부산단디손글씨(출처 표시 필요)
- 폰트 파일은 `design-src/artifacts/letterfonts/fonts/`에 있다.

**편지 규칙**
- 본문 최대 500자, 받는 사람·보내는 사람은 각 10자.
- 길면 카드 안에서 스크롤하고, 스크롤바는 보이지 않게 한다.
- "To." / "From."으로 쓴다.

**봉투** (코드로 그림, 레퍼런스: 가리비 뚜껑 봉투)
- 버건디 봉투, 가리비 모양 뚜껑 + 초록 테두리 선, 안감은 무늬 없는 크림 종이.
- 밀랍 봉인 대신 타원 스티커(호랑가시 + To. 이름). 스티커를 누르면 열린다.

**봉투 움직임** (코드, `postcard/index.html`): 스티커 누르기 → 뚜껑 열림(꼭짓점 위로) → 카드가 올라옴 → 봉투가 내려감 → 카드를 누르면 뒤집힘.

### 받는 화면 선물 상자
| 부품 | 파일 |
|---|---|
| 리본이 뚜껑에만 달린 상자 (크림 종이, 버건디 벨벳 리본. 뚜껑·몸통으로 잘라 씀) | `restyle_3/box_lid_ribbon_v3__1.png` |
| 빈 열린 상자 (앞벽·안쪽으로 나눠 그 사이에 케이크) | `restyle_4/box_open_empty_v3__1.png` |

**상자 움직임** (코드, `giftbox/index.html`)
- 상자를 누르면 뚜껑이 리본째 부드럽게 들려 왼쪽으로 빠진다.
- 케이크가 상자 안에서 올라온다.
- 상자는 아래로 빠지고, 케이크가 테이블에 내려앉는다.
- 상자는 케이크보다 12% 크게 둔다.

### 카카오톡 공유 미리보기 (합성, 글자 없음)
| 크기 | 파일 |
|---|---|
| 가로 800×400 | `share/kakao_share_800x400.png` |

- 벽난로 배경 위에 리본 상자(크림 종이, 2026-12-09 새 상자)를 올렸다. 예전 크라프트 상자 버전은 `share/kakao_share_800x400_v1.png`.
- 합성 값: `compose.html?box=.58&floor=.765&bottom=.9`.
- 정사각 800×800(`share/kakao_share_800x800.png`)도 만들었지만 쓰지 않는다.
- 다시 뽑을 때는 `share/compose.html`을 쓴다.

## 코드로 만드는 것 (그림 생성 안 함)
- 배경 뒤 반짝이는 전구
- 케이크 레터링
- 봉투 움직임
- 상자 움직임
- 편지 글씨

## 로고·앱 아이콘 (사용자 제공 그림에서 잘라 씀)
| 항목 | 파일 |
|---|---|
| 로고 (양옆 호랑가시 + SANTA EXPRESS, 금색 리본 없음, 투명, 밝은 바탕용) | `brand/logo.png` |
| 앱 아이콘 (케이크 우표, 크림색 바탕) | `brand/icon_1024.png`, `icon_512.png`, `icon_192.png`, `apple-touch-icon.png`(180), `icon_48.png`, `icon_32.png` |

- 원본은 `docs/design-refs/user-refs/29_logo_stamp.png`, `30_icon_stamp.png`에 있다.

## 만들지 않기로 한 것
| 항목 | 이유 |
|---|---|
| 촛불, 촛불 끄기 연출 | 연출에서 뺌 |
| 케이크 위 꾸미기 소품 (모자·토퍼 등) | 꾸미기는 케이크 5종 고르기 + 스티커로 |
| 우표 | 엽서에 넣지 않기로 함 |
| 밀랍 봉인, 봉투 안감 무늬 | 봉인은 타원 스티커로, 안감은 무늬 없는 종이로 바꿈 |
| 리본 풀리는 움직임, 풀린 리본 그림 | 뚜껑이 리본째 들리는 방식으로 바꿈. 영상 AI는 쓰지 않음 |
| 낙서 → 케이크 AI 변환 | 1차 출시에서 뺌. 보낸 뒤 화면에서 유료 의향만 조사 |

## 쓰지 않게 된 생성 그림
- 예전 후보 그림은 `_dropped/`에 옮겨 두었다.
- 화풍 통일 전 그림(크라프트 상자 `box_3`·`box_4`, 호랑가시 뒷면 `postcard_3/card_back_v2`, `postcard_2/env_*`·`wax_seal`)과 중간 단계(`restyle_1/box_*`, `restyle_2`, `restyle_1/env_liner_v2`)는 쓰지 않는다. 실링왁스는 `restyle_1/wax_seal_v2` 를 다시 씀(2026-12-09, 봉투를 막는 용도 → `web/public/img/seal.webp`).
- 상자 초기 부품은 같은 폴더에 남아 있다: `box_1/box_tied__1.png`, `box_1/ribbon_loose__1.png`, `box_2/box_plain__1.png`, `box_2/box_open__1.png`.

-- 카드 한 장 = 케이크·엽서·편지 내용. 받는 사람마다 링크(links)가 따로 생긴다.
CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  edit_token TEXT NOT NULL UNIQUE,      -- 나만 보는 수정 링크
  parent_link TEXT,                     -- 답장이면 받은 링크 id
  data TEXT NOT NULL,                   -- JSON: bg, cake, lettering, postcard, letter, from
  lock_salt TEXT,
  lock_hash TEXT,                       -- 숫자 4자리 비밀번호 (소금 + SHA-256)
  lock_hint TEXT,
  lang TEXT NOT NULL DEFAULT 'ko',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE links (
  id TEXT PRIMARY KEY,                  -- 받는 사람 링크 /c/<id>
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  to_name TEXT NOT NULL,
  ord INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  opened_at INTEGER,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER
);
CREATE INDEX links_card ON links(card_id);
CREATE TABLE interest (                 -- 낙서 → 케이크 '써 보고 싶어요' (가짜 문 조사)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feature TEXT NOT NULL,
  ref TEXT,
  created_at INTEGER NOT NULL
);

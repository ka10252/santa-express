# 사이트 올리기 (Cloudflare)

코드는 `web/` 폴더. 아래 명령은 모두 `web/` 안에서 실행합니다.

## 처음 한 번

1. Cloudflare 계정에 로그인
   ```
   npx wrangler login
   ```
2. 데이터베이스 만들기
   ```
   npx wrangler d1 create santa-express
   ```
   출력에 나오는 `database_id` 를 `wrangler.toml` 의 `LOCAL-ONLY-REPLACE-AFTER-wrangler-d1-create` 자리에 붙여 넣습니다.
3. 표 만들기
   ```
   npm run db:remote
   ```
4. 사이트 프로젝트 만들기. 이미 쓰이는 이름이면 뒤에 글자가 붙으니 비어 있는 이름을 고릅니다 (지금 주소: `https://santaexpress.pages.dev`).
   이미 누가 쓰는 이름이면 다른 이름을 고르고, `package.json`·`wrangler.toml` 의 `name` 도 같이 바꿉니다.
   ```
   npx wrangler pages project create santaexpress --production-branch main
   ```
5. 비밀번호 잠금용 비밀 값 넣기 (아무도 모르는 긴 글자. 한 번 정하면 바꾸지 않기: 바꾸면 이미 비밀번호를 맞힌 사람이 다시 입력해야 함)
   ```
   openssl rand -base64 32
   npx wrangler pages secret put LOCK_SECRET --project-name santaexpress
   ```

## 올릴 때마다

```
npm run build
npx wrangler pages deploy dist --project-name santaexpress
```

## 로컬에서 확인

```
npm run db:local      # 처음 한 번
npm run preview       # 빌드 후 http://127.0.0.1:8788
```

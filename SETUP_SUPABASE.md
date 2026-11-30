# Fridge Map - Supabase 연결

1. 프로젝트 루트에 `.env.local` 파일을 만들고 `.env.example`을 참고해 URL과 Publishable key를 입력합니다.
2. Supabase Dashboard > SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
3. `npm install` 후 `npm run dev`로 실행합니다.
4. Authentication > URL Configuration에서 개발 주소(`http://localhost:3000` 또는 터미널에 표시되는 Vite 주소)를 Site URL / Redirect URLs에 추가합니다.
5. Authentication > Providers > Email에서 이메일 인증 설정을 확인합니다. 이메일 인증이 켜져 있으면 가입 후 확인 메일을 눌러야 로그인할 수 있습니다.

`sb_publishable_` 키만 브라우저 환경변수에 사용합니다. Secret key / service_role key / DB password는 프론트엔드에 절대 넣지 않습니다.

## 데이터 모델
- `foods`: 사용자별 식품
- `fridge_settings`: 사용자별 냉장고 보관 공간 설정
- 두 테이블 모두 RLS가 활성화되어 있으며 `auth.uid() = user_id`인 데이터만 접근할 수 있습니다.

## 참고
기존 localStorage에 저장되어 있던 식품 데이터는 자동으로 Supabase로 옮겨지지 않습니다. 로그인 후에는 Supabase에 저장된 계정별 데이터가 사용됩니다.

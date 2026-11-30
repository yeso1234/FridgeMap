# Fridge Map

냉장고 속 식품과 보관 위치, 소비기한을 한눈에 관리하는 웹 서비스입니다.

## 1. 프로젝트 소개

Fridge Map은 실제 냉장고의 구조를 본뜬 UI를 통해 식품을 직관적으로 관리할 수 있는 웹사이트입니다.

식품을 냉장고의 원하는 위치에 등록하고, 보관 중인 식품의 정보와 소비기한을 확인할 수 있습니다.

### 주요 특징
- 냉장고 형태의 UI를 통한 시각적인 식품 관리
- 식품 등록, 수정 및 삭제
- 드래그 앤 드롭을 통한 보관 위치 변경
- 식품 검색 및 필터링
- 소비기한 및 소비 예정 기간 관리
- 이메일 및 비밀번호 기반 회원 인증
- Supabase를 이용한 사용자별 데이터 저장

## 2. 주요 기능

### 냉장고 관리
- 냉장고 선반, 서랍, 문 수납칸 등 보관 공간 관리
- 사용자 지정 보관 공간 추가 및 삭제
- 식품의 보관 위치 시각화
- 드래그 앤 드롭으로 식품 이동

### 식품 관리
- 식품 이름, 보관 위치, 구매일, 소비기한 입력
- 수량 및 메모 관리
- 식품 정보 수정 및 삭제
- 식품별 소비 예정 기간 설정

### 소비기한 관리
- 소비기한 임박 및 경과 상태 표시
- 등록일 기준 7일, 15일, 30일, 60일의 소비 예정 기간 설정
- 소비 예정 기간 및 소비기한을 선택적으로 입력 가능

### 식품 목록
- 등록된 식품 전체 목록 확인
- 이름 검색 및 보관 위치별 필터링
- 소비기한 기준 정렬
- 소비기한이 지난 식품 확인

### 사용자 인증 및 데이터 저장
- 이메일 및 비밀번호 회원가입과 로그인
- Supabase 데이터베이스 연동
- 사용자별 식품 및 보관 공간 데이터 저장
- Row Level Security(RLS)를 통한 사용자 데이터 보호

## 3. 기술 스택

| 구분 | 기술 |
|---|---|
| Frontend | React, TypeScript |
| Framework | TanStack Start |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Database | Supabase |
| Authentication | Supabase Auth |
| Server Build | Nitro |

## 4. 실행 방법

### 사전 준비
- Node.js
- npm

### 프로젝트 설치

```bash
npm install
```

### 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 생성하고 다음 항목을 입력합니다.

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

실제 Supabase 프로젝트의 URL과 Publishable Key를 입력해야 합니다.

### 데이터베이스 설정

`supabase/schema.sql` 파일의 SQL을 Supabase SQL Editor에서 실행합니다.

자세한 설정 방법은 `SETUP_SUPABASE.md`를 참고합니다.

### 개발 서버 실행

```bash
npm run dev
```

터미널에 표시되는 Local 주소로 접속합니다.

### 프로덕션 빌드

```bash
npm run build
```

## 5. 프로젝트 구조

```text
src/
├── components/    # UI 컴포넌트
├── hooks/         # 데이터 및 상태 관리
├── lib/           # 공통 유틸리티 및 Supabase 설정
├── routes/        # 페이지 및 라우팅
└── styles.css     # 전역 스타일

public/            # 정적 파일
supabase/          # 데이터베이스 스키마
```

## 6. 개발 방향

Fridge Map은 실제 생활에서 편리하게 사용할 수 있는 냉장고 관리 서비스를 목표로 합니다.

기존 기능의 안정성을 유지하면서 UI 개선, 사용성 향상 및 데이터 관리 기능을 지속적으로 보완합니다.
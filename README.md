# 가계부 (웹)

데스크톱 가계부(CustomTkinter + SQLite)를 **React + FastAPI + Supabase** 웹앱으로 옮긴 프로젝트입니다.

| 화면 | 기능 |
|---|---|
| 🏠 홈 | 이번 달 지출, 지난달 같은 기간 대비, 수입·지출·남은 예산·총 자산, 최근 내역, 카테고리별 지출 |
| 📋 내역 | 통합 검색(메모·카테고리·결제수단·금액·날짜), 기간·구분·결제수단·금액·카테고리 필터, CSV 내보내기 |
| 📊 통계 | 카테고리 비중 도넛, 최근 6개월 수입·지출 막대 (표로 보기 지원) |
| 🎯 예산 | 카테고리별 월 예산, 사용률, 지난달 예산 가져오기, 초과 경고 |
| 🔁 고정 | 매달 반복되는 수입·지출, 날짜가 되면 자동 등록 |
| ⚙️ 설정 | 카테고리·결제수단 관리, CSV 가져오기/내보내기, 샘플 데이터로 초기화 |

단축키: `Ctrl+N` 내역 추가, `Ctrl+F` 검색

> ⚠ 로그인 없이 공개된 앱입니다. 주소를 아는 사람은 누구나 데이터를 보고 바꿀 수 있으니 실제 개인 정보는 넣지 마세요. 지금 들어 있는 데이터는 샘플(가짜) 데이터입니다.

## 구조

```
api/index.py        Vercel Python 함수 진입점 (/api/* → FastAPI)
backend/main.py     FastAPI 라우트
backend/db.py       Postgres 쿼리 (데스크톱 db.py 를 옮긴 것)
backend/sample_data.py
src/                React (Vite) 화면
vercel.json         빌드·라우팅 설정 (함수 리전: 서울 icn1)
```

데이터는 Supabase Postgres 의 `budget` 스키마에 있습니다. 이 스키마는 Supabase Data API 에 노출하지 않고,
가계부 전용 DB 역할 `budget_app` 으로 FastAPI 만 접근합니다.

## 로컬 실행

```bash
cp .env.example .env        # DATABASE_URL 채우기
python -m venv .venv && .venv/Scripts/pip install -r requirements.txt uvicorn python-dotenv
.venv/Scripts/python -m uvicorn backend.main:app --reload --port 8000 --env-file .env

npm install
npm run dev                 # http://localhost:5173 (/api 는 8000 번으로 프록시)
```

## 배포

GitHub `main` 브랜치에 push 하면 Vercel 이 자동으로 배포합니다. Vercel 프로젝트 환경변수에 `DATABASE_URL` 이 필요합니다.

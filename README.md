# Node.js CRUD API Server

Express.js와 MongoDB를 사용한 RESTful API 서버입니다.

## 🚀 주요 기능

- **상품 관리**: CRUD 기능, 카테고리별 필터링, 검색
- **사용자 관리**: 회원가입, 로그인, JWT 인증
- **장바구니**: 상품 담기, 수량 변경, 주문 처리
- **인증/인가**: JWT 토큰, 세션 기반, 역할별 접근 제어
- **실시간 모니터링**: 시스템 메트릭, 헬스체크, 대시보드

## 🛠️ 기술 스택

- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Authentication**: JWT, Session
- **Validation**: Zod
- **Testing**: Jest + MongoDB Memory Server
- **Documentation**: Swagger/OpenAPI
- **Logging**: Winston
- **Monitoring**: 실시간 시스템 메트릭, 헬스체크

## 📦 프로젝트 구조

```
src/
├── core/           # 공통 CRUD 로직
├── products/       # 상품 관리
├── users/          # 사용자 관리
├── carts/          # 장바구니 관리
├── middleware/     # 인증, 에러 처리, 메트릭
├── services/       # 비즈니스 로직
├── routes/         # API 라우팅
└── shared/         # 공통 유틸리티, 모니터링

tests/
├── helpers/        # 테스트 헬퍼
├── unit/           # 단위 테스트
│   └── monitoring/ # 모니터링 테스트
└── integration/    # 통합 테스트
```

## 🧪 테스트

- **128개 단위 테스트** 모두 통과 (100% 성공률)
- **MongoDB Memory Server** 기반 실제 DB 동작 테스트
- **실제 데이터 상태 검증** 가능
- **모니터링 시스템 테스트** 포함

```bash
# 테스트 실행
npm test

# 테스트 커버리지
npm run test:coverage
```

## 🚀 시작하기

```bash
# 의존성 설치
npm install

# 환경 변수 설정
cp env.example .env

# 개발 서버 실행
npm run dev

# 프로덕션 빌드
npm run build
npm start
```

## 📚 API 문서

서버 실행 후 `http://localhost:3000/api-docs`에서 Swagger UI 확인 가능

## 🔧 주요 엔드포인트

### 상품 관리
- `GET /api/products` - 상품 목록 조회
- `POST /api/products` - 상품 생성
- `GET /api/products/:id` - 상품 상세 조회
- `PUT /api/products/:id` - 상품 수정
- `DELETE /api/products/:id` - 상품 삭제

### 인증/사용자
- `POST /api/auth/login` - 로그인
- `POST /api/auth/register` - 회원가입
- `GET /api/users` - 사용자 목록

### 장바구니
- `GET /api/carts` - 장바구니 조회
- `POST /api/carts/items` - 장바구니에 상품 추가

### 모니터링
- `GET /api/health` - 서버 헬스체크
- `GET /api/metrics` - 시스템 메트릭 조회
- `GET /api/dashboard` - 실시간 모니터링 대시보드

## 📈 성능

- **테스트 실행 시간**: 2.1초 (128개 테스트)
- **외부 의존성 없음** (Memory DB 사용)
- **격리된 테스트 환경**
- **실시간 모니터링**: CPU, 메모리, 응답시간 추적

## 📊 모니터링 시스템

### 실시간 메트릭 수집
- **CPU 사용률**: 실시간 CPU 사용률, 코어 수, 모델 정보
- **메모리 사용률**: 시스템 메모리 + 프로세스 메모리 상세 정보
- **애플리케이션 메트릭**: 요청 수, 에러율, 평균 응답시간
- **시스템 정보**: 플랫폼, 아키텍처, 업타임, 로드 평균

### 모니터링 대시보드
- **실시간 업데이트**: 5초마다 자동 새로고침
- **상태 표시**: CPU/메모리 사용률에 따른 색상 변화
- **모바일 반응형**: 모든 디바이스에서 최적화
- **아름다운 UI**: 그라데이션 배경, 카드형 레이아웃

### 사용 방법
```bash
# 서버 실행 후
http://localhost:3000/api/health      # 헬스체크
http://localhost:3000/api/metrics     # JSON 메트릭
http://localhost:3000/api/dashboard   # 실시간 대시보드
```

## 🎯 개발 후기

Express.js + MongoDB로 CRUD 서버를 구축했습니다. 
Spring Boot에 비해 어노테이션 지원이 적지만, 
직관적인 구조로 빠르게 개발할 수 있었습니다.

**특히 모니터링 시스템**을 통해 실시간으로 서버 상태를 
확인할 수 있어 프로덕션 환경에서도 안정적으로 운영 가능합니다.

**다음 목표**: Nest.js로 어노테이션 기반 서버 구축
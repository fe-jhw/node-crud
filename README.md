# 노드 CRUD 서버

상품 관리와 장바구니 기능을 제공하는 RESTful API 서버입니다.

## 주요 기능

- 🛍️ **상품 관리**: 상품 생성, 수정, 조회, 삭제 (CRUD)
- 🛒 **장바구니**: 상품 담기, 수량 변경, 삭제
- 📝 **로깅**: 요청/응답 로그 및 에러 로그
- ⚠️ **에러 처리**: 체계적인 에러 핸들링 및 응답

## 기술 스택

- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Logging**: Winston
- **Validation**: Zod
- **Testing**: Jest
- **API Documentation**: Swagger/OpenAPI

## 후기

express + mongodb로 간단한 crud 서버를 만들어 봤다.
쉽게 만들수는 잇는데 스프링에 비해 확실히 지원해주는게 적다 - 특히 어노테이션..
nest.js 는 어노테이션 지원한다는데 얘로도 한번 만들어보자

## 할일
- 모니터링 설정
- 테스트코드
- postman json 으로 테스트셋 수동용 받기
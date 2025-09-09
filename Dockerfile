# Node.js 18 LTS Alpine 이미지 사용 (경량화)
FROM node:18-alpine

# 작업 디렉토리 설정
WORKDIR /app

# 패키지 매니저 캐시 최적화를 위해 package.json과 package-lock.json 먼저 복사
COPY package*.json ./

# 의존성 설치 (프로덕션 의존성만)
RUN npm ci --only=production && npm cache clean --force

# 소스 코드 복사
COPY . .

# 포트 노출 (기본값 3000)
EXPOSE 3000

# 환경 변수 설정
ENV NODE_ENV=production
ENV PORT=3000

# 헬스체크 추가
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# 비root 사용자로 실행 (보안)
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# 애플리케이션 실행
CMD ["node", "src/app.js"]

const systemMetrics = require('@/shared/monitoring')
const logger = require('@/shared/logger')

/**
 * 메트릭 수집 미들웨어
 * 요청 수, 응답 시간, 에러 수 등을 자동으로 수집합니다.
 */
const metricsMiddleware = (req, res, next) => {
  const startTime = Date.now()
  
  // 요청 카운트 증가
  systemMetrics.incrementRequestCount()
  
  // 응답 완료 시 메트릭 기록
  res.on('finish', () => {
    const responseTime = Date.now() - startTime
    
    // 응답 시간 기록
    systemMetrics.recordResponseTime(responseTime)
    
    // 에러 카운트 증가 (4xx, 5xx 응답)
    if (res.statusCode >= 400) {
      systemMetrics.incrementErrorCount()
    }
    
    // 로그 기록 (선택적)
    if (process.env.NODE_ENV === 'development') {
      logger.info('Request completed', {
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        responseTime: responseTime + 'ms',
        userAgent: req.get('User-Agent')
      })
    }
  })
  
  next()
}

module.exports = metricsMiddleware

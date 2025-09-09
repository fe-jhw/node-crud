const express = require('express')
const systemMetrics = require('@/shared/monitoring')
const { getDB } = require('@/shared/database')
const logger = require('@/shared/logger')

const router = express.Router()

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: 서버 헬스체크
 *     description: 서버의 상태를 확인합니다.
 *     tags: [Monitoring]
 *     responses:
 *       200:
 *         description: 서버가 정상 상태입니다.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: string
 *                   example: 1h 30m 45s
 *                 checks:
 *                   type: object
 *                   properties:
 *                     memory:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           example: ok
 *                         usage:
 *                           type: number
 *                           example: 65
 *                     cpu:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           example: ok
 *                         usage:
 *                           type: number
 *                           example: 25
 *       503:
 *         description: 서버가 비정상 상태입니다.
 */
router.get('/health', async (req, res) => {
  try {
    const healthStatus = systemMetrics.getHealthStatus()
    
    // 데이터베이스 연결 상태 확인
    try {
      const db = getDB()
      await db.command({ ping: 1 })
      healthStatus.checks.database = { status: 'ok' }
    } catch (error) {
      healthStatus.checks.database = { status: 'error', message: error.message }
      healthStatus.status = 'unhealthy'
    }

    const statusCode = healthStatus.status === 'healthy' ? 200 : 503
    res.status(statusCode).json(healthStatus)
  } catch (error) {
    logger.error('헬스체크 실패:', error)
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      message: '헬스체크 실패'
    })
  }
})

/**
 * @swagger
 * /api/metrics:
 *   get:
 *     summary: 시스템 메트릭 조회
 *     description: 서버의 상세한 메트릭 정보를 조회합니다.
 *     tags: [Monitoring]
 *     responses:
 *       200:
 *         description: 메트릭 정보
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 system:
 *                   type: object
 *                   properties:
 *                     cpu:
 *                       type: object
 *                       properties:
 *                         usage:
 *                           type: number
 *                         cores:
 *                           type: number
 *                         model:
 *                           type: string
 *                     memory:
 *                       type: object
 *                       properties:
 *                         system:
 *                           type: object
 *                           properties:
 *                             total:
 *                               type: string
 *                             used:
 *                               type: string
 *                             free:
 *                               type: string
 *                             usage:
 *                               type: number
 *                         process:
 *                           type: object
 *                           properties:
 *                             rss:
 *                               type: string
 *                             heapTotal:
 *                               type: string
 *                             heapUsed:
 *                               type: string
 *                             external:
 *                               type: string
 *                     disk:
 *                       type: object
 *                       properties:
 *                         platform:
 *                           type: string
 *                         arch:
 *                           type: string
 *                         uptime:
 *                           type: number
 *                         loadAverage:
 *                           type: array
 *                           items:
 *                             type: number
 *                 application:
 *                   type: object
 *                   properties:
 *                     uptime:
 *                       type: string
 *                     uptimeMs:
 *                       type: number
 *                     requestCount:
 *                       type: number
 *                     errorCount:
 *                       type: number
 *                     errorRate:
 *                       type: number
 *                     avgResponseTime:
 *                       type: number
 *                     nodeVersion:
 *                       type: string
 *                     pid:
 *                       type: number
 */
router.get('/metrics', (req, res) => {
  try {
    const metrics = systemMetrics.getAllMetrics()
    res.json(metrics)
  } catch (error) {
    logger.error('메트릭 조회 실패:', error)
    res.status(500).json({
      error: '메트릭 조회 실패',
      message: error.message
    })
  }
})

/**
 * @swagger
 * /api/metrics/dashboard:
 *   get:
 *     summary: 모니터링 대시보드
 *     description: 실시간 모니터링 대시보드 페이지를 제공합니다.
 *     tags: [Monitoring]
 *     responses:
 *       200:
 *         description: HTML 대시보드 페이지
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get('/dashboard', (req, res) => {
  const dashboardHTML = `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Node.js CRUD API 모니터링</title>
    <link rel="stylesheet" href="/public/css/dashboard.css">
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 Node.js CRUD API 모니터링</h1>
            <p>실시간 시스템 상태 및 성능 메트릭</p>
        </div>
        
        <div class="metrics-grid" id="metricsGrid">
            <!-- 메트릭 카드들이 여기에 동적으로 추가됩니다 -->
        </div>
        
        <div class="last-updated" id="lastUpdated">
            마지막 업데이트: 로딩 중...
        </div>
    </div>
    
    <button class="refresh-btn" onclick="refreshMetrics()">🔄 새로고침</button>

    <script src="/public/js/dashboard.js"></script>
</body>
</html>`;

  res.send(dashboardHTML);
});

module.exports = router

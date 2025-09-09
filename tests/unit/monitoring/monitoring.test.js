const { TestSetup, generateObjectId } = require('../../helpers/testSetup')
const systemMetrics = require('@/shared/monitoring')

describe('Monitoring System', () => {
  let testSetup

  beforeAll(async () => {
    testSetup = new TestSetup()
    await testSetup.setup()
  })

  afterAll(async () => {
    await testSetup.teardown()
  })

  beforeEach(async () => {
    await testSetup.cleanup()
  })

  describe('SystemMetrics', () => {
    it('should collect CPU usage metrics', () => {
      const cpuMetrics = systemMetrics.getCpuUsage()

      expect(cpuMetrics).toHaveProperty('system')
      expect(cpuMetrics).toHaveProperty('process')
      
      // System CPU
      expect(cpuMetrics.system).toHaveProperty('usage')
      expect(cpuMetrics.system).toHaveProperty('cores')
      expect(cpuMetrics.system).toHaveProperty('model')
      expect(typeof cpuMetrics.system.usage).toBe('number')
      expect(typeof cpuMetrics.system.cores).toBe('number')
      expect(typeof cpuMetrics.system.model).toBe('string')
      expect(cpuMetrics.system.usage).toBeGreaterThanOrEqual(0)
      expect(cpuMetrics.system.usage).toBeLessThanOrEqual(100)
      
      // Process CPU
      expect(cpuMetrics.process).toHaveProperty('usage')
      expect(cpuMetrics.process).toHaveProperty('userTime')
      expect(cpuMetrics.process).toHaveProperty('systemTime')
      expect(typeof cpuMetrics.process.usage).toBe('number')
      expect(typeof cpuMetrics.process.userTime).toBe('number')
      expect(typeof cpuMetrics.process.systemTime).toBe('number')
    })

    it('should collect memory usage metrics', () => {
      const memoryMetrics = systemMetrics.getMemoryUsage()

      expect(memoryMetrics).toHaveProperty('system')
      expect(memoryMetrics).toHaveProperty('process')
      
      // System memory
      expect(memoryMetrics.system).toHaveProperty('total')
      expect(memoryMetrics.system).toHaveProperty('used')
      expect(memoryMetrics.system).toHaveProperty('free')
      expect(memoryMetrics.system).toHaveProperty('usage')
      expect(typeof memoryMetrics.system.usage).toBe('number')
      expect(memoryMetrics.system.usage).toBeGreaterThanOrEqual(0)
      expect(memoryMetrics.system.usage).toBeLessThanOrEqual(100)

      // Process memory
      expect(memoryMetrics.process).toHaveProperty('rss')
      expect(memoryMetrics.process).toHaveProperty('heapTotal')
      expect(memoryMetrics.process).toHaveProperty('heapUsed')
      expect(memoryMetrics.process).toHaveProperty('external')
      expect(memoryMetrics.process).toHaveProperty('systemPercent')
      expect(typeof memoryMetrics.process.systemPercent).toBe('number')
    })

    it('should collect disk and system info', () => {
      const diskMetrics = systemMetrics.getDiskUsage()

      expect(diskMetrics).toHaveProperty('platform')
      expect(diskMetrics).toHaveProperty('arch')
      expect(diskMetrics).toHaveProperty('uptime')
      expect(diskMetrics).toHaveProperty('loadAverage')
      expect(typeof diskMetrics.uptime).toBe('number')
      expect(Array.isArray(diskMetrics.loadAverage)).toBe(true)
      expect(diskMetrics.loadAverage).toHaveLength(3)
    })

    it('should track application metrics', () => {
      const appMetrics = systemMetrics.getApplicationMetrics()

      expect(appMetrics).toHaveProperty('uptime')
      expect(appMetrics).toHaveProperty('uptimeMs')
      expect(appMetrics).toHaveProperty('requestCount')
      expect(appMetrics).toHaveProperty('errorCount')
      expect(appMetrics).toHaveProperty('errorRate')
      expect(appMetrics).toHaveProperty('avgResponseTime')
      expect(appMetrics).toHaveProperty('nodeVersion')
      expect(appMetrics).toHaveProperty('pid')
      expect(typeof appMetrics.requestCount).toBe('number')
      expect(typeof appMetrics.errorCount).toBe('number')
      expect(typeof appMetrics.errorRate).toBe('number')
    })

    it('should increment request count', () => {
      const initialCount = systemMetrics.getApplicationMetrics().requestCount
      
      systemMetrics.incrementRequestCount()
      systemMetrics.incrementRequestCount()
      
      const newCount = systemMetrics.getApplicationMetrics().requestCount
      expect(newCount).toBe(initialCount + 2)
    })

    it('should increment error count', () => {
      const initialCount = systemMetrics.getApplicationMetrics().errorCount
      
      systemMetrics.incrementErrorCount()
      
      const newCount = systemMetrics.getApplicationMetrics().errorCount
      expect(newCount).toBe(initialCount + 1)
    })

    it('should record response times', () => {
      systemMetrics.recordResponseTime(100)
      systemMetrics.recordResponseTime(200)
      systemMetrics.recordResponseTime(300)
      
      const metrics = systemMetrics.getApplicationMetrics()
      expect(metrics.avgResponseTime).toBe(200)
    })

    it('should provide health status', () => {
      const healthStatus = systemMetrics.getHealthStatus()

      expect(healthStatus).toHaveProperty('status')
      expect(healthStatus).toHaveProperty('timestamp')
      expect(healthStatus).toHaveProperty('uptime')
      expect(healthStatus).toHaveProperty('checks')
      expect(['healthy', 'unhealthy']).toContain(healthStatus.status)
      expect(healthStatus.checks).toHaveProperty('systemMemory')
      expect(healthStatus.checks).toHaveProperty('processMemory')
      expect(healthStatus.checks).toHaveProperty('processCpu')
      expect(healthStatus.checks).toHaveProperty('systemCpu')
    })

    it('should collect all metrics', () => {
      const allMetrics = systemMetrics.getAllMetrics()

      expect(allMetrics).toHaveProperty('timestamp')
      expect(allMetrics).toHaveProperty('system')
      expect(allMetrics).toHaveProperty('application')
      expect(allMetrics.system).toHaveProperty('cpu')
      expect(allMetrics.system).toHaveProperty('memory')
      expect(allMetrics.system).toHaveProperty('disk')
    })
  })

  describe('Health Endpoint', () => {
    it('should return health status', async () => {
      const { req, res } = testSetup.getMocks()

      // Mock Express app for health endpoint
      const express = require('express')
      const app = express()
      const monitoringRoutes = require('@/routes/monitoringRoutes')
      app.use('/api', monitoringRoutes)

      const response = await new Promise((resolve) => {
        res.json = (data) => resolve(data)
        res.status = (code) => ({ json: res.json })
        
        // Simulate health endpoint call
        monitoringRoutes.stack[0].route.stack[0].handle(req, res)
      })

      expect(response).toHaveProperty('status')
      expect(response).toHaveProperty('timestamp')
      expect(response).toHaveProperty('uptime')
      expect(response).toHaveProperty('checks')
    })
  })

  describe('Metrics Endpoint', () => {
    it('should return system metrics', async () => {
      const { req, res } = testSetup.getMocks()

      const monitoringRoutes = require('@/routes/monitoringRoutes')
      
      const response = await new Promise((resolve) => {
        res.json = (data) => resolve(data)
        res.status = (code) => ({ json: res.json })
        
        // Simulate metrics endpoint call
        monitoringRoutes.stack[1].route.stack[0].handle(req, res)
      })

      expect(response).toHaveProperty('timestamp')
      expect(response).toHaveProperty('system')
      expect(response).toHaveProperty('application')
      expect(response.system).toHaveProperty('cpu')
      expect(response.system).toHaveProperty('memory')
      expect(response.system).toHaveProperty('disk')
    })
  })

  describe('Utility Functions', () => {
    it('should format bytes correctly', () => {
      // formatBytes는 private method이므로 getAllMetrics를 통해 간접 테스트
      const metrics = systemMetrics.getAllMetrics()
      const memory = metrics.system.memory

      expect(typeof memory.system.total).toBe('string')
      expect(typeof memory.system.used).toBe('string')
      expect(typeof memory.system.free).toBe('string')
      expect(memory.system.total).toMatch(/^\d+(\.\d+)?\s(B|KB|MB|GB|TB)$/)
    })

    it('should format uptime correctly', () => {
      const metrics = systemMetrics.getAllMetrics()
      const uptime = metrics.application.uptime

      expect(typeof uptime).toBe('string')
      expect(uptime).toMatch(/^\d+[dhms]\s?\d*[dhms]?\s?\d*[dhms]?$/)
    })
  })
})

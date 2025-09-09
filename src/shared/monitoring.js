const os = require('os')
const process = require('process')

/**
 * 시스템 메트릭 수집 클래스
 */
class SystemMetrics {
  constructor () {
    this.startTime = Date.now()
    this.requestCount = 0
    this.errorCount = 0
    this.responseTimes = []

    // CPU 사용률 측정을 위한 변수들
    this.lastCpuUsage = process.cpuUsage()
    this.lastCpuTime = Date.now()
    this.processCpuPercent = 0
  }

  /**
   * CPU 사용률 계산
   */
  getCpuUsage () {
    const cpus = os.cpus()
    let totalIdle = 0
    let totalTick = 0

    cpus.forEach(cpu => {
      for (const type in cpu.times) {
        totalTick += cpu.times[type]
      }
      totalIdle += cpu.times.idle
    })

    // 시스템 전체 CPU 사용률
    const systemCpuUsage = 100 - Math.round(100 * totalIdle / totalTick)

    // 프로세스 CPU 사용률 계산
    const currentCpuUsage = process.cpuUsage(this.lastCpuUsage)
    const currentTime = Date.now()
    const timeDiff = currentTime - this.lastCpuTime

    // CPU 사용 시간 (마이크로초)
    const cpuTimeDiff = currentCpuUsage.user + currentCpuUsage.system
    // CPU 사용률 계산 (전체 코어 대비)
    const processCpuUsage = Math.round((cpuTimeDiff / 1000) / (timeDiff * cpus.length) * 100)

    // 다음 측정을 위해 현재 값 저장
    this.lastCpuUsage = process.cpuUsage()
    this.lastCpuTime = currentTime
    this.processCpuPercent = Math.min(processCpuUsage, 100) // 100% 초과 방지

    return {
      system: {
        usage: systemCpuUsage,
        cores: cpus.length,
        model: cpus[0].model
      },
      process: {
        usage: this.processCpuPercent,
        userTime: Math.round(currentCpuUsage.user / 1000), // 밀리초로 변환
        systemTime: Math.round(currentCpuUsage.system / 1000) // 밀리초로 변환
      }
    }
  }

  /**
   * 메모리 사용률 계산
   */
  getMemoryUsage () {
    const total = os.totalmem()
    const free = os.freemem()
    const used = total - free
    const processMemory = process.memoryUsage()

    // 프로세스가 전체 시스템 메모리에서 차지하는 비율
    const processMemoryPercent = Math.round((processMemory.rss / total) * 100)

    return {
      system: {
        total: this.formatBytes(total),
        used: this.formatBytes(used),
        free: this.formatBytes(free),
        usage: Math.round((used / total) * 100)
      },
      process: {
        rss: this.formatBytes(processMemory.rss),
        heapTotal: this.formatBytes(processMemory.heapTotal),
        heapUsed: this.formatBytes(processMemory.heapUsed),
        external: this.formatBytes(processMemory.external),
        // 프로세스가 전체 시스템에서 차지하는 메모리 비율
        systemPercent: processMemoryPercent
      }
    }
  }

  /**
   * 디스크 사용률 (Node.js 내장으로는 제한적)
   */
  getDiskUsage () {
    // Node.js 내장 모듈로는 정확한 디스크 사용률을 얻기 어려움
    // 기본적인 정보만 제공
    return {
      platform: os.platform(),
      arch: os.arch(),
      uptime: Math.round(os.uptime()),
      loadAverage: os.loadavg()
    }
  }

  /**
   * 애플리케이션 메트릭
   */
  getApplicationMetrics () {
    const uptime = Date.now() - this.startTime
    const avgResponseTime = this.responseTimes.length > 0
      ? Math.round(this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length)
      : 0

    return {
      uptime: this.formatUptime(uptime),
      uptimeMs: uptime,
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      errorRate: this.requestCount > 0 ? Math.round((this.errorCount / this.requestCount) * 100) : 0,
      avgResponseTime,
      nodeVersion: process.version,
      pid: process.pid
    }
  }

  /**
   * 요청 카운트 증가
   */
  incrementRequestCount () {
    this.requestCount++
  }

  /**
   * 에러 카운트 증가
   */
  incrementErrorCount () {
    this.errorCount++
  }

  /**
   * 응답 시간 기록
   */
  recordResponseTime (time) {
    this.responseTimes.push(time)
    // 최근 100개만 유지
    if (this.responseTimes.length > 100) {
      this.responseTimes.shift()
    }
  }

  /**
   * 전체 메트릭 수집
   */
  getAllMetrics () {
    return {
      timestamp: new Date().toISOString(),
      system: {
        cpu: this.getCpuUsage(),
        memory: this.getMemoryUsage(),
        disk: this.getDiskUsage()
      },
      application: this.getApplicationMetrics()
    }
  }

  /**
   * 헬스체크 정보
   */
  getHealthStatus () {
    const memory = this.getMemoryUsage()
    const cpu = this.getCpuUsage()

    // 시스템 메모리 사용률이 90% 이상이거나
    // 프로세스 CPU 사용률이 80% 이상이면 unhealthy
    const isHealthy = memory.system.usage < 90 && cpu.process.usage < 80

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: this.formatUptime(Date.now() - this.startTime),
      checks: {
        systemMemory: {
          status: memory.system.usage < 90 ? 'ok' : 'critical',
          usage: memory.system.usage,
          description: '전체 시스템 메모리 사용률'
        },
        processMemory: {
          status: memory.process.systemPercent < 10 ? 'ok' : 'warning',
          usage: memory.process.systemPercent,
          description: '이 프로세스의 시스템 메모리 점유율'
        },
        processCpu: {
          status: cpu.process.usage < 80 ? 'ok' : 'critical',
          usage: cpu.process.usage,
          description: '이 프로세스의 CPU 사용률'
        },
        systemCpu: {
          status: cpu.system.usage < 95 ? 'ok' : 'warning',
          usage: cpu.system.usage,
          description: '전체 시스템 CPU 사용률'
        }
      }
    }
  }

  /**
   * 바이트를 읽기 쉬운 형태로 변환
   */
  formatBytes (bytes) {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  /**
   * 업타임을 읽기 쉬운 형태로 변환
   */
  formatUptime (ms) {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`
    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
  }
}

// 싱글톤 인스턴스
const systemMetrics = new SystemMetrics()

module.exports = systemMetrics

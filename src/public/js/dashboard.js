/**
 * 모니터링 대시보드 JavaScript
 */

async function fetchMetrics() {
  try {
    const response = await fetch('/api/metrics');
    const metrics = await response.json();
    updateDashboard(metrics);
  } catch (error) {
    console.error('메트릭 조회 실패:', error);
    document.getElementById('metricsGrid').innerHTML = 
      '<div class="metric-card"><div class="metric-title">❌ 오류</div><div class="metric-detail">메트릭을 불러올 수 없습니다.</div></div>';
  }
}

function updateDashboard(metrics) {
  const grid = document.getElementById('metricsGrid');
  const { system, application } = metrics;
  
  grid.innerHTML = `
    <div class="metric-card">
      <div class="metric-title">💻 Node.js 프로세스 CPU</div>
      <div class="metric-value status-${system.cpu.process.usage > 80 ? 'critical' : system.cpu.process.usage > 60 ? 'warning' : 'healthy'}">${system.cpu.process.usage}%</div>
      <div class="metric-detail">
        사용자 시간: ${system.cpu.process.userTime}ms<br>
        시스템 시간: ${system.cpu.process.systemTime}ms<br>
        <small>이 프로세스가 전체 CPU에서 차지하는 비율</small>
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">🖥️ 전체 시스템 CPU</div>
      <div class="metric-value status-${system.cpu.system.usage > 80 ? 'critical' : system.cpu.system.usage > 60 ? 'warning' : 'healthy'}">${system.cpu.system.usage}%</div>
      <div class="metric-detail">
        CPU 코어: ${system.cpu.system.cores}개<br>
        CPU 모델: ${system.cpu.system.model}<br>
        <small>전체 시스템의 CPU 사용률</small>
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">🧠 Node.js 프로세스 메모리</div>
      <div class="metric-value status-${system.memory.process.systemPercent > 10 ? 'critical' : system.memory.process.systemPercent > 5 ? 'warning' : 'healthy'}">${system.memory.process.systemPercent}%</div>
      <div class="metric-detail">
        RSS: ${system.memory.process.rss}<br>
        힙 사용: ${system.memory.process.heapUsed}<br>
        <small>이 프로세스가 전체 메모리에서 차지하는 비율</small>
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">💾 전체 시스템 메모리</div>
      <div class="metric-value status-${system.memory.system.usage > 80 ? 'critical' : system.memory.system.usage > 60 ? 'warning' : 'healthy'}">${system.memory.system.usage}%</div>
      <div class="metric-detail">
        전체: ${system.memory.system.total}<br>
        사용: ${system.memory.system.used}<br>
        여유: ${system.memory.system.free}
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">📊 API 서버 성능</div>
      <div class="metric-value status-healthy">${application.uptime}</div>
      <div class="metric-detail">
        총 요청 수: ${application.requestCount.toLocaleString()}<br>
        에러율: ${application.errorRate}%<br>
        평균 응답시간: ${application.avgResponseTime}ms
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">🔧 Node.js 프로세스 상세</div>
      <div class="metric-value status-healthy">${system.memory.process.heapUsed}</div>
      <div class="metric-detail">
        힙 전체: ${system.memory.process.heapTotal}<br>
        외부 메모리: ${system.memory.process.external}<br>
        프로세스 ID: ${application.pid}
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">🖥️ 서버 환경 정보</div>
      <div class="metric-value status-healthy">${system.disk.platform}</div>
      <div class="metric-detail">
        아키텍처: ${system.disk.arch}<br>
        Node.js 버전: ${application.nodeVersion}<br>
        시스템 업타임: ${Math.floor(system.disk.uptime / 3600)}시간
      </div>
    </div>
    
    <div class="metric-card">
      <div class="metric-title">📈 시스템 부하 상태</div>
      <div class="metric-value status-${system.disk.loadAverage[0] > 2 ? 'critical' : system.disk.loadAverage[0] > 1 ? 'warning' : 'healthy'}">${system.disk.loadAverage[0].toFixed(2)}</div>
      <div class="metric-detail">
        1분 평균: ${system.disk.loadAverage[0].toFixed(2)}<br>
        5분 평균: ${system.disk.loadAverage[1].toFixed(2)}<br>
        15분 평균: ${system.disk.loadAverage[2].toFixed(2)}
      </div>
    </div>
  `;
  
  document.getElementById('lastUpdated').textContent = 
    `마지막 업데이트: ${new Date().toLocaleString('ko-KR')}`;
}

function refreshMetrics() {
  fetchMetrics();
}

// 페이지 로드 시 메트릭 조회
document.addEventListener('DOMContentLoaded', function() {
  fetchMetrics();
  
  // 5초마다 자동 새로고침
  setInterval(fetchMetrics, 5000);
});

"use strict";
/**
 * 性能指标收集器
 *
 * 职责：
 * - 收集 API 响应时间
 * - 收集数据库查询时间
 * - 收集缓存命中率
 * - 收集系统资源指标
 * - 提供 /metrics 端点 (Prometheus 格式)
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsCollector = exports.MetricType = void 0;
exports.getMetricsCollector = getMetricsCollector;
exports.initializeMetrics = initializeMetrics;
const http = __importStar(require("http"));
const events_1 = require("events");
/**
 * 指标类型
 */
var MetricType;
(function (MetricType) {
    MetricType["COUNTER"] = "counter";
    MetricType["GAUGE"] = "gauge";
    MetricType["HISTOGRAM"] = "histogram";
})(MetricType || (exports.MetricType = MetricType = {}));
/**
 * 性能指标收集器
 */
class MetricsCollector extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.metrics = new Map();
        this.server = null;
        this.updateInterval = null;
        this.config = {
            enabled: config?.enabled ?? true,
            port: config?.port ?? 9090,
            updateInterval: config?.updateInterval ?? 10000,
            retentionHours: config?.retentionHours ?? 24,
            thresholds: config?.thresholds ?? {
                apiResponseTimeP95: 500,
                dbQueryTimeP95: 100,
                cacheHitRate: 80,
                memoryUsageMB: 2048,
                cpuUsagePercent: 50
            }
        };
        this.startTime = Date.now();
        // 初始化默认指标
        this.initializeDefaultMetrics();
    }
    /**
     * 初始化默认指标
     */
    initializeDefaultMetrics() {
        for (const metric of MetricsCollector.DEFAULT_METRICS) {
            this.metrics.set(metric.name, []);
        }
    }
    /**
     * 启动指标收集器
     */
    async start() {
        if (!this.config.enabled) {
            console.log('[MetricsCollector] Metrics collection is disabled');
            return;
        }
        console.log('[MetricsCollector] Starting metrics collector...');
        // 启动更新定时器
        this.updateInterval = setInterval(() => {
            this.collectSystemMetrics();
        }, this.config.updateInterval);
        // 启动 HTTP 服务器
        await this.startHttpServer();
        console.log(`[MetricsCollector] Metrics collector started on port ${this.config.port}`);
        this.emit('started');
    }
    /**
     * 停止指标收集器
     */
    async stop() {
        console.log('[MetricsCollector] Stopping metrics collector...');
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
        if (this.server) {
            await new Promise((resolve) => {
                this.server.close(() => resolve());
            });
            this.server = null;
        }
        console.log('[MetricsCollector] Metrics collector stopped');
        this.emit('stopped');
    }
    /**
     * 启动 HTTP 服务器
     */
    async startHttpServer() {
        return new Promise((resolve, reject) => {
            this.server = http.createServer((req, res) => {
                if (req.url === '/metrics' && req.method === 'GET') {
                    this.handleMetricsRequest(req, res);
                }
                else if (req.url === '/health' && req.method === 'GET') {
                    this.handleHealthCheck(req, res);
                }
                else {
                    res.writeHead(404, { 'Content-Type': 'text/plain' });
                    res.end('Not Found');
                }
            });
            this.server.on('error', (error) => {
                console.error('[MetricsCollector] HTTP server error:', error);
                reject(error);
            });
            this.server.listen(this.config.port, '0.0.0.0', () => {
                resolve();
            });
        });
    }
    /**
     * 处理 /metrics 请求
     */
    handleMetricsRequest(_req, res) {
        try {
            const metrics = this.getPrometheusMetrics();
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(metrics);
        }
        catch (error) {
            console.error('[MetricsCollector] Error generating metrics:', error);
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Error generating metrics');
        }
    }
    /**
     * 处理 /health 请求
     */
    handleHealthCheck(_req, res) {
        const health = this.getHealthStatus();
        const statusCode = health.healthy ? 200 : 503;
        res.writeHead(statusCode, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(health, null, 2));
    }
    /**
     * 获取 Prometheus 格式的指标
     */
    getPrometheusMetrics() {
        const lines = [];
        // 添加帮助和类型信息
        for (const metric of MetricsCollector.DEFAULT_METRICS) {
            lines.push(`# HELP ${metric.name} ${metric.description}`);
            lines.push(`# TYPE ${metric.name} ${metric.type}`);
        }
        // 添加 OpenClaw 信息指标
        lines.push(`# HELP openclaw_info OpenClaw version info`);
        lines.push(`# TYPE openclaw_info gauge`);
        lines.push(`openclaw_info{version="2026.3.11"} 1`);
        // 添加运行时间
        const uptime = Date.now() - this.startTime;
        lines.push(`# HELP process_uptime_seconds Process uptime in seconds`);
        lines.push(`# TYPE process_uptime_seconds gauge`);
        lines.push(`process_uptime_seconds ${uptime / 1000}`);
        // 添加所有指标数据
        for (const [name, dataPoints] of this.metrics) {
            for (const dp of dataPoints) {
                const labels = this.formatLabels(dp.labels);
                lines.push(`${name}${labels} ${dp.value}`);
            }
        }
        return lines.join('\n') + '\n';
    }
    /**
     * 格式化标签
     */
    formatLabels(labels) {
        if (!labels || Object.keys(labels).length === 0) {
            return '';
        }
        const labelStr = Object.entries(labels)
            .map(([k, v]) => `${k}="${v}"`)
            .join(',');
        return `{${labelStr}}`;
    }
    /**
     * 收集系统指标
     */
    collectSystemMetrics() {
        // 收集内存使用情况
        const memUsage = process.memoryUsage();
        this.recordGauge('memory_usage_bytes', memUsage.heapUsed, { type: 'heap' });
        this.recordGauge('memory_usage_bytes', memUsage.heapTotal, { type: 'heap_total' });
        this.recordGauge('memory_usage_bytes', memUsage.rss, { type: 'rss' });
        this.recordGauge('memory_usage_bytes', memUsage.external, { type: 'external' });
        // 收集 CPU 使用情况 (估算)
        const cpuUsage = process.cpuUsage();
        this.recordGauge('cpu_usage_percent', cpuUsage.user / 1000000); // 转换为百分比
        // 清理过期数据
        this.cleanupOldData();
    }
    /**
     * 记录计数器指标
     */
    incrementCounter(name, value = 1, labels) {
        const dataPoints = this.metrics.get(name);
        if (!dataPoints) {
            console.warn(`[MetricsCollector] Unknown metric: ${name}`);
            return;
        }
        dataPoints.push({
            value: value,
            timestamp: Date.now(),
            labels
        });
    }
    /**
     * 记录仪表盘指标
     */
    recordGauge(name, value, labels) {
        const dataPoints = this.metrics.get(name);
        if (!dataPoints) {
            console.warn(`[MetricsCollector] Unknown metric: ${name}`);
            return;
        }
        // 替换最后一个数据点（仪表盘指标只保留最新值）
        if (dataPoints.length > 0) {
            dataPoints.pop();
        }
        dataPoints.push({
            value,
            timestamp: Date.now(),
            labels
        });
    }
    /**
     * 记录直方图指标
     */
    recordHistogram(name, value, labels) {
        const dataPoints = this.metrics.get(name);
        if (!dataPoints) {
            console.warn(`[MetricsCollector] Unknown metric: ${name}`);
            return;
        }
        dataPoints.push({
            value,
            timestamp: Date.now(),
            labels
        });
    }
    /**
     * 记录 API 请求
     */
    recordApiRequest(method, status, durationMs) {
        this.incrementCounter('api_requests_total', 1, { method, status: status.toString() });
        this.recordHistogram('api_request_duration_ms', durationMs, { method, status: status.toString() });
    }
    /**
     * 记录数据库查询
     */
    recordDbQuery(operation, table, durationMs) {
        this.incrementCounter('db_queries_total', 1, { operation, table });
        this.recordHistogram('db_query_duration_ms', durationMs, { operation, table });
    }
    /**
     * 记录缓存操作
     */
    recordCacheOperation(operation, hit) {
        const result = hit ? 'hit' : 'miss';
        this.incrementCounter('cache_operations_total', 1, { operation, result });
    }
    /**
     * 更新缓存命中率
     */
    updateCacheHitRate(hitRate) {
        this.recordGauge('cache_hit_rate', hitRate);
    }
    /**
     * 更新活动连接数
     */
    updateActiveConnections(count) {
        this.recordGauge('active_connections', count);
    }
    /**
     * 清理过期数据
     */
    cleanupOldData() {
        const cutoff = Date.now() - (this.config.retentionHours * 60 * 60 * 1000);
        for (const [name, dataPoints] of this.metrics) {
            const validPoints = dataPoints.filter(dp => dp.timestamp > cutoff);
            this.metrics.set(name, validPoints);
        }
    }
    /**
     * 获取健康状态
     */
    getHealthStatus() {
        const metrics = {};
        let healthy = true;
        // 检查各项指标
        const cacheHitRate = this.getLatestValue('cache_hit_rate');
        if (cacheHitRate !== undefined && this.config.thresholds) {
            metrics.cacheHitRate = cacheHitRate;
            if (cacheHitRate < this.config.thresholds.cacheHitRate) {
                healthy = false;
            }
        }
        // 检查内存使用
        const memoryUsage = this.getLatestValue('memory_usage_bytes', { type: 'rss' });
        if (memoryUsage !== undefined && this.config.thresholds) {
            const memoryMB = memoryUsage / (1024 * 1024);
            metrics.memoryUsageMB = memoryMB;
            if (memoryMB > this.config.thresholds.memoryUsageMB) {
                healthy = false;
            }
        }
        // 检查 CPU 使用
        const cpuUsage = this.getLatestValue('cpu_usage_percent');
        if (cpuUsage !== undefined && this.config.thresholds) {
            metrics.cpuUsagePercent = cpuUsage;
            if (cpuUsage > this.config.thresholds.cpuUsagePercent) {
                healthy = false;
            }
        }
        return { healthy, metrics };
    }
    /**
     * 获取最新指标值
     */
    getLatestValue(name, labels) {
        const dataPoints = this.metrics.get(name);
        if (!dataPoints || dataPoints.length === 0) {
            return undefined;
        }
        // 过滤匹配的标签
        const filtered = labels
            ? dataPoints.filter(dp => {
                if (!dp.labels)
                    return false;
                return Object.entries(labels).every(([k, v]) => dp.labels[k] === v);
            })
            : dataPoints;
        if (filtered.length === 0) {
            return undefined;
        }
        // 返回最新的值
        return filtered[filtered.length - 1].value;
    }
    /**
     * 获取所有指标数据（用于内部使用）
     */
    getAllMetrics() {
        return new Map(this.metrics);
    }
    /**
     * 获取配置
     */
    getConfig() {
        return { ...this.config };
    }
}
exports.MetricsCollector = MetricsCollector;
// 预定义指标
MetricsCollector.DEFAULT_METRICS = [
    { name: 'api_requests_total', type: MetricType.COUNTER, description: 'Total API requests', labels: ['method', 'status'] },
    { name: 'api_request_duration_ms', type: MetricType.HISTOGRAM, description: 'API request duration in milliseconds', labels: ['method', 'status'] },
    { name: 'db_queries_total', type: MetricType.COUNTER, description: 'Total database queries', labels: ['operation', 'table'] },
    { name: 'db_query_duration_ms', type: MetricType.HISTOGRAM, description: 'Database query duration in milliseconds', labels: ['operation', 'table'] },
    { name: 'cache_operations_total', type: MetricType.COUNTER, description: 'Total cache operations', labels: ['operation', 'result'] },
    { name: 'cache_hit_rate', type: MetricType.GAUGE, description: 'Cache hit rate (percentage)' },
    { name: 'active_connections', type: MetricType.GAUGE, description: 'Number of active connections' },
    { name: 'memory_usage_bytes', type: MetricType.GAUGE, description: 'Memory usage in bytes', labels: ['type'] },
    { name: 'cpu_usage_percent', type: MetricType.GAUGE, description: 'CPU usage percentage' },
    { name: 'openclaw_info', type: MetricType.GAUGE, description: 'OpenClaw version info', labels: ['version'] }
];
// 导出单例
let metricsCollector = null;
function getMetricsCollector() {
    if (!metricsCollector) {
        metricsCollector = new MetricsCollector();
    }
    return metricsCollector;
}
function initializeMetrics(config) {
    metricsCollector = new MetricsCollector(config);
    return metricsCollector;
}
//# sourceMappingURL=MetricsCollector.js.map
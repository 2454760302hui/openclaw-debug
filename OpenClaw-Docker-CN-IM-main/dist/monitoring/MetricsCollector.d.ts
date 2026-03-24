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
import { EventEmitter } from 'events';
/**
 * 指标类型
 */
export declare enum MetricType {
    COUNTER = "counter",
    GAUGE = "gauge",
    HISTOGRAM = "histogram"
}
/**
 * 指标数据点
 */
export interface DataPoint {
    value: number;
    timestamp: number;
    labels?: Record<string, string>;
}
/**
 * 指标定义
 */
export interface MetricDefinition {
    name: string;
    type: MetricType;
    description: string;
    labels?: string[];
}
/**
 * 性能配置
 */
export interface MetricsConfig {
    enabled: boolean;
    port: number;
    updateInterval: number;
    retentionHours: number;
    thresholds?: {
        apiResponseTimeP95: number;
        dbQueryTimeP95: number;
        cacheHitRate: number;
        memoryUsageMB: number;
        cpuUsagePercent: number;
    };
}
/**
 * 性能指标收集器
 */
export declare class MetricsCollector extends EventEmitter {
    private config;
    private metrics;
    private server;
    private updateInterval;
    private startTime;
    private static readonly DEFAULT_METRICS;
    constructor(config?: Partial<MetricsConfig>);
    /**
     * 初始化默认指标
     */
    private initializeDefaultMetrics;
    /**
     * 启动指标收集器
     */
    start(): Promise<void>;
    /**
     * 停止指标收集器
     */
    stop(): Promise<void>;
    /**
     * 启动 HTTP 服务器
     */
    private startHttpServer;
    /**
     * 处理 /metrics 请求
     */
    private handleMetricsRequest;
    /**
     * 处理 /health 请求
     */
    private handleHealthCheck;
    /**
     * 获取 Prometheus 格式的指标
     */
    getPrometheusMetrics(): string;
    /**
     * 格式化标签
     */
    private formatLabels;
    /**
     * 收集系统指标
     */
    private collectSystemMetrics;
    /**
     * 记录计数器指标
     */
    incrementCounter(name: string, value?: number, labels?: Record<string, string>): void;
    /**
     * 记录仪表盘指标
     */
    recordGauge(name: string, value: number, labels?: Record<string, string>): void;
    /**
     * 记录直方图指标
     */
    recordHistogram(name: string, value: number, labels?: Record<string, string>): void;
    /**
     * 记录 API 请求
     */
    recordApiRequest(method: string, status: number, durationMs: number): void;
    /**
     * 记录数据库查询
     */
    recordDbQuery(operation: string, table: string, durationMs: number): void;
    /**
     * 记录缓存操作
     */
    recordCacheOperation(operation: string, hit: boolean): void;
    /**
     * 更新缓存命中率
     */
    updateCacheHitRate(hitRate: number): void;
    /**
     * 更新活动连接数
     */
    updateActiveConnections(count: number): void;
    /**
     * 清理过期数据
     */
    private cleanupOldData;
    /**
     * 获取健康状态
     */
    getHealthStatus(): {
        healthy: boolean;
        metrics: Record<string, any>;
    };
    /**
     * 获取最新指标值
     */
    private getLatestValue;
    /**
     * 获取所有指标数据（用于内部使用）
     */
    getAllMetrics(): Map<string, DataPoint[]>;
    /**
     * 获取配置
     */
    getConfig(): MetricsConfig;
}
export declare function getMetricsCollector(): MetricsCollector;
export declare function initializeMetrics(config?: Partial<MetricsConfig>): MetricsCollector;
//# sourceMappingURL=MetricsCollector.d.ts.map
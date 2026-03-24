/**
 * OpenClaw Admin Web Server
 *
 * 轻量级 Web 管理界面
 * 端口: 3000
 */
import { EventEmitter } from 'events';
import { ConfigManager } from '../config/ConfigManager';
import { MetricsCollector } from '../monitoring/MetricsCollector';
import { PermissionManager } from '../permissions/PermissionManager';
import { DevicePairingService } from '../device-pairing/DevicePairingService';
import { DatabaseManager } from '../database/DatabaseManager';
import { CacheManager } from '../cache/CacheManager';
import { TokenProxyServer } from '../proxy/TokenProxyServer';
import { WebSocketServer } from '../websocket/WebSocketServer';
/**
 * Web 管理配置
 */
export interface AdminWebConfig {
    port: number;
    host: string;
    authEnabled: boolean;
    defaultUsername: string;
    defaultPassword: string;
    sessionTimeout: number;
}
/**
 * Web 管理服务器
 */
export declare class AdminWebServer extends EventEmitter {
    private config;
    private server;
    private sessions;
    private users;
    private configManager;
    private metricsCollector;
    private performanceAlerts;
    private permissionManager;
    private devicePairingService;
    private cacheManager;
    private tokenProxyServer;
    private wsServer;
    private db;
    private publicPath;
    private loginAttempts;
    private readonly MAX_LOGIN_ATTEMPTS;
    private readonly LOGIN_WINDOW_MS;
    constructor(configManager: ConfigManager, metricsCollector: MetricsCollector, config?: Partial<AdminWebConfig>);
    /**
     * 初始化默认用户
     */
    private initializeUsers;
    /**
     * 使用 PBKDF2 安全密码哈希
     */
    private hashPassword;
    /**
     * 验证密码
     */
    private verifyPassword;
    /**
     * 清理敏感信息（用于日志记录）
     */
    private sanitizeForLog;
    /**
     * 启动服务器
     */
    start(): Promise<void>;
    /**
     * 停止服务器
     */
    stop(): Promise<void>;
    /**
     * 清理过期会话
     */
    private cleanupSessions;
    /**
     * 处理请求
     */
    private handleRequest;
    /**
     * 服务静态文件
     */
    private serveStaticFile;
    /**
     * 服务登录页面
     */
    private serveLoginPage;
    /**
     * 服务管理页面
     */
    private serveAdminPage;
    /**
     * 服务其他页面
     */
    private servePage;
    /**
     * 处理 API 请求
     */
    private handleApiRequest;
    /**
     * 处理 API 请求
     */
    private processApiRequest;
    /**
     * 获取配置 (API)
     */
    private getSystemConfig;
    /**
     * 更新配置
     */
    private updateConfig;
    /**
     * 获取状态
     */
    private getStatus;
    /**
     * 获取指标
     */
    private getMetrics;
    /**
     * 获取告警
     */
    private getAlerts;
    /**
     * 处理设备配对请求
     */
    private handleDevices;
    /**
     * 处理权限请求
     */
    private handlePermissions;
    /**
     * 获取当前用户
     */
    private getCurrentUser;
    /**
     * 修改密码
     */
    private changePassword;
    /**
     * 初始化服务引用
     */
    initializeServices(permissionManager: PermissionManager, devicePairingService: DevicePairingService, cacheManager: CacheManager, tokenProxyServer: TokenProxyServer, wsServer: WebSocketServer, db: DatabaseManager): void;
    /**
     * 获取配置
     */
    getConfig(): AdminWebConfig;
}
export declare function getAdminWebServer(): AdminWebServer;
export declare function initializeAdminWebServer(configManager: ConfigManager, metricsCollector: MetricsCollector, config?: Partial<AdminWebConfig>): AdminWebServer;
//# sourceMappingURL=AdminWebServer.d.ts.map
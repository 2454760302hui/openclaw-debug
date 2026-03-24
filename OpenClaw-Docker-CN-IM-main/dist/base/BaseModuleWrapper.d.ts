/**
 * 基础模块包装器
 *
 * 职责：
 * - 提供统一的生命周期管理
 * - 统一的错误处理
 * - 统一的日志记录
 * - 模板方法模式
 */
import { EventEmitter } from 'events';
import { OpenClawError } from '../errors/OpenClawError';
/**
 * 模块状态
 */
export declare enum ModuleState {
    UNINITIALIZED = "UNINITIALIZED",
    INITIALIZING = "INITIALIZING",
    INITIALIZED = "INITIALIZED",
    RUNNING = "RUNNING",
    SHUTTING_DOWN = "SHUTTING_DOWN",
    SHUTDOWN = "SHUTDOWN",
    ERROR = "ERROR"
}
/**
 * 模块配置基类
 */
export interface ModuleConfig {
    enabled?: boolean;
    name?: string;
}
/**
 * 模块状态信息
 */
export interface ModuleStatus {
    name: string;
    state: ModuleState;
    initialized: boolean;
    running: boolean;
    uptime?: number;
    lastError?: OpenClawError;
    lastErrorTime?: Date;
}
/**
 * 基础模块包装器
 */
export declare abstract class BaseModuleWrapper<T extends ModuleConfig = ModuleConfig> extends EventEmitter {
    protected config: T;
    protected state: ModuleState;
    protected lastError?: OpenClawError;
    protected lastErrorTime?: Date;
    protected initializeTime?: Date;
    protected moduleName: string;
    constructor(config: T, moduleName?: string);
    /**
     * 初始化模块（模板方法）
     */
    initialize(): Promise<void>;
    /**
     * 启动模块
     */
    start(): Promise<void>;
    /**
     * 关闭模块
     */
    shutdown(): Promise<void>;
    /**
     * 获取模块状态
     */
    getStatus(): ModuleStatus;
    /**
     * 检查模块是否已初始化
     */
    isInitialized(): boolean;
    /**
     * 检查模块是否正在运行
     */
    isRunning(): boolean;
    /**
     * 检查模块是否已关闭
     */
    isShutdown(): boolean;
    /**
     * 初始化前钩子
     */
    protected beforeInitialize(): Promise<void>;
    /**
     * 执行初始化（子类必须实现）
     */
    protected abstract doInitialize(): Promise<void>;
    /**
     * 初始化后钩子
     */
    protected afterInitialize(): Promise<void>;
    /**
     * 启动前钩子
     */
    protected beforeStart(): Promise<void>;
    /**
     * 执行启动（子类可覆盖）
     */
    protected doStart(): Promise<void>;
    /**
     * 启动后钩子
     */
    protected afterStart(): Promise<void>;
    /**
     * 关闭前钩子
     */
    protected beforeShutdown(): Promise<void>;
    /**
     * 执行关闭（子类可覆盖）
     */
    protected doShutdown(): Promise<void>;
    /**
     * 关闭后钩子
     */
    protected afterShutdown(): Promise<void>;
    /**
     * 设置状态
     */
    protected setState(newState: ModuleState): void;
    /**
     * 处理错误
     */
    protected handleError(error: any, context: string): OpenClawError;
    /**
     * 记录日志
     */
    protected log(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: any): void;
    /**
     * 确保模块已初始化
     */
    protected ensureInitialized(): void;
    /**
     * 确保模块正在运行
     */
    protected ensureRunning(): void;
}
//# sourceMappingURL=BaseModuleWrapper.d.ts.map
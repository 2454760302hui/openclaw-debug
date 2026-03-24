/**
 * 增强的日志记录器
 *
 * 特性：
 * - 日志级别配置
 * - 日志文件输出
 * - 日志轮转
 * - 格式化输出
 */
/**
 * 日志级别
 */
export declare enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    NONE = 4
}
/**
 * 日志配置
 */
export interface LoggerConfig {
    level: LogLevel;
    outputDir: string;
    maxFileSize: number;
    maxFiles: number;
    console: boolean;
    timestamp: boolean;
    format: 'json' | 'text';
}
/**
 * 日志条目
 */
export interface LogEntry {
    timestamp: string;
    level: string;
    name: string;
    message: string;
    data?: any;
    error?: string;
}
/**
 * 增强的日志记录器
 */
export declare class Logger {
    private name;
    private config;
    private logFile;
    private currentFileSize;
    private static defaultConfig;
    constructor(name: string, config?: Partial<LoggerConfig>);
    /**
     * 初始化文件日志
     */
    private initializeFileLogging;
    /**
     * 检查是否应该记录该级别的日志
     */
    private shouldLog;
    /**
     * 格式化日志消息
     */
    private formatMessage;
    /**
     * 格式化日志条目 (JSON格式)
     */
    private formatEntry;
    /**
     * 写入日志文件
     */
    private writeToFile;
    /**
     * 轮转日志文件
     */
    private rotateLogs;
    /**
     * 记录日志
     */
    private log;
    debug(message: string, data?: any): void;
    info(message: string, data?: any): void;
    warn(message: string, data?: any): void;
    error(message: string, error?: any): void;
    /**
     * 设置日志级别
     */
    setLevel(level: LogLevel): void;
    /**
     * 获取当前日志级别
     */
    getLevel(): LogLevel;
    /**
     * 刷新日志文件
     */
    flush(): void;
    /**
     * 关闭日志记录器
     */
    close(): void;
    /**
     * 设置默认配置
     */
    static setDefaultConfig(config: Partial<LoggerConfig>): void;
    /**
     * 获取默认配置
     */
    static getDefaultConfig(): LoggerConfig;
}
export declare function createLogger(name: string, config?: Partial<LoggerConfig>): Logger;
export { LogLevel as Level };
//# sourceMappingURL=Logger.d.ts.map
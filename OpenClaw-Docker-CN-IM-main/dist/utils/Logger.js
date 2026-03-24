"use strict";
/**
 * 增强的日志记录器
 *
 * 特性：
 * - 日志级别配置
 * - 日志文件输出
 * - 日志轮转
 * - 格式化输出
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
exports.Level = exports.Logger = exports.LogLevel = void 0;
exports.createLogger = createLogger;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * 日志级别
 */
var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
    LogLevel[LogLevel["INFO"] = 1] = "INFO";
    LogLevel[LogLevel["WARN"] = 2] = "WARN";
    LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
    LogLevel[LogLevel["NONE"] = 4] = "NONE";
})(LogLevel || (exports.Level = exports.LogLevel = LogLevel = {}));
/**
 * 增强的日志记录器
 */
class Logger {
    constructor(name, config) {
        this.logFile = null;
        this.currentFileSize = 0;
        this.name = name;
        this.config = { ...Logger.defaultConfig, ...config };
        if (this.config.outputDir) {
            this.initializeFileLogging();
        }
    }
    /**
     * 初始化文件日志
     */
    initializeFileLogging() {
        try {
            // 创建日志目录
            if (!fs.existsSync(this.config.outputDir)) {
                fs.mkdirSync(this.config.outputDir, { recursive: true });
            }
            // 设置日志文件路径
            const logPath = path.join(this.config.outputDir, `${this.name}.log`);
            this.logFile = logPath;
            // 检查文件大小，如果存在则继续写入
            if (fs.existsSync(logPath)) {
                this.currentFileSize = fs.statSync(logPath).size;
            }
        }
        catch (error) {
            console.error(`[Logger] Failed to initialize file logging for ${this.name}:`, error);
            this.logFile = null;
        }
    }
    /**
     * 检查是否应该记录该级别的日志
     */
    shouldLog(level) {
        return level >= this.config.level;
    }
    /**
     * 格式化日志消息
     */
    formatMessage(level, message, data) {
        const parts = [];
        if (this.config.timestamp) {
            parts.push(new Date().toISOString());
        }
        parts.push(level);
        parts.push(`[${this.name}]`);
        parts.push(message);
        if (data !== undefined) {
            try {
                parts.push(JSON.stringify(data));
            }
            catch {
                parts.push(String(data));
            }
        }
        return parts.join(' ');
    }
    /**
     * 格式化日志条目 (JSON格式)
     */
    formatEntry(level, message, data, error) {
        return {
            timestamp: new Date().toISOString(),
            level,
            name: this.name,
            message,
            data,
            error
        };
    }
    /**
     * 写入日志文件
     */
    writeToFile(entry) {
        if (!this.logFile)
            return;
        try {
            const content = this.config.format === 'json'
                ? JSON.stringify(entry) + '\n'
                : (typeof entry === 'string' ? entry : this.formatMessage(entry.level, entry.message, entry.data)) + '\n';
            // 检查是否需要轮转日志
            if (this.currentFileSize + content.length > this.config.maxFileSize) {
                this.rotateLogs();
            }
            fs.appendFileSync(this.logFile, content);
            this.currentFileSize += content.length;
        }
        catch (error) {
            console.error(`[Logger] Failed to write to log file:`, error);
        }
    }
    /**
     * 轮转日志文件
     */
    rotateLogs() {
        if (!this.logFile)
            return;
        try {
            const basePath = this.logFile;
            const ext = path.extname(basePath);
            const baseName = path.basename(basePath, ext);
            // 删除最旧的日志文件
            const oldestFile = path.join(this.config.outputDir, `${baseName}.${this.config.maxFiles}${ext}`);
            if (fs.existsSync(oldestFile)) {
                fs.unlinkSync(oldestFile);
            }
            // 重命名现有日志文件
            for (let i = this.config.maxFiles - 1; i >= 1; i--) {
                const oldFile = path.join(this.config.outputDir, `${baseName}.${i}${ext}`);
                const newFile = path.join(this.config.outputDir, `${baseName}.${i + 1}${ext}`);
                if (fs.existsSync(oldFile)) {
                    fs.renameSync(oldFile, newFile);
                }
            }
            // 重命名当前日志文件
            if (fs.existsSync(basePath)) {
                fs.renameSync(basePath, path.join(this.config.outputDir, `${baseName}.1${ext}`));
            }
            this.currentFileSize = 0;
        }
        catch (error) {
            console.error(`[Logger] Failed to rotate logs:`, error);
        }
    }
    /**
     * 记录日志
     */
    log(level, levelName, message, data, error) {
        if (!this.shouldLog(level))
            return;
        const errorStr = error instanceof Error ? error.stack : (error ? String(error) : undefined);
        const entry = this.formatEntry(levelName, message, data, errorStr);
        // 控制台输出
        if (this.config.console) {
            const formatted = this.formatMessage(levelName, message, data);
            switch (level) {
                case LogLevel.DEBUG:
                    console.debug(formatted);
                    break;
                case LogLevel.INFO:
                    console.log(formatted);
                    break;
                case LogLevel.WARN:
                    console.warn(formatted);
                    break;
                case LogLevel.ERROR:
                    console.error(formatted, errorStr ? `\n${errorStr}` : '');
                    break;
            }
        }
        // 文件输出
        this.writeToFile(entry);
    }
    debug(message, data) {
        this.log(LogLevel.DEBUG, 'DEBUG', message, data);
    }
    info(message, data) {
        this.log(LogLevel.INFO, 'INFO', message, data);
    }
    warn(message, data) {
        this.log(LogLevel.WARN, 'WARN', message, data);
    }
    error(message, error) {
        this.log(LogLevel.ERROR, 'ERROR', message, undefined, error);
    }
    /**
     * 设置日志级别
     */
    setLevel(level) {
        this.config.level = level;
    }
    /**
     * 获取当前日志级别
     */
    getLevel() {
        return this.config.level;
    }
    /**
     * 刷新日志文件
     */
    flush() {
        // 对于同步写入，这个方法是空的
        // 对于异步实现，可以在这里添加 fs.fsync
    }
    /**
     * 关闭日志记录器
     */
    close() {
        this.flush();
    }
    /**
     * 设置默认配置
     */
    static setDefaultConfig(config) {
        Logger.defaultConfig = { ...Logger.defaultConfig, ...config };
    }
    /**
     * 获取默认配置
     */
    static getDefaultConfig() {
        return { ...Logger.defaultConfig };
    }
}
exports.Logger = Logger;
Logger.defaultConfig = {
    level: LogLevel.INFO,
    outputDir: './logs',
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
    console: true,
    timestamp: true,
    format: 'text'
};
// 便捷函数
function createLogger(name, config) {
    return new Logger(name, config);
}
//# sourceMappingURL=Logger.js.map
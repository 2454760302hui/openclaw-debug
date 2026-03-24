/**
 * 配置管理器
 * Configuration Manager
 *
 * 负责加载、验证、热重载和管理 OpenClaw 配置
 */
import { OpenClawConfig } from '../types/advanced-features';
export interface ValidationResult {
    valid: boolean;
    errors: string[];
}
export interface ModuleConfig {
    [key: string]: any;
}
export declare class ConfigManager {
    private config;
    private configPath;
    private watchers;
    constructor(configPath?: string);
    /**
     * 加载配置文件
     */
    loadConfig(): Promise<OpenClawConfig>;
    /**
     * 验证配置
     */
    validateConfig(config: OpenClawConfig): ValidationResult;
    /**
     * 验证高级功能配置
     */
    private validateAdvancedFeatures;
    /**
     * 热重载配置
     */
    reloadConfig(): Promise<void>;
    /**
     * 获取特定模块配置
     */
    getModuleConfig(moduleName: string): ModuleConfig;
    /**
     * 更新配置
     */
    updateConfig(path: string, value: any): Promise<void>;
    /**
     * 批量更新配置 (用于 Admin Web)
     */
    updateFullConfig(newConfig: any): Promise<void>;
    /**
     * 保存配置到文件
     */
    saveConfig(): Promise<void>;
    /**
     * 合并配置与默认值
     */
    private mergeWithDefaults;
    /**
     * 应用环境变量覆盖
     */
    private applyEnvironmentOverrides;
    /**
     * 监听配置文件变化（热重载）
     */
    watchConfig(callback: () => void): void;
    /**
     * 停止监听配置文件
     */
    unwatchConfig(): void;
    /**
     * 获取当前配置
     */
    getConfig(): OpenClawConfig;
}
export declare const configManager: ConfigManager;
//# sourceMappingURL=ConfigManager.d.ts.map
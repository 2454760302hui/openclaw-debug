/**
 * OpenClaw 高级功能集成
 * Advanced Features Integration
 *
 * 这个文件实现了高级功能模块的注册、初始化、生命周期管理和启用/禁用控制
 */
/**
 * 高级功能模块接口
 * 所有高级功能模块都应该实现这个接口
 */
interface AdvancedFeatureModule {
    name: string;
    enabled: boolean;
    initialize(): Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    getStatus(): ModuleStatus;
}
/**
 * 模块状态
 */
interface ModuleStatus {
    name: string;
    enabled: boolean;
    initialized: boolean;
    running: boolean;
    lastError?: string;
    lastErrorTime?: Date;
}
declare class ModuleRegistry {
    private modules;
    private initializationOrder;
    /**
     * 注册模块
     */
    register(module: AdvancedFeatureModule, order?: number): void;
    /**
     * 获取模块
     */
    get(name: string): AdvancedFeatureModule | undefined;
    /**
     * 获取所有模块
     */
    getAll(): AdvancedFeatureModule[];
    /**
     * 获取启用的模块
     */
    getEnabled(): AdvancedFeatureModule[];
    /**
     * 获取初始化顺序
     */
    getInitializationOrder(): string[];
}
/**
 * 初始化所有高级功能模块
 */
export declare function initializeAdvancedFeatures(): Promise<void>;
/**
 * 关闭所有高级功能模块
 * 实现优雅关闭机制，确保：
 * 1. 停止接受新请求
 * 2. 等待现有请求完成
 * 3. 关闭所有模块
 * 4. 保存状态和数据
 * 5. 关闭数据库连接
 * 6. 清理临时文件
 */
export declare function shutdownAdvancedFeatures(timeout?: number): Promise<void>;
/**
 * 获取模块注册表（用于测试和诊断）
 */
export declare function getModuleRegistry(): ModuleRegistry;
/**
 * 获取所有模块的状态
 */
export declare function getAllModuleStatus(): ModuleStatus[];
/**
 * 获取特定模块的状态
 */
export declare function getModuleStatus(moduleName: string): ModuleStatus | undefined;
export {};
//# sourceMappingURL=index.d.ts.map
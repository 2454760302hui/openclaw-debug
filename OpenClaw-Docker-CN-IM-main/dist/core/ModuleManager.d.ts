/**
 * 模块管理器
 *
 * 职责：
 * - 管理所有模块的生命周期
 * - 模块依赖管理
 * - 模块启动和关闭顺序
 */
import { BaseModuleWrapper, ModuleStatus } from '../base/BaseModuleWrapper';
/**
 * 模块依赖关系
 */
export interface ModuleDependency {
    name: string;
    dependencies: string[];
}
/**
 * 模块管理器
 */
export declare class ModuleManager {
    private modules;
    private dependencies;
    private initialized;
    /**
     * 注册模块
     */
    registerModule(name: string, module: BaseModuleWrapper, dependencies?: string[]): void;
    /**
     * 获取模块
     */
    getModule<T extends BaseModuleWrapper>(name: string): T;
    /**
     * 初始化所有模块
     */
    initializeAll(): Promise<void>;
    /**
     * 启动所有模块
     */
    startAll(): Promise<void>;
    /**
     * 关闭所有模块
     */
    shutdownAll(): Promise<void>;
    /**
     * 获取所有模块状态
     */
    getAllStatus(): Record<string, ModuleStatus>;
    /**
     * 获取模块状态
     */
    getModuleStatus(name: string): ModuleStatus;
    /**
     * 检查所有模块是否已初始化
     */
    isAllInitialized(): boolean;
    /**
     * 检查所有模块是否正在运行
     */
    isAllRunning(): boolean;
    /**
     * 获取初始化顺序（拓扑排序）
     */
    private getInitializationOrder;
}
/**
 * 全局模块管理器实例
 */
export declare const globalModuleManager: ModuleManager;
//# sourceMappingURL=ModuleManager.d.ts.map
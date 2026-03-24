/**
 * 配置管理命令
 * 通过 IM 机器人管理 OpenClaw 配置
 */
interface CommandContext {
    user: {
        id: string;
        name: string;
        isAdmin: boolean;
    };
    args: string[];
    reply: (message: string) => Promise<void>;
    replyCard?: (card: any) => Promise<void>;
}
export declare class ConfigCommands {
    private configManager;
    private permissionManager;
    private configPath;
    constructor(configPath?: string);
    initialize(): Promise<void>;
    /**
     * 设置 API Key
     * 用法: /setkey <provider> <api-key> <base-url> [protocol]
     */
    setKey(ctx: CommandContext): Promise<void>;
    /**
     * 查看 API Key 配置
     * 用法: /getkey [provider]
     */
    getKey(ctx: CommandContext): Promise<void>;
    /**
     * 测试 API Key 连接
     * 用法: /testkey <provider>
     */
    testKey(ctx: CommandContext): Promise<void>;
    /**
     * 添加模型
     * 用法: /addmodel <provider> <model-id> [context-window] [max-tokens]
     */
    addModel(ctx: CommandContext): Promise<void>;
    /**
     * 删除提供商
     * 用法: /delkey <provider>
     */
    deleteKey(ctx: CommandContext): Promise<void>;
    /**
     * 查看配置摘要
     * 用法: /config
     */
    showConfig(ctx: CommandContext): Promise<void>;
    /**
     * 帮助信息
     */
    showHelp(ctx: CommandContext): Promise<void>;
    private maskApiKey;
    private testConnection;
}
export {};
//# sourceMappingURL=ConfigCommands.d.ts.map
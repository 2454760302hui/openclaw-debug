#!/usr/bin/env node
/**
 * OpenClaw 配置向导
 * 交互式命令行配置工具
 */
declare class ConfigWizard {
    private configPath;
    constructor(configPath?: string);
    run(): Promise<void>;
    private addProvider;
    private editProvider;
    private deleteProvider;
    private viewConfig;
    private createNewConfig;
    private promptProviderConfig;
    private maskApiKey;
}
export { ConfigWizard };
//# sourceMappingURL=config-wizard.d.ts.map
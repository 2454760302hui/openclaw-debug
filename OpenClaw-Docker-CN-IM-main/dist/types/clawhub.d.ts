/**
 * ClawHub 技能市场类型定义
 */
export interface ClawHubConfig {
    enabled: boolean;
    apiUrl: string;
    apiKey?: string;
    autoUpdate: boolean;
    updateCheckInterval: number;
}
export interface SkillInfo {
    id: string;
    name: string;
    description: string;
    version: string;
    author: string;
    rating: number;
    downloads: number;
    tags: string[];
}
export interface SkillDetails extends SkillInfo {
    readme: string;
    changelog: string;
    dependencies: Record<string, string>;
    permissions: string[];
    screenshots: string[];
}
export interface InstallResult {
    success: boolean;
    skillId: string;
    version: string;
    installedAt: Date;
    error?: string;
}
export interface InstalledSkill {
    id: string;
    name: string;
    version: string;
    installedAt: Date;
    enabled: boolean;
}
export interface SkillUpdate {
    skillId: string;
    currentVersion: string;
    latestVersion: string;
    changelog: string;
}
export interface ClawHubStatus {
    totalSkills: number;
    installedSkills: number;
    enabledSkills: number;
    availableUpdates: number;
}
//# sourceMappingURL=clawhub.d.ts.map
// ============================================
// 权限引擎核心
// ============================================

import type {
  User,
  Action,
  Resource,
  ResourceEntity,
  PermissionContext,
  PermissionResult,
  PermissionConfig,
  CustomAction,
  IPermissionEngine,
} from './types'
import { defaultPermissionConfig } from './config'
import { RBACChecker } from '../rbac/role-checker'
import { ABACChecker } from '../abac/attribute-checker'
import { ReBACChecker } from '../rebac/relation-checker'

/**
 * 权限检查模式
 */
export type CheckMode = 'rbac' | 'abac' | 'rebac' | 'all'

/**
 * 权限引擎类
 * 整合 RBAC、ABAC、ReBAC 三种权限检查模式
 */
export class PermissionEngine implements IPermissionEngine {
  private rbac: RBACChecker
  private abac: ABACChecker
  private rebac: ReBACChecker
  private _config: PermissionConfig

  constructor(config?: Partial<PermissionConfig>) {
    this._config = {
      roles: { ...defaultPermissionConfig.roles, ...config?.roles },
      resources: {
        ...defaultPermissionConfig.resources,
        ...config?.resources,
      },
    }

    this.rbac = new RBACChecker(this._config)
    this.abac = new ABACChecker(this._config)
    this.rebac = new ReBACChecker(this._config)
  }

  /**
   * 检查用户是否有权限执行操作
   */
  async can(
    user: User | null,
    action: Action | CustomAction,
    resource: Resource | string,
    ctx?: PermissionContext
  ): Promise<PermissionResult> {
    // 未认证用户检查
    if (!user) {
      return {
        allowed: false,
        reason: 'User not authenticated',
      }
    }

    // 1. 先检查 RBAC（角色权限）
    const rbacResult = this.rbac.can(user, action, resource, ctx)
    if (!rbacResult.allowed) {
      return rbacResult
    }

    // 2. 检查自定义规则（如果有）
    const customResult = await this.checkCustomRules(user, action, resource, ctx)
    if (customResult !== null) {
      return customResult
    }

    // 3. 检查 ABAC（属性权限）
    const abacResult = await this.abac.can(user, action, resource, ctx)
    if (!abacResult.allowed) {
      return abacResult
    }

    // 4. 检查 ReBAC（关系权限）
    const rebacResult = await this.rebac.can(user, action, resource, ctx)
    if (!rebacResult.allowed) {
      return rebacResult
    }

    // 所有检查通过
    return {
      allowed: true,
      rule: `combined:rbac+abac+rebac`,
    }
  }

  /**
   * 检查多个权限（返回第一个失败的结果或成功）
   */
  async canAll(
    user: User | null,
    checks: Array<{
      action: Action | CustomAction
      resource: Resource | string
      ctx?: PermissionContext
    }>
  ): Promise<PermissionResult> {
    for (const check of checks) {
      const result = await this.can(user, check.action, check.resource, check.ctx)
      if (!result.allowed) {
        return result
      }
    }
    return {
      allowed: true,
      rule: 'canAll:all_passed',
    }
  }

  /**
   * 过滤数组，只返回用户有权限的项目
   */
  async filter<T extends ResourceEntity>(
    user: User | null,
    items: T[],
    action: Action | CustomAction,
    resourceType: Resource | string
  ): Promise<T[]> {
    if (!user) {
      return []
    }

    const filtered: T[] = []

    for (const item of items) {
      const result = await this.can(user, action, resourceType, {
        resource: item,
      })
      if (result.allowed) {
        filtered.push(item)
      }
    }

    return filtered
  }

  /**
   * 检查自定义规则
   */
  private async checkCustomRules(
    user: User,
    action: Action | CustomAction,
    resource: Resource | string,
    ctx?: PermissionContext
  ): Promise<PermissionResult | null> {
    const resourceConfig = this._config.resources[resource]
    if (!resourceConfig || !resourceConfig.custom) {
      return null
    }

    const customRule = resourceConfig.custom[action]
    if (!customRule) {
      return null
    }

    const resourceEntity = ctx?.resource
    if (!resourceEntity) {
      return null
    }

    try {
      const passed = await customRule(user, resourceEntity, ctx)
      return {
        allowed: passed,
        reason: passed
          ? undefined
          : `Custom rule for "${action}" on "${resource}" failed`,
        rule: `custom:${action}`,
      }
    } catch (error) {
      return {
        allowed: false,
        reason: `Custom rule error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      }
    }
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<PermissionConfig>): void {
    this._config = {
      roles: { ...this._config.roles, ...config.roles },
      resources: { ...this._config.resources, ...config.resources },
    }

    this.rbac.updateConfig(config)
    this.abac.updateConfig(config)
    this.rebac.updateConfig(config)
  }

  /**
   * 获取当前配置
   */
  getConfig(): PermissionConfig {
    return this._config
  }

  /**
   * 获取 RBAC 检查器（用于高级用法）
   */
  getRBAC(): RBACChecker {
    return this.rbac
  }

  /**
   * 获取 ABAC 检查器（用于高级用法）
   */
  getABAC(): ABACChecker {
    return this.abac
  }

  /**
   * 获取 ReBAC 检查器（用于高级用法）
   */
  getReBAC(): ReBACChecker {
    return this.rebac
  }
}

/**
 * 创建权限引擎实例
 */
export function createPermissionEngine(
  config?: Partial<PermissionConfig>
): PermissionEngine {
  return new PermissionEngine(config)
}

/**
 * 全局权限引擎实例（单例）
 */
let globalEngine: PermissionEngine | null = null

/**
 * 获取全局权限引擎
 */
export function getPermissionEngine(
  config?: Partial<PermissionConfig>
): PermissionEngine {
  if (!globalEngine) {
    globalEngine = new PermissionEngine(config)
  } else if (config) {
    globalEngine.updateConfig(config)
  }
  return globalEngine
}

/**
 * 重置全局权限引擎
 */
export function resetPermissionEngine(): void {
  globalEngine = null
}

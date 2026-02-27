// ============================================
// ABAC (Attribute-Based Access Control) 检查器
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
} from '../core/types'

/**
 * ABAC 检查器类
 */
export class ABACChecker {
  constructor(private config: PermissionConfig) {}

  /**
   * 更新配置
   */
  updateConfig(config: Partial<PermissionConfig>): void {
    this.config = {
      roles: { ...this.config.roles, ...config.roles },
      resources: { ...this.config.resources, ...config.resources },
    }
  }

  /**
   * 检查用户基于属性是否有权限
   */
  async can(
    user: User | null,
    action: Action | CustomAction,
    resource: Resource | string,
    ctx?: PermissionContext
  ): Promise<PermissionResult> {
    // 未认证用户无权限
    if (!user) {
      return {
        allowed: false,
        reason: 'User not authenticated',
      }
    }

    const resourceConfig = this.config.resources[resource]
    if (!resourceConfig || !resourceConfig.attributes) {
      // 没有配置属性权限，跳过 ABAC 检查
      return {
        allowed: true,
        reason: 'No attribute permissions configured, skipping ABAC check',
      }
    }

    const resourceEntity = ctx?.resource
    if (!resourceEntity) {
      // 没有资源实体，无法进行属性检查
      return {
        allowed: true,
        reason: 'No resource entity provided, skipping ABAC check',
      }
    }

    // 检查所有属性规则
    const attributeResults = await this.checkAttributes(
      user,
      resourceEntity,
      resourceConfig.attributes,
      ctx
    )

    // 如果有任何属性检查失败，则拒绝
    const failedChecks = attributeResults.filter((r) => !r.passed)
    if (failedChecks.length > 0) {
      return {
        allowed: false,
        reason: `Attribute check failed: ${failedChecks.map((f) => f.reason).join(', ')}`,
      }
    }

    return {
      allowed: true,
      rule: 'abac:attributes',
    }
  }

  /**
   * 检查所有属性规则
   */
  private async checkAttributes(
    user: User,
    resource: ResourceEntity,
    attributes: Record<string, (user: User, resource: ResourceEntity, ctx?: PermissionContext) => boolean | Promise<boolean>>,
    ctx?: PermissionContext
  ): Promise<Array<{ passed: boolean; reason?: string; attribute: string }>> {
    const results: Array<{ passed: boolean; reason?: string; attribute: string }> = []

    for (const [attributeName, checker] of Object.entries(attributes)) {
      try {
        const passed = await checker(user, resource, ctx)
        results.push({
          attribute: attributeName,
          passed,
          reason: passed ? undefined : `Attribute "${attributeName}" check failed`,
        })
      } catch (error) {
        results.push({
          attribute: attributeName,
          passed: false,
          reason: `Attribute "${attributeName}" check threw error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        })
      }
    }

    return results
  }

  /**
   * 检查部门匹配
   */
  checkDepartmentMatch(user: User, resource: ResourceEntity): boolean {
    return (
      user.department === resource.department ||
      resource.department === null ||
      resource.department === undefined
    )
  }

  /**
   * 检查所有权
   */
  checkOwnership(user: User, resource: ResourceEntity): boolean {
    return user.id === resource.ownerId
  }

  /**
   * 检查资源是否被锁定
   */
  checkNotLocked(_user: User, resource: ResourceEntity): boolean {
    return !resource.isLocked
  }

  /**
   * 检查资源状态
   */
  checkStatus(
    _user: User,
    resource: ResourceEntity,
    allowedStatuses: string[]
  ): boolean {
    return resource.status ? allowedStatuses.includes(resource.status) : true
  }

  /**
   * 检查自定义条件
   */
  async checkCustomCondition(
    user: User,
    resource: ResourceEntity,
    condition: (user: User, resource: ResourceEntity) => boolean | Promise<boolean>
  ): Promise<boolean> {
    return condition(user, resource)
  }
}

// ============================================
// RBAC (Role-Based Access Control) 检查器
// ============================================

import type {
  User,
  Action,
  Resource,
  PermissionContext,
  PermissionResult,
  PermissionConfig,
  CustomRole,
  CustomAction,
} from '../core/types'
import { roleHasAction } from '../core/config'

/**
 * RBAC 检查器类
 */
export class RBACChecker {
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
   * 检查用户角色是否有执行指定操作的权限
   */
  can(
    user: User | null,
    action: Action | CustomAction,
    resource: Resource | string,
    _ctx?: PermissionContext
  ): PermissionResult {
    // 未认证用户无权限
    if (!user) {
      return {
        allowed: false,
        reason: 'User not authenticated',
      }
    }

    const resourceConfig = this.config.resources[resource]
    if (!resourceConfig || !resourceConfig.roles) {
      // 没有配置角色权限，默认拒绝
      return {
        allowed: false,
        reason: `No role permissions configured for resource: ${resource}`,
      }
    }

    const role = user.role as string

    // 检查角色是否有该操作权限
    const hasPermission = this.checkRolePermission(
      resourceConfig.roles,
      role,
      action
    )

    if (hasPermission) {
      return {
        allowed: true,
        rule: `rbac:${role}:${action}`,
      }
    }

    return {
      allowed: false,
      reason: `Role "${role}" does not have permission to "${action}" on "${resource}"`,
    }
  }

  /**
   * 检查指定角色是否有操作权限
   */
  private checkRolePermission(
    rolePermissions: Record<string, (Action | CustomAction)[]>,
    role: string,
    action: Action | CustomAction
  ): boolean {
    // 直接检查角色权限
    const permissions = rolePermissions[role]
    if (permissions?.includes(action)) {
      return true
    }

    return false
  }

  /**
   * 获取角色的所有权限
   */
  getRolePermissions(
    role: string,
    resource: Resource | string
  ): (Action | CustomAction)[] {
    const resourceConfig = this.config.resources[resource]
    if (!resourceConfig || !resourceConfig.roles) {
      return []
    }

    return resourceConfig.roles[role] || []
  }

  /**
   * 获取角色的层级
   */
  getRoleLevel(role: string): number {
    return this.config.roles[role]?.level || 0
  }

  /**
   * 比较两个角色的层级
   */
  compareRoles(role1: string, role2: string): number {
    return this.getRoleLevel(role1) - this.getRoleLevel(role2)
  }

  /**
   * 检查角色1是否高于角色2
   */
  isRoleHigher(role1: string, role2: string): boolean {
    return this.compareRoles(role1, role2) > 0
  }

  /**
   * 获取所有角色
   */
  getAllRoles(): string[] {
    return Object.keys(this.config.roles).sort((a, b) =>
      this.compareRoles(b, a)
    )
  }

  /**
   * 获取用户的角色显示名称
   */
  getRoleDisplayName(role: string): string {
    return role.charAt(0).toUpperCase() + role.slice(1)
  }
}

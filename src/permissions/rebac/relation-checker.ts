// ============================================
// ReBAC (Relationship-Based Access Control) 检查器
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
 * 关系类型定义
 */
export type RelationType =
  | 'owner'
  | 'creator'
  | 'editor'
  | 'viewer'
  | 'member'
  | 'admin'
  | 'custom'

/**
 * 关系元组
 */
export interface RelationTuple {
  user: string // 用户 ID
  relation: RelationType
  resource: string // 资源 ID
  resourceType?: Resource | string
}

/**
 * ReBAC 检查器类
 */
export class ReBACChecker {
  private relations: Map<string, RelationTuple[]> = new Map()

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
   * 添加关系元组
   */
  addRelation(tuple: RelationTuple): void {
    const key = this.getRelationKey(tuple.resource, tuple.relation)
    const existing = this.relations.get(key) || []
    existing.push(tuple)
    this.relations.set(key, existing)
  }

  /**
   * 批量添加关系
   */
  addRelations(tuples: RelationTuple[]): void {
    tuples.forEach((tuple) => this.addRelation(tuple))
  }

  /**
   * 移除关系
   */
  removeRelation(tuple: RelationTuple): void {
    const key = this.getRelationKey(tuple.resource, tuple.relation)
    const existing = this.relations.get(key) || []
    const filtered = existing.filter(
      (t) => t.user !== tuple.user || t.resource !== tuple.resource
    )
    if (filtered.length === 0) {
      this.relations.delete(key)
    } else {
      this.relations.set(key, filtered)
    }
  }

  /**
   * 检查用户与资源的关系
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

    const resourceEntity = ctx?.resource
    if (!resourceEntity) {
      // 没有资源实体，跳过 ReBAC 检查
      return {
        allowed: true,
        reason: 'No resource entity provided, skipping ReBAC check',
      }
    }

    // 检查用户与资源的关系
    const relations = this.getUserRelations(user.id, resourceEntity.id)

    if (relations.length === 0) {
      return {
        allowed: false,
        reason: `User has no relationship to resource: ${resourceEntity.id}`,
      }
    }

    // 根据关系类型检查权限
    const hasPermission = this.checkRelationPermission(relations, action)

    if (hasPermission) {
      return {
        allowed: true,
        rule: `rebac:${relations[0].relation}`,
      }
    }

    return {
      allowed: false,
      reason: `User relations do not permit action "${action}"`,
    }
  }

  /**
   * 获取用户与资源的关系
   */
  private getUserRelations(userId: string, resourceId: string): RelationTuple[] {
    const result: RelationTuple[] = []

    for (const [key, tuples] of this.relations.entries()) {
      for (const tuple of tuples) {
        if (tuple.user === userId && tuple.resource === resourceId) {
          result.push(tuple)
        }
      }
    }

    return result
  }

  /**
   * 检查关系是否允许操作
   */
  private checkRelationPermission(
    relations: RelationTuple[],
    action: Action | CustomAction
  ): boolean {
    // 定义关系权限映射
    const relationPermissions: Record<RelationType, (Action | CustomAction)[]> =
      {
        owner: ['create', 'read', 'update', 'delete', 'list'],
        creator: ['create', 'read', 'update', 'delete', 'list'],
        editor: ['read', 'update', 'list'],
        viewer: ['read', 'list'],
        member: ['read', 'list'],
        admin: ['create', 'read', 'update', 'delete', 'list'],
        custom: ['read', 'list'],
      }

    // 检查任一关系是否允许该操作
    return relations.some((relation) => {
      const permissions = relationPermissions[relation.relation] || []
      return permissions.includes(action)
    })
  }

  /**
   * 生成关系键
   */
  private getRelationKey(resource: string, relation: RelationType): string {
    return `${resource}:${relation}`
  }

  /**
   * 检查用户是否是资源的所有者
   */
  isOwner(userId: string, resource: ResourceEntity): boolean {
    return userId === resource.ownerId
  }

  /**
   * 检查用户是否是资源的创建者
   */
  isCreator(userId: string, resource: ResourceEntity): boolean {
    return userId === resource.creatorId
  }

  /**
   * 获取资源的所有者
   */
  getOwner(resource: ResourceEntity): string | undefined {
    return resource.ownerId
  }

  /**
   * 获取资源的创建者
   */
  getCreator(resource: ResourceEntity): string | undefined {
    return resource.creatorId
  }

  /**
   * 设置资源所有者
   */
  setOwner(resource: ResourceEntity, userId: string): void {
    resource.ownerId = userId
    this.addRelation({
      user: userId,
      relation: 'owner',
      resource: resource.id,
    })
  }
}

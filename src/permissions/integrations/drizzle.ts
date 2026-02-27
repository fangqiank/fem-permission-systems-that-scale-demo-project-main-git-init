// ============================================
// Drizzle ORM 查询辅助
// ============================================

import type { User, Action, Resource, CustomAction } from '../core/types'
import { and, or, eq, isNull } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'

/**
 * Drizzle 查询条件构建器
 */
export class DrizzlePermissionBuilder {
  constructor(private user: User) {}

  /**
   * 构建项目查询的条件
   */
  buildProjectConditions(): SQL[] {
    const conditions: SQL[] = []

    // 导入 schema（延迟导入避免循环依赖）
    // 实际使用时需要传入表引用
    // 这里演示逻辑

    // 1. 用户是项目所有者
    // conditions.push(eq(ProjectTable.ownerId, this.user.id))

    // 2. 用户部门与项目部门匹配
    // if (this.user.department) {
    //   conditions.push(
    //     or(
    //       eq(ProjectTable.department, this.user.department),
    //       isNull(ProjectTable.department)
    //     )
    //   )
    // }

    return conditions
  }

  /**
   * 构建文档查询的条件
   */
  buildDocumentConditions(projectId?: string): SQL[] {
    const conditions: SQL[] = []

    // 1. 项目访问权限（需要先能访问项目）
    // if (projectId) {
    //   conditions.push(eq(DocumentTable.projectId, projectId))
    // }

    return conditions
  }

  /**
   * 构建用户查询的条件
   */
  buildUserConditions(): SQL[] {
    const conditions: SQL[] = []

    // 普通用户只能看到自己
    // admin 可以看到所有用户
    // if (this.user.role !== 'admin') {
    //   conditions.push(eq(UserTable.id, this.user.id))
    // }

    return conditions
  }
}

/**
 * 创建权限查询构建器
 */
export function createPermissionBuilder(user: User): DrizzlePermissionBuilder {
  return new DrizzlePermissionBuilder(user)
}

/**
 * 获取用户可访问的项目查询条件
 * 这是一个实用函数，可以直接在查询中使用
 */
export function getAccessibleProjectCondition(
  user: User,
  table: any
): SQL | undefined {
  const conditions: SQL[] = []

  // 所有者
  conditions.push(eq(table.ownerId, user.id))

  // 部门匹配或全局项目
  if (user.department) {
    conditions.push(
      or(
        eq(table.department, user.department),
        isNull(table.department)
      )!
    )
  }

  // Admin 可以访问所有项目
  if (user.role === 'admin') {
    return undefined // 无条件限制
  }

  return or(...conditions)
}

/**
 * 获取用户可访问的文档查询条件
 */
export function getAccessibleDocumentCondition(
  user: User,
  table: any,
  projectTable?: any
): SQL | undefined {
  const conditions: SQL[] = []

  // Admin 可以访问所有文档
  if (user.role === 'admin') {
    return undefined
  }

  // 作者可以访问自己创建的文档
  if (user.role === 'author') {
    conditions.push(eq(table.creatorId, user.id))
  }

  // 编辑者可以访问所有文档（假设他们有权访问项目）
  // 这需要关联项目表检查
  if (user.role === 'editor' && projectTable && user.department) {
    // 通过项目部门过滤
    // 这里需要 join，具体实现取决于查询方式
  }

  return conditions.length > 0 ? or(...conditions) : undefined
}

/**
 * 权限感知的查询辅助类
 * 可以包装现有的查询以添加权限过滤
 */
export class PermissionQuery {
  constructor(private user: User) {}

  /**
   * 过滤项目列表
   */
  filterProjects<T extends { ownerId?: string; department?: string | null }>(
    projects: T[]
  ): T[] {
    if (this.user.role === 'admin') {
      return projects
    }

    return projects.filter((project) => {
      // 所有者
      if (project.ownerId === this.user.id) return true
      // 部门匹配或全局项目
      if (
        project.department === this.user.department ||
        project.department === null
      ) {
        return true
      }
      return false
    })
  }

  /**
   * 过滤文档列表
   */
  filterDocuments<T extends {
    creatorId?: string
    projectId?: string
  }>(documents: T[], accessibleProjectIds: string[] = []): T[] {
    if (this.user.role === 'admin') {
      return documents
    }

    return documents.filter((doc) => {
      // 作者可以看自己创建的
      if (doc.creatorId === this.user.id) return true
      // 检查项目访问权限
      if (doc.projectId && accessibleProjectIds.includes(doc.projectId)) {
        return true
      }
      return false
    })
  }

  /**
   * 过滤用户列表
   */
  filterUsers<T extends { id: string }>(users: T[]): T[] {
    if (this.user.role === 'admin') {
      return users
    }

    // 普通用户只能看到自己
    return users.filter((u) => u.id === this.user.id)
  }
}

/**
 * 创建权限查询辅助
 */
export function createPermissionQuery(user: User): PermissionQuery {
  return new PermissionQuery(user)
}

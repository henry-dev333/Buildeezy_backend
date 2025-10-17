import { EntityManager } from 'typeorm';
import { Category, CATEGORY_STATUS } from '../../database/entity/Categories';

export function selectCategory({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return entityManager
    .createQueryBuilder(Category, 'category');
}

export function findCategoryById({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (categoryId: number) => {
    const category = selectCategory({ entityManager }).where('category.id = :categoryId', {
      categoryId,
    });

    return await category.getOneOrFail();
  };
}

export function findAllCategories({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    page = 1,
    pageSize = 10,
    type,
    status,
    search,
  }: {
    page?: number;
    pageSize?: number;
    type?: string;
    status?: CATEGORY_STATUS;
    search?: string;
  }) => {
    const categoryQuery = selectCategory({ entityManager });

    // Apply filters
    if (type) {
      categoryQuery.andWhere('category.type = :type', { type });
    }

    if (status !== undefined) {
      categoryQuery.andWhere('category.status = :status', { status });
    }

    if (search) {
      categoryQuery.andWhere('category.name ILIKE :search', { 
        search: `%${search}%` 
      });
    }

    // Pagination
    const offset = (page - 1) * pageSize;
    categoryQuery
      .orderBy('category.createdAt', 'DESC')
      .skip(offset)
      .take(pageSize);

    const [categories, total] = await categoryQuery.getManyAndCount();

    return {
      categories,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  };
}

export function createCategory({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    name,
    type,
  }: {
    name: string;
    type: string;
  }) => {
    // Check if category with same name and type already exists
    const existingCategory = await entityManager
      .createQueryBuilder(Category, 'category')
      .where('category.name = :name', { name })
      .andWhere('category.type = :type', { type })
      .getOne();

    if (existingCategory) {
      throw new Error('Category with this name and type already exists');
    }

    const category = entityManager.create(Category, {
      name,
      type,
      status: CATEGORY_STATUS.ACTIVE,
    });

    return await entityManager.save(category);
  };
}

export function updateCategory({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async ({
    categoryId,
    name,
    type,
    status,
  }: {
    categoryId: number;
    name?: string;
    type?: string;
    status?: CATEGORY_STATUS;
  }) => {
    const category = await findCategoryById({ entityManager })(categoryId);

    if (name !== undefined) {
      // Check if another category with same name and type exists
      const existingCategory = await entityManager
        .createQueryBuilder(Category, 'category')
        .where('category.name = :name', { name })
        .andWhere('category.type = :type', { type: type || category.type })
        .andWhere('category.id != :categoryId', { categoryId })
        .getOne();

      if (existingCategory) {
        throw new Error('Category with this name and type already exists');
      }
      
      category.name = name;
    }

    if (type !== undefined) {
      category.type = type;
    }

    if (status !== undefined) {
      category.status = status;
    }

    return await entityManager.save(category);
  };
}

export function deleteCategory({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (categoryId: number) => {
    const category = await findCategoryById({ entityManager })(categoryId);
    return await entityManager.remove(category);
  };
}

export function toggleCategoryStatus({
  entityManager,
}: {
  entityManager: EntityManager
}) {
  return async (categoryId: number) => {
    const category = await findCategoryById({ entityManager })(categoryId);
    
    category.status = category.status === CATEGORY_STATUS.ACTIVE 
      ? CATEGORY_STATUS.INACTIVE 
      : CATEGORY_STATUS.ACTIVE;

    return await entityManager.save(category);
  };
}
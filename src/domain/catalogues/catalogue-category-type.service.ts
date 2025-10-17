import { EntityManager } from "typeorm";
import { CatalogueCategory } from "../../database/entity/CatalogueCategory";
import { CatalogueType } from "../../database/entity/CatalogueType";
import {
  CatalogueCategoryCreateDto,
  CatalogueCategoryUpdateDto,
  CatalogueTypeCreateDto,
  CatalogueTypeUpdateDto,
} from "./dto/catalogue.dto";
import { isAdmin } from "./catalogue-helpers";
import { buildContentUrl } from "../../routes/resources/urls";

class CatalogueCategoryTypeService {
  static async createCategory(
    createDto: CatalogueCategoryCreateDto,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const { title, image, isActive = true } = createDto;

    const category = new CatalogueCategory();
    category.title = title;
    category.image = image || null;
    category.isActive = isActive;

    await entityManager.save(CatalogueCategory, category);
    return category;
  }

  static async updateCategory(
    updateDto: CatalogueCategoryUpdateDto,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const { categoryId, title, image, isActive } = updateDto;

    const category = await entityManager.findOne(CatalogueCategory, {
      where: { id: categoryId },
    });
    if (!category) throw new Error("Category not found.");

    category.title = title;
    category.image = image || null;
    category.isActive = isActive ?? category.isActive;

    await entityManager.save(CatalogueCategory, category);
    return category;
  }

  static async deleteCategory(
    categoryId: number,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const category = await entityManager.findOne(CatalogueCategory, {
      where: { id: categoryId },
    });
    if (!category) throw new Error("Category not found.");

    await entityManager.remove(CatalogueCategory, category);
    return { message: "Category deleted successfully" };
  }

  static async createType(
    createDto: CatalogueTypeCreateDto,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const { categoryId, title, image, isActive = true } = createDto;

    const category = await entityManager.findOne(CatalogueCategory, {
      where: { id: categoryId },
    });
    if (!category) throw new Error("Category not found.");

    const type = new CatalogueType();
    type.categoryId = categoryId;
    type.title = title;
    type.image = image || null;
    type.isActive = isActive;

    await entityManager.save(CatalogueType, type);
    return type;
  }

  static async updateType(
    updateDto: CatalogueTypeUpdateDto,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const { typeId, categoryId, title, image, isActive } = updateDto;

    const type = await entityManager.findOne(CatalogueType, {
      where: { id: typeId },
    });
    if (!type) throw new Error("Type not found.");

    // Check if the category exists
    const category = await entityManager.findOne(CatalogueCategory, {
      where: { id: categoryId },
    });
    if (!category) throw new Error("Category not found.");

    type.categoryId = categoryId;
    type.title = title;
    type.image = image || null;
    type.isActive = isActive ?? type.isActive;

    await entityManager.save(CatalogueType, type);
    return type;
  }

  static async deleteType(
    typeId: number,
    entityManager: EntityManager,
    userId: number
  ) {
    await isAdmin(userId, entityManager);

    const type = await entityManager.findOne(CatalogueType, {
      where: { id: typeId },
    });
    if (!type) throw new Error("Type not found.");

    await entityManager.remove(CatalogueType, type);
    return { message: "Type deleted successfully" };
  }

  static async getAllCategory(
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string,
    categoryId?: number
  ) {
    const query = entityManager
      .createQueryBuilder(CatalogueCategory, "category")
      .where("category.isActive = :isActive", { isActive: true })
      .orderBy("category.title", "ASC");

    if (categoryId) {
      query.andWhere("category.id = :categoryId", { categoryId });
    }

    if (filter) {
      query.andWhere("category.title LIKE :filter", { filter: `%${filter}%` });
    }

    const [categories, total] = await query
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    const totalPages = Math.ceil(total / pageSize); // Calculate total pages

    return {
      data: categories.map((category) => ({
        ...category,
        image: category.image,
      })),
      total: total,
      totalPages,
      currentPage: page,
    };
  }

  static async getAllType(
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string,
    categoryId?: number
  ) {
    const query = entityManager
      .createQueryBuilder(CatalogueType, "type")
      .leftJoinAndSelect("type.category", "category")
      .where("type.isActive = :isActive", { isActive: true })
      .orderBy("type.id", "DESC");

    if (filter) {
      query.andWhere("type.title LIKE :filter", { filter: `%${filter}%` });
    }
    if (categoryId) {
      query.andWhere("type.categoryId = :categoryId", { categoryId });
    }

    const [types, total] = await query
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    const totalPages = Math.ceil(total / pageSize); // Calculate total pages

    return {
      data: types.map((type) => ({
        ...type,
        image: type.image,
      })),
      total: total,
      totalPages,
      currentPage: page,
    };
  }

  static async getCategories(entityManager: EntityManager) {
    const categories = await entityManager.find(CatalogueCategory, {
      where: { isActive: true },
    });
    return categories;
  }

  static async getTypeByCategory(
    categoryId: number,
    entityManager: EntityManager
  ) {
    const types = await entityManager.find(CatalogueType, {
      where: { categoryId, isActive: true },
    });
    return types;
  }

  static async getTypes(entityManager: EntityManager) {
    const types = await entityManager.find(CatalogueType, {
      where: { isActive: true },
    });
    return types;
  }
}

export default CatalogueCategoryTypeService;

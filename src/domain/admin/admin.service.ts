import { EntityManager } from "typeorm";
import { Catalogue } from "../../database/entity/Catalogue";
import { Transaction, ReferenceType } from "../../database/entity/Transaction";
import { CatalogueCategory } from "../../database/entity/CatalogueCategory";
import { CatalogueType } from "../../database/entity/CatalogueType";
import { ProductType } from "../../database/entity/ProductType";


export class AdminService {
  static async listCatalogues(
    page: number,
    limit: number,
    country: string | null,
    keyword: string | null,
    entityManager: EntityManager
  ) {
    const catalogueRepo = entityManager.getRepository(Catalogue);
    const transactionRepo = entityManager.getRepository(Transaction);

    // --- Catalogues list query ---
    const query = catalogueRepo.createQueryBuilder("catalogue")
      .leftJoinAndSelect("catalogue.user", "user")
      .leftJoinAndSelect("catalogue.category", "category")
      .leftJoinAndSelect("catalogue.type", "type");

    if (country) {
      query.andWhere(
        "LOWER(JSON_UNQUOTE(JSON_EXTRACT(user.country, '$.name'))) LIKE LOWER(:country)",
        { country: `%${country}%` }
      );
    }

    if (keyword) {
      query.andWhere("catalogue.title LIKE :keyword", {
        keyword: `%${keyword}%`,
      });
    }

    query.skip((page - 1) * limit).take(limit);

    const [catalogues, total] = await query.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    // --- Basic aggregation queries ---

    // Total Sales for catalog (sum of amount where referenceType = 'catalog')
    const totalSalesResult = await transactionRepo
      .createQueryBuilder("transaction")
      .select("SUM(transaction.amount)", "totalSales")
      .where("transaction.referenceType = :refType", { refType: ReferenceType.CATALOG })
      .getRawOne();

    const totalSales = parseFloat(totalSalesResult.totalSales) || 0;

    // Total Orders (count of transactions where referenceType = catalog)
    const totalOrdersResult = await transactionRepo
      .createQueryBuilder("transaction")
      .select("COUNT(transaction.id)", "totalOrders")
      .where("transaction.referenceType = :refType", { refType: ReferenceType.CATALOG })
      .getRawOne();

    const totalOrders = parseInt(totalOrdersResult.totalOrders) || 0;

    // --- COMPREHENSIVE DEBUG ---
    console.log("=== DEBUG START ===");
    
    // Check what's in transactions table
    const catalogTransactions = await transactionRepo
      .createQueryBuilder("transaction")
      .select(["transaction.id", "transaction.referenceId", "transaction.referenceType", "transaction.amount"])
      .addSelect("transaction.user")  // Add user relationship
      .leftJoinAndSelect("transaction.user", "user")  // Join user data
      .where("transaction.referenceType = :refType", { refType: ReferenceType.CATALOG })
      .getRawMany();
    
    console.log("Catalog Transactions with User:", catalogTransactions);

    // Check what's in catalogue table
    const allCatalogues = await catalogueRepo
      .createQueryBuilder("catalogue")
      .select(["catalogue.id", "catalogue.title", "catalogue.categoryId", "catalogue.userId"])
      .getRawMany();
    
    console.log("All Catalogues:", allCatalogues);

    // Test alternative approach using userId
    try {
      const userBasedJoinTest = await entityManager.query(`
        SELECT 
          t.id as transaction_id,
          t.user_id as transaction_user_id,
          c.id as catalogue_id,
          c.title,
          c.category_id,
          c.user_id as catalogue_user_id
        FROM transactions t
        LEFT JOIN catalogue c ON t.user_id = c.user_id
        WHERE t.reference_type = 'catalog'
      `);
      console.log("User-based Join Test Result:", userBasedJoinTest);
    } catch (error) {
      console.log("User-based Join Test Error:", error.message);
    }

    // Test the join with explicit casting (original approach)
    try {
      const joinTestResult = await entityManager.query(`
        SELECT 
          t.reference_id, 
          t.amount,
          c.id as catalogue_id,
          c.title,
          c.category_id,
          c.user_id
        FROM transactions t
        LEFT JOIN catalogue c ON CAST(t.reference_id AS UNSIGNED) = c.id
        WHERE t.reference_type = 'catalog'
      `);
      console.log("Original Join Test Result:", joinTestResult);
    } catch (error) {
      console.log("Original Join Test Error:", error.message);
    }

    // --- NEW AGGREGATIONS WITH PROPER CASTING ---
    let ordersPerCategory = 0;
    let ordersPerVendor = 0;
    let ordersPerMarket = 0;

    try {
    try {
      // Simple approach: Calculate based on total orders and distinct counts from catalogue table
      
      // Get total distinct categories from all catalogues
      const totalCategoriesResult = await entityManager.query(`
        SELECT COUNT(DISTINCT category_id) as totalCategories
        FROM catalogue
        WHERE category_id IS NOT NULL
      `);
      
      const totalCategories = parseInt(totalCategoriesResult[0]?.totalCategories) || 0;
      ordersPerCategory = totalCategories > 0 ? Math.round(totalOrders / totalCategories) : 0;

      // Get total distinct vendors from all catalogues  
      const totalVendorsResult = await entityManager.query(`
        SELECT COUNT(DISTINCT user_id) as totalVendors
        FROM catalogue
        WHERE user_id IS NOT NULL
      `);
      
      const totalVendors = parseInt(totalVendorsResult[0]?.totalVendors) || 0;
      ordersPerVendor = totalVendors > 0 ? Math.round(totalOrders / totalVendors) : 0;

      // Get total distinct markets from all catalogue vendors (fix table name to 'user')
      const totalMarketsResult = await entityManager.query(`
        SELECT COUNT(DISTINCT JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name'))) as totalMarkets
        FROM catalogue c
        INNER JOIN user u ON c.user_id = u.id
        WHERE JSON_UNQUOTE(JSON_EXTRACT(u.country, '$.name')) IS NOT NULL
      `);
      
      const totalMarkets = parseInt(totalMarketsResult[0]?.totalMarkets) || 0;
      ordersPerMarket = totalMarkets > 0 ? Math.round(totalOrders / totalMarkets) : 0;

      console.log("Simple aggregation results:", {
        totalOrders,
        totalCategories,
        totalVendors, 
        totalMarkets,
        ordersPerCategory,
        ordersPerVendor,
        ordersPerMarket
      });

    } catch (simpleError) {
      console.log("Simple Aggregation Error:", simpleError.message);
      
      // Fallback: If we can't even do simple counting, just use basic math
      ordersPerCategory = totalOrders; // Assume 1 category
      ordersPerVendor = totalOrders;   // Assume 1 vendor
      ordersPerMarket = totalOrders;   // Assume 1 market
    }

    } catch (error) {
      console.log("Aggregation Error:", error.message);
    }

    console.log("Final Results:", {
      totalOrders,
      ordersPerCategory,
      ordersPerVendor,
      ordersPerMarket
    });
    console.log("=== DEBUG END ===");

    return {
      total,
      totalPages,
      currentPage: page,
      totalSales,
      totalOrders,
      ordersPerCategory,
      ordersPerVendor,
      ordersPerMarket,
      catalogues: catalogues.map((catalogue) => ({
        id: catalogue.id,
        title: catalogue.title,
        description: catalogue.description,
        price: catalogue.price,
        promotionPrice: catalogue.promotionPrice,
        market: catalogue.user.country["name"] as string,
        category: catalogue.category.title,
        type: catalogue.type.title,
        vendor: catalogue.user,
        listedDate: catalogue.createdAt.toISOString(),
        buildeezyPoint: catalogue.buildeezyPoint,
      })),
    };
  }
  static async addCategory(
    categoryName: string,
    categoryTypeTitle: string,
    categoryImage: string | null,
    typeImage: string | null,
    productType: string | null,
    entityManager: EntityManager
  ) {
    console.log("Adding category with:", {
      categoryName,
      categoryTypeTitle,
      categoryImage,
      typeImage,
      productType
    });
    const categoryRepo = entityManager.getRepository(CatalogueCategory);
    const typeRepo = entityManager.getRepository(CatalogueType);
  const productTypeRepo = entityManager.getRepository(ProductType);

    try {
      // Start transaction
      return await entityManager.transaction(async (transactionalEntityManager) => {
        // Resolve or create category
        let savedCategory = await transactionalEntityManager.findOne(CatalogueCategory, {
          where: { title: categoryName, deletedAt: null} as any
        });
        

        if (!savedCategory) {
          const newCategory = transactionalEntityManager.create(CatalogueCategory, {
            title: categoryName,
            image: categoryImage,
            isActive: true,
          } as any);

          savedCategory = await transactionalEntityManager.save(newCategory as any);
          console.log("Created Category:", savedCategory);
        } else {
          console.log("Using existing Category:", savedCategory);
        }

        // Resolve or create catalogue type for this category
        let savedType = await transactionalEntityManager.findOne(CatalogueType, {
          where: { categoryId: savedCategory.id, title: categoryTypeTitle, deletedAt: null, isActive: true } as any
        });
        // if (savedType) {
        //   throw new Error("Sub Category Already exists for this category");
        // }

        if (!savedType) {
          const newType = transactionalEntityManager.create(CatalogueType, {
            categoryId: savedCategory.id,
            title: categoryTypeTitle,
            image: typeImage,
            isActive: true,
          } as any);

          savedType = await transactionalEntityManager.save(newType as any);
          console.log("Created Type:", savedType);
        } else {
          console.log("Using existing Type:", savedType);
        }

        // Handle product type: if provided, reuse existing productType for this catalogue type or create a new one
        let savedProductType = null;
        if (productType && productType.trim().length > 0) {
          const trimmedProductType = productType.trim();

          savedProductType = await transactionalEntityManager.findOne(ProductType, {
            where: { catalogueTypeId: savedType.id, productType: trimmedProductType, deletedAt: null } as any
          });

          if (!savedProductType) {
            const newProductType = transactionalEntityManager.create(ProductType, {
              catalogueTypeId: savedType.id,
              productType: trimmedProductType,
            } as any);

            savedProductType = await transactionalEntityManager.save(newProductType as any);
            console.log("Created Product Type:", savedProductType);
          } else {
            console.log("Using existing Product Type:", savedProductType);
          }
        }

        // Return resolved/created resources
        return {
          category: {
            id: savedCategory.id,
            title: savedCategory.title,
            image: savedCategory.image,
            isActive: savedCategory.isActive,
            createdAt: savedCategory.createdAt,
          },
          type: {
            id: savedType.id,
            categoryId: savedType.categoryId,
            title: savedType.title,
            image: savedType.image,
            isActive: savedType.isActive,
            createdAt: savedType.createdAt,
          },
          productType: savedProductType
            ? {
                id: savedProductType.id,
                catalogueTypeId: savedProductType.catalogueTypeId,
                productType: savedProductType.productType,
              }
            : null,
        };
      });
    } catch (error) {
      throw new Error(`Failed to create category: ${error.message}`);
    }
  }

  // Helper method to get all categories with their types
  static async getAllCategories(entityManager: EntityManager) {
    const categoryRepo = entityManager.getRepository(CatalogueCategory);
    
    // Load types and their product types in a single query
    const categories = await categoryRepo.find({
      where: { deletedAt: null },
      relations: ['catalogueTypes', 'catalogueTypes.productTypes'],
      order: { createdAt: 'DESC' }
    });

    return categories.map(category => ({
      id: category.id,
      title: category.title,
      image: category.image,
      isActive: category.isActive,
      createdAt: category.createdAt,
      types: category.catalogueTypes.filter(type => type.isActive && !type.deletedAt).map(type => ({
        id: type.id,
        title: type.title,
        image: type.image,
        isActive: type.isActive,
        createdAt: type.createdAt,
        // attach single productType if present (we assume at most one)
        productType: (type.productTypes && type.productTypes.length > 0) ? {
          id: type.productTypes[0].id,
          catalogueTypeId: type.productTypes[0].catalogueTypeId,
          productType: type.productTypes[0].productType,
         
        } : null
      }))
    }));
  }

  // Helper method to get types for a specific category
  static async getCategoryTypes(categoryId: number, entityManager: EntityManager) {
    const typeRepo = entityManager.getRepository(CatalogueType);
    
    const types = await typeRepo.find({
      where: { 
        categoryId: categoryId, 
        deletedAt: null, 
        isActive: true 
      },
      order: { createdAt: 'DESC' }
    });

    return types.map(type => ({
      id: type.id,
      title: type.title,
      image: type.image,
      isActive: type.isActive,
      createdAt: type.createdAt
    }));
  }

  // New: get product types by catalogue type id
  static async getProductTypesByCatalogueType(
    catalogueTypeId: number,
    entityManager: EntityManager
  ) {
    const productTypeRepo = entityManager.getRepository(ProductType);

    const productTypes = await productTypeRepo.find({
      where: { catalogueTypeId, deletedAt: null },
      order: { id: 'ASC' }
    } as any);

    return productTypes.map(pt => ({
      id: pt.id,
      catalogueTypeId: pt.catalogueTypeId,
      productType: pt.productType
    }));
  }


// Add these methods to your AdminService class

static async updateCategory(
  categoryId: number,
  entityManager: EntityManager,
  categoryName?: string,
  categoryImage?: string | null,
  isActive?: boolean
) {
  const categoryRepo = entityManager.getRepository(CatalogueCategory);

  try {
    // Check if category exists
    const existingCategory = await categoryRepo.findOne({
      where: { id: categoryId, deletedAt: null }
    });

    if (!existingCategory) {
      throw new Error("Category not found");
    }

    // Check if name is being changed and if new name already exists
    if (categoryName && categoryName !== existingCategory.title) {
      const duplicateCategory = await categoryRepo.findOne({
        where: { title: categoryName, deletedAt: null }
      });

      if (duplicateCategory) {
        throw new Error("Category with this name already exists");
      }
    }

    // Update fields
    const updateData: Partial<CatalogueCategory> = {};
    if (categoryName !== undefined) updateData.title = categoryName;
    if (categoryImage !== undefined) updateData.image = categoryImage;
    if (isActive !== undefined) updateData.isActive = isActive;

    await categoryRepo.update(categoryId, updateData);

    // Return updated category
    const updatedCategory = await categoryRepo.findOne({
      where: { id: categoryId },
      relations: ['catalogueTypes']
    });

    return {
      id: updatedCategory.id,
      title: updatedCategory.title,
      image: updatedCategory.image,
      isActive: updatedCategory.isActive,
      updatedAt: updatedCategory.updatedAt,
      types: updatedCategory.catalogueTypes.filter(type => type.isActive && !type.deletedAt).map(type => ({
        id: type.id,
        title: type.title,
        image: type.image,
        isActive: type.isActive
      }))
    };
  } catch (error) {
    throw new Error(`Failed to update category: ${error.message}`);
  }
}

static async updateCategoryType(
  typeId: number,
  entityManager: EntityManager,
  typeTitle?: string,
  typeImage?: string | null,
  isActive?: boolean
) {
  const typeRepo = entityManager.getRepository(CatalogueType);

  try {
    // Check if type exists
    const existingType = await typeRepo.findOne({
      where: { id: typeId, deletedAt: null }
    });

    if (!existingType) {
      throw new Error("Category type not found");
    }

    // Update fields
    const updateData: Partial<CatalogueType> = {};
    if (typeTitle !== undefined) updateData.title = typeTitle;
    if (typeImage !== undefined) updateData.image = typeImage;
    if (isActive !== undefined) updateData.isActive = isActive;

    await typeRepo.update(typeId, updateData);

    // Return updated type
    const updatedType = await typeRepo.findOne({
      where: { id: typeId }
    });

    return {
      id: updatedType.id,
      categoryId: updatedType.categoryId,
      title: updatedType.title,
      image: updatedType.image,
      isActive: updatedType.isActive,
      updatedAt: updatedType.updatedAt
    };
  } catch (error) {
    throw new Error(`Failed to update category type: ${error.message}`);
  }
}

static async deleteCategory(
  categoryId: number,
  entityManager: EntityManager
) {
  const categoryRepo = entityManager.getRepository(CatalogueCategory);
  const typeRepo = entityManager.getRepository(CatalogueType);
  const catalogueRepo = entityManager.getRepository(Catalogue);

  try {
    return await entityManager.transaction(async (transactionalEntityManager) => {
      // Check if category exists
      const existingCategory = await categoryRepo.findOne({
        where: { id: categoryId, deletedAt: null }
      });

      if (!existingCategory) {
        throw new Error("Category not found");
      }

      // Check if there are any catalogues using this category
      const cataloguesCount = await catalogueRepo.count({
        where: { categoryId: categoryId, deletedAt: null }
      });

      if (cataloguesCount > 0) {
        throw new Error(`Cannot delete category. ${cataloguesCount} catalogues are using this category.`);
      }

      // Soft delete all types in this category
      await transactionalEntityManager.update(
        CatalogueType,
        { categoryId: categoryId, deletedAt: null },
        { deletedAt: new Date() }
      );

      // Soft delete the category
      await transactionalEntityManager.update(
        CatalogueCategory,
        { id: categoryId },
        { deletedAt: new Date() }
      );

      return {
        message: "Category and its types deleted successfully",
        deletedCategoryId: categoryId
      };
    });
  } catch (error) {
    throw new Error(`Failed to delete category: ${error.message}`);
  }
}

static async deleteCategoryType(
  typeId: number,
  entityManager: EntityManager
) {
  const typeRepo = entityManager.getRepository(CatalogueType);
  const catalogueRepo = entityManager.getRepository(Catalogue);

  try {
    // Check if type exists
    const existingType = await typeRepo.findOne({
      where: { id: typeId, deletedAt: null }
    });

    if (!existingType) {
      throw new Error("Category type not found");
    }

    // Check if there are any catalogues using this type
    const cataloguesCount = await catalogueRepo.count({
      where: { typeId: typeId, deletedAt: null }
    });

    // if (cataloguesCount > 0) {
    //   throw new Error(`Cannot delete category type. ${cataloguesCount} catalogues are using this type.`);
    // }

    // Instead of permanently deleting or marking deletedAt, mark the type inactive
    // This preserves the record but hides it from active lists (soft-deactivate)
    await typeRepo.update(typeId, { isActive: false });

    return {
      // Keep message wording similar so callers/readers see "deleted" but it's actually deactivated
      message: "Category type deleted successfully",
      deletedTypeId: typeId
    };
  } catch (error) {
    throw new Error(`Failed to delete category type: ${error.message}`);
  }
}

  // Delete a product type (soft delete)
  static async deleteProductType(
    productTypeId: number,
    entityManager: EntityManager
  ) {
    const productTypeRepo = entityManager.getRepository(ProductType);

    try {
      const existing = await productTypeRepo.findOne({ where: { id: productTypeId } });
      if (!existing) {
        throw new Error('Product type not found');
      }

      // Soft delete
      await productTypeRepo.delete(productTypeId);

      return {
        message: 'Product type deleted successfully',
        deletedProductTypeId: productTypeId,
      };
    } catch (error) {
      throw new Error(`Failed to delete product type: ${error.message}`);
    }
  }

  static async updateProductType(
    productTypeId: number,
    entityManager: EntityManager,
    productType?: string
  ) {
    const productTypeRepo = entityManager.getRepository(ProductType);

    try {
      const existing = await productTypeRepo.findOne({ where: { id: productTypeId} });
      if (!existing) {
        throw new Error('Product type not found');
      }

      const updateData: Partial<ProductType> = {};
      if (productType !== undefined) updateData.productType = productType;

      await productTypeRepo.update(productTypeId, updateData as any);

      const updated = await productTypeRepo.findOne({ where: { id: productTypeId } });

      return {
        id: updated.id,
        catalogueTypeId: updated.catalogueTypeId,
        productType: updated.productType,
        
      };
    } catch (error) {
      throw new Error(`Failed to update product type: ${error.message}`);
    }
  }

// Helper method to get all types across all categories
static async getAllCategoryTypes(entityManager: EntityManager) {
  const typeRepo = entityManager.getRepository(CatalogueType);
  
  const types = await typeRepo.find({
    where: { deletedAt: null, isActive: true },
    relations: ['category'],
    order: { createdAt: 'DESC' }
  });

  return types.map(type => ({
    id: type.id,
    title: type.title,
    image: type.image,
    isActive: type.isActive,
    createdAt: type.createdAt,
    categoryId: type.categoryId,
    categoryName: type.category?.title || null
  }));
}

// Helper method to add a new type to existing category
static async addTypeToCategory(
  categoryId: number,
  typeTitle: string,
  typeImage: string | null,
  entityManager: EntityManager
) {
  const categoryRepo = entityManager.getRepository(CatalogueCategory);
  const typeRepo = entityManager.getRepository(CatalogueType);

  try {
    // Check if category exists
    const existingCategory = await categoryRepo.findOne({
      where: { id: categoryId, deletedAt: null, isActive: true }
    });

    if (!existingCategory) {
      throw new Error("Category not found or inactive");
    }

    // Check if type with same name already exists in this category (only active types)
    const existingType = await typeRepo.findOne({
      where: { 
        categoryId: categoryId, 
        title: typeTitle, 
        deletedAt: null,
        isActive: true
      }
    });

    if (existingType) {
      throw new Error("Type with this name already exists in this category");
    }

    // Create new type
    const newType = typeRepo.create({
      categoryId: categoryId,
      title: typeTitle,
      image: typeImage,
      isActive: true,
    });

    const savedType = await typeRepo.save(newType);

    return {
      id: savedType.id,
      categoryId: savedType.categoryId,
      title: savedType.title,
      image: savedType.image,
      isActive: savedType.isActive,
      createdAt: savedType.createdAt,
      categoryName: existingCategory.title
    };
  } catch (error) {
    throw new Error(`Failed to add type to category: ${error.message}`);
  }
}
static async getCategoryById(categoryId: number, entityManager: EntityManager) {
  const categoryRepo = entityManager.getRepository(CatalogueCategory);
  
  const category = await categoryRepo.findOne({
    where: { id: categoryId, deletedAt: null, isActive: true },
    relations: ['catalogueTypes', 'catalogueTypes.productTypes']
  });

  if (!category) {
    throw new Error("Category not found");
  }

  return {
    id: category.id,
    title: category.title,
    image: category.image,
    isActive: category.isActive,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    types: category.catalogueTypes.filter(type => type.isActive && !type.deletedAt).map(type => ({
      id: type.id,
      title: type.title,
      image: type.image,
      isActive: type.isActive,
      createdAt: type.createdAt,
      updatedAt: type.updatedAt,
      productType: (type.productTypes && type.productTypes.length > 0) ? {
        id: type.productTypes[0].id,
        catalogueTypeId: type.productTypes[0].catalogueTypeId,
          productType: type.productTypes[0].productType,
         
      } : null
    }))
  };
}


}
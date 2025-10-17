import { EntityManager } from "typeorm";
import { AdminService } from "../../domain/admin/admin.service";
import { AppFastifyInstance } from "../../openapi";

// Schemas
const listCataloguesSchema = () => ({
  querystring: {
    type: "object",
    properties: {
      page: { type: "string" },
      limit: { type: "string" },
      country: { type: "string" },
      keyword: { type: "string" },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: "object",
      properties: {
        total: { type: "number" },
        totalPages: { type: "number" },
        currentPage: { type: "number" },
        totalSales: { type: "number" },
        totalOrders: { type: "number" },
        ordersPerCategory: { type: "number" },
        ordersPerVendor: { type: "number" },
        ordersPerMarket: { type: "number" },
        catalogues: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "number" },
              title: { type: "string" },
              description: { type: "string" },
              price: { type: "number" },
              promotionPrice: { type: "number" },
              market: { type: "string" },
              category: { type: "string" },
              type: { type: "string" },
              vendor: { type: "object" },
              listedDate: { type: "string" },
              buildeezyPoint: { type: "number" },
            },
          },
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
});

const addCategorySchema = () => ({
  body: {
    type: "object",
    properties: {
      categoryName: {
        type: "string",
        minLength: 1,
        maxLength: 255,
        description: "Name of the category",
      },
      categoryType: {
        type: "string",
        minLength: 1,
        maxLength: 255,
        description: "Type/subtype for the category",
      },
      categoryImage: {
        type: "string",
        nullable: true,
        description: "Image URL for the category",
      },
      typeImage: {
        type: "string",
        nullable: true,
        description: "Image URL for the category type",
      },
      productType: { type: "string", nullable: true, maxLength: 100 },
    },
    required: ["categoryName", "categoryType"],
    additionalProperties: false,
  },
  response: {
    201: {
      type: "object",
      properties: {
        message: { type: "string" },
        data: {
          type: "object",
          properties: {
            category: {
              type: "object",
              properties: {
                id: { type: "number" },
                title: { type: "string" },
                image: { type: "string", nullable: true },
                isActive: { type: "boolean" },
                createdAt: { type: "string" },
              },
            },
            type: {
              type: "object",
              properties: {
                id: { type: "number" },
                categoryId: { type: "number" },
                title: { type: "string" },
                image: { type: "string", nullable: true },
                isActive: { type: "boolean" },
                createdAt: { type: "string" },
              },
            },
            productType: {
              type: ["object", "null"],
              properties: {
                id: { type: "number" },
                catalogueTypeId: { type: "number" },
                productType: { type: "string" },
                createdAt: { type: "string" },
              },
            },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
        message: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
        message: { type: "string" },
      },
    },
  },
});

export { registerAdminCoreController };

function registerAdminCoreController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    // Existing catalogues list endpoint
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogues",
      schema: listCataloguesSchema(),
      handler: async (req, reply) => {
        try {
          const query = req.query as {
            page?: string;
            limit?: string;
            country?: string;
            keyword?: string;
          };

          const page = parseInt(query.page || "1") || 1;
          const limit = parseInt(query.limit || "20") || 20;
          const country = query.country || null;
          const keyword = query.keyword || null;

          const result = await AdminService.listCatalogues(
            page,
            limit,
            country,
            keyword,
            entityManager
          );

          return (reply as any).status(200).send({
            data: result,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error fetching catalogues",
            message: err.message,
          });
        }
      },
    });

    // Create new category endpoint
    app.typedRoute({
      method: "POST",
      url: "/admin/catalogue/category/create",
      schema: addCategorySchema(),
      handler: async (req, reply) => {
        try {
          const body = req.body as {
            categoryName: string;
            categoryType: string;
            categoryImage?: string;
            typeImage?: string;
          };

          const { categoryName, categoryType, categoryImage, typeImage } = body;
          const productType = (body as any).productType || null;

          if (!categoryName || !categoryType) {
            return (reply as any).status(400).send({
              error: "Missing required fields",
              message: "Category name and category type are required",
            });
          }

          const result = await AdminService.addCategory(
            categoryName,
            categoryType,
            categoryImage || null,
            typeImage || null,
            productType,
            entityManager
          );

          return (reply as any).status(201).send({
            message: "Category created successfully",
            data: result,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error creating category",
            message: err.message,
          });
        }
      },
    });

    // Get all categories with their types
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogue/category/list",
      schema: {
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "number" },
                    title: { type: "string" },
                    image: { type: "string", nullable: true },
                    isActive: { type: "boolean" },
                    createdAt: { type: "string" },
                    types: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "number" },
                          title: { type: "string" },
                          image: { type: "string", nullable: true },
                          isActive: { type: "boolean" },
                          createdAt: { type: "string" },
                          productType: {
                            type: ["object", "null"],
                            properties: {
                              id: { type: "number" },
                              catalogueTypeId: { type: "number" },
                              productType: { type: "string" },
                              createdAt: { type: "string" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      handler: async (req, reply) => {
        try {
          const categories = await AdminService.getAllCategories(entityManager);

          return (reply as any).status(200).send({
            message: "Categories retrieved successfully",
            data: categories,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error fetching categories",
            message: err.message,
          });
        }
      },
    });

    // Get types for a specific category
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogue/category/:categoryId/types",
      schema: {
        params: {
          type: "object",
          properties: {
            categoryId: { type: "number" },
          },
          required: ["categoryId"],
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { categoryId: number };
          const { categoryId } = params;

          const types = await AdminService.getCategoryTypes(
            categoryId,
            entityManager
          );

          return (reply as any).status(200).send({
            message: "Category types retrieved successfully",
            data: types,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error fetching category types",
            message: err.message,
          });
        }
      },
    });
    
    // Get product types for a specific catalogue type
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogue/type/:typeId/product-types",
      schema: {
        params: {
          type: "object",
          properties: {
            typeId: { type: "number" },
          },
          required: ["typeId"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "number" },
                    catalogueTypeId: { type: "number" },
                    productType: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { typeId: number };
          const result = await AdminService.getProductTypesByCatalogueType(
            params.typeId,
            (req as any).entityManager
          );

          return (reply as any).status(200).send({
            message: "Product types fetched",
            data: result,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error fetching product types",
            message: err.message,
          });
        }
      },
    });

    // Create a new product type under a catalogue type
   
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogue/category/:categoryId",
      schema: {
        params: {
          type: "object",
          properties: {
            categoryId: { type: "number" },
          },
          required: ["categoryId"],
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { categoryId: number };
          const { categoryId } = params;

          const category = await AdminService.getCategoryById(
            categoryId,
            entityManager
          );

          return (reply as any).status(200).send({
            message: "Category retrieved successfully",
            data: category,
          });
        } catch (err) {
          return (reply as any).status(404).send({
            error: "Category not found",
            message: err.message,
          });
        }
      },
    });

    // Update category
    app.typedRoute({
      method: "PUT",
      url: "/admin/catalogue/category/:categoryId",
      schema: {
        params: {
          type: "object",
          properties: {
            categoryId: { type: "number" },
          },
          required: ["categoryId"],
        },
        body: {
          type: "object",
          properties: {
            categoryName: {
              type: "string",
              minLength: 1,
              maxLength: 255,
            },
            categoryImage: {
              type: "string",
              nullable: true,
            },
            isActive: {
              type: "boolean",
            },
          },
          additionalProperties: false,
        },
      },
      handler: async (req, reply) => {
        try {
          console.log("body", req.body);
          const params = req.params as { categoryId: number };
          const body = req.body as {
            categoryName?: string;
            categoryImage?: string | null;
            isActive?: boolean;
          };

          const { categoryId } = params;
          const { categoryName, categoryImage, isActive } = body;

          const result = await AdminService.updateCategory(
            categoryId,
            entityManager,
            categoryName,
            categoryImage,
            isActive
          );

          return (reply as any).status(200).send({
            message: "Category updated successfully",
            data: result,
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 500;
          return (reply as any).status(statusCode).send({
            error: "Error updating category",
            message: err.message,
          });
        }
      },
    });

    // Update category type
    app.typedRoute({
      method: "PUT",
      url: "/admin/catalogue/category/type/:typeId",
      schema: {
        params: {
          type: "object",
          properties: {
            typeId: { type: "number" },
          },
          required: ["typeId"],
        },
        body: {
          type: "object",
          properties: {
            typeTitle: {
              type: "string",
              minLength: 1,
              maxLength: 255,
            },
            typeImage: {
              type: "string",
              nullable: true,
            },
            isActive: {
              type: "boolean",
            },
          },
          additionalProperties: false,
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { typeId: number };
        
          const body = req.body as {
            typeTitle?: string;
            typeImage?: string | null;
            isActive?: boolean;
          };

          const { typeId } = params;
          const { typeTitle, typeImage, isActive } = body;

          const result = await AdminService.updateCategoryType(
            typeId,
            entityManager,
            typeTitle,
            typeImage,
            isActive
          );

          return (reply as any).status(200).send({
            message: "Category type updated successfully",
            data: result,
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 500;
          return (reply as any).status(statusCode).send({
            error: "Error updating category type",
            message: err.message,
          });
        }
      },
    });

    // Delete category
    app.typedRoute({
      method: "DELETE",
      url: "/admin/catalogue/category/:categoryId",
      schema: {
        params: {
          type: "object",
          properties: {
            categoryId: { type: "number" },
          },
          required: ["categoryId"],
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { categoryId: number };
          const { categoryId } = params;

          const result = await AdminService.deleteCategory(
            categoryId,
            entityManager
          );

          return (reply as any).status(200).send({
            message: result.message,
            data: { deletedCategoryId: result.deletedCategoryId },
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 400;
          return (reply as any).status(statusCode).send({
            error: "Error deleting category",
            message: err.message,
          });
        }
      },
    });

    // Delete category type
    app.typedRoute({
      method: "DELETE",
      url: "/admin/catalogue/category/type/:typeId",
      schema: {
        params: {
          type: "object",
          properties: {
            typeId: { type: "number" },
          },
          required: ["typeId"],
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { typeId: number };
          const { typeId } = params;

          const result = await AdminService.deleteCategoryType(
            typeId,
            entityManager
          );

          return (reply as any).status(200).send({
            message: result.message,
            data: { deletedTypeId: result.deletedTypeId },
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 400;
          return (reply as any).status(statusCode).send({
            error: "Error deleting category type",
            message: err.message,
          });
        }
      },
    });
    // Delete product type
    app.typedRoute({
      method: "DELETE",
      url: "/admin/catalogue/product-type/:productTypeId",
      schema: {
        params: {
          type: "object",
          properties: {
            productTypeId: { type: "number" },
          },
          required: ["productTypeId"],
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { productTypeId: number };
          const { productTypeId } = params;

          const result = await AdminService.deleteProductType(
            productTypeId,
            entityManager
          );

          return (reply as any).status(200).send({
            message: result.message,
            data: { deletedProductTypeId: result.deletedProductTypeId },
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 400;
          return (reply as any).status(statusCode).send({
            error: "Error deleting product type",
            message: err.message,
          });
        }
      },
    });

    // Update product type
    app.typedRoute({
      method: "PUT",
      url: "/admin/catalogue/product-type/:productTypeId",
      schema: {
        params: {
          type: "object",
          properties: {
            productTypeId: { type: "number" },
          },
          required: ["productTypeId"],
        },
        body: {
          type: "object",
          properties: {
            productType: { type: "string", minLength: 1 },
          },
          additionalProperties: false,
        },
      },
      handler: async (req, reply) => {
        try {
          const params = req.params as { productTypeId: number };
          const body = req.body as { productType?: string };
          const { productTypeId } = params;

          const result = await AdminService.updateProductType(
            productTypeId,
            entityManager,
            body.productType
          );

          return (reply as any).status(200).send({
            message: "Product type updated successfully",
            data: result,
          });
        } catch (err) {
          const statusCode = err.message.includes("not found") ? 404 : 400;
          return (reply as any).status(statusCode).send({
            error: "Error updating product type",
            message: err.message,
          });
        }
      },
    });
    // Get all category types across all categories
    app.typedRoute({
      method: "GET",
      url: "/admin/catalogue/category/types/all",
      schema: {
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "number" },
                    title: { type: "string" },
                    image: { type: "string", nullable: true },
                    isActive: { type: "boolean" },
                    createdAt: { type: "string" },
                    categoryId: { type: "number" },
                    categoryName: { type: "string", nullable: true },
                  },
                },
              },
            },
          },
        },
      },
      handler: async (req, reply) => {
        try {
          const types = await AdminService.getAllCategoryTypes(entityManager);

          return (reply as any).status(200).send({
            message: "All category types retrieved successfully",
            data: types,
          });
        } catch (err) {
          return (reply as any).status(500).send({
            error: "Error fetching category types",
            message: err.message,
          });
        }
      },
    });
  };
}

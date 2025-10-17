import { EntityManager } from "typeorm";
import { AppFastifyInstance, authorizedRoute } from "../../../openapi";
import { jsonApi } from "../../../utility/fastify-json-api-schema";
import { 
  findAllCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory, 
  findCategoryById 
} from "../../../domain/admin/categories";
import { CATEGORY_STATUS } from "../../../database/entity/Categories";

export function registerCategoryController(app: AppFastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {
    
    // Get all categories with filters and pagination
    app.typedRoute({
      method: "GET",
      url: "/admin/categories",
      schema: getCategoriesSchema(),
      handler: async (req, reply) => {
        try {
          const { 
            page = 1, 
            pageSize = 10, 
            type, 
            status, 
            search 
          } = req.query as {
            page?: number;
            pageSize?: number;
            type?: string;
            status?: CATEGORY_STATUS;
            search?: string;
          };

          const result = await findAllCategories({ entityManager })({
            page: Number(page),
            pageSize: Number(pageSize),
            type,
            status: status !== undefined ? Number(status) as CATEGORY_STATUS : undefined,
            search,
          });

          return reply.status(200).send({
            data: result.categories,
            meta: {
              total: result.total,
              page: result.page,
              pageSize: result.pageSize,
              totalPages: result.totalPages,
            },
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          return reply.status(500).send({
            error: "An error occurred while fetching categories.",
          });
        }
      },
    });

    // Create new category
    app.typedRoute({
      method: "POST",
      url: "/admin/categories",
      schema: createCategorySchema(),
      handler: async (req, reply) => {
        try {
          const { name, type } = req.body as {
            name: string;
            type: string;
          };

          const category = await createCategory({ entityManager })({
            name: name.trim(),
            type: type.trim(),
          });

          return reply.status(201).send({
            data: category,
            message: "Category created successfully",
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          
          if (error instanceof Error && error.message.includes('already exists')) {
            return reply.status(409).send({
              error: error.message,
            });
          }

          return reply.status(500).send({
            error: "An error occurred while creating category.",
          });
        }
      },
    });

    // Update category
    app.typedRoute({
      method: "PUT",
      url: "/admin/categories/:id",
      schema: updateCategorySchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };
          const { name, type, status } = req.body as {
            name?: string;
            type?: string;
            status?: CATEGORY_STATUS;
          };

          const categoryId = parseInt(id);
          if (isNaN(categoryId)) {
            return reply.status(400).send({
              error: "Invalid category ID",
            });
          }

          const category = await updateCategory({ entityManager })({
            categoryId,
            name: name?.trim(),
            type: type?.trim(),
            status,
          });

          return reply.status(200).send({
            data: category,
            message: "Category updated successfully",
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          
          if (error instanceof Error && error.message.includes('already exists')) {
            return reply.status(409).send({
              error: error.message,
            });
          }

          if (error instanceof Error && error.message.includes('not found')) {
            return reply.status(404).send({
              error: "Category not found",
            });
          }

          return reply.status(500).send({
            error: "An error occurred while updating category.",
          });
        }
      },
    });

    // Delete category
    app.typedRoute({
      method: "DELETE",
      url: "/admin/categories/:id",
      schema: deleteCategorySchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };

          const categoryId = parseInt(id);
          if (isNaN(categoryId)) {
            return reply.status(400).send({
              error: "Invalid category ID",
            });
          }

          await deleteCategory({ entityManager })(categoryId);

          return reply.status(200).send({
            message: "Category deleted successfully",
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          
          if (error instanceof Error && error.message.includes('not found')) {
            return reply.status(404).send({
              error: "Category not found",
            });
          }

          return reply.status(500).send({
            error: "An error occurred while deleting category.",
          });
        }
      },
    });

    // Get single category (for edit form)
    app.typedRoute({
      method: "GET",
      url: "/admin/categories/:id",
      schema: getCategorySchema(),
      handler: async (req, reply) => {
        try {
          const { id } = req.params as { id: string };

          const categoryId = parseInt(id);
          if (isNaN(categoryId)) {
            return reply.status(400).send({
              error: "Invalid category ID",
            });
          }

          const category = await findCategoryById({ entityManager })(categoryId);

          return reply.status(200).send({
            data: category,
          });
        } catch (error) {
          console.error("🚀 ~ handler: ~ error:", error);
          
          if (error instanceof Error && error.message.includes('not found')) {
            return reply.status(404).send({
              error: "Category not found",
            });
          }

          return reply.status(500).send({
            error: "An error occurred while fetching category.",
          });
        }
      },
    });
  };
}

// Schema definitions
function getCategoriesSchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get all categories with pagination and filters",
    summary: "Retrieve categories",
    tags: ["admin", "categories"],
    consumes: ["application/json"],
    produces: ["application/json"],
    querystring: jsonApi.object({
      properties: {
        page: {
          type: "number",
          minimum: 1,
          default: 1,
          description: "Page number",
        },
        pageSize: {
          type: "number",
          minimum: 1,
          maximum: 100,
          default: 10,
          description: "Number of items per page",
        },
        type: {
          type: "string",
          description: "Filter by category type (can be any string value)",
        },
        status: {
          type: "number",
          enum: Object.values(CATEGORY_STATUS),
          description: "Filter by category status",
        },
        search: {
          type: "string",
          description: "Search categories by name",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
            },
          },
          meta: {
            type: "object",
            properties: {
              total: { type: "number" },
              page: { type: "number" },
              pageSize: { type: "number" },
              totalPages: { type: "number" },
            },
          },
        },
        required: ["data", "meta"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function createCategorySchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Create a new category",
    summary: "Create category",
    tags: ["admin", "categories"],
    consumes: ["application/json"],
    produces: ["application/json"],
    body: jsonApi.object({
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 255,
          description: "Category name",
        },
        type: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Category type (can be any string value)",
        },
      },
      required: ["name", "type"],
    } as const),
    response: {
      201: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      409: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function updateCategorySchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Update a category",
    summary: "Update category",
    tags: ["admin", "categories"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        id: {
          type: "string",
          description: "Category ID",
        },
      },
      required: ["id"],
    } as const),
    body: jsonApi.object({
      properties: {
        name: {
          type: "string",
          minLength: 1,
          maxLength: 255,
          description: "Category name",
        },
        type: {
          type: "string",
          minLength: 1,
          maxLength: 100,
          description: "Category type (can be any string value)",
        },
        status: {
          type: "number",
          enum: Object.values(CATEGORY_STATUS),
          description: "Category status",
        },
      },
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
          message: { type: "string" },
        },
        required: ["data", "message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      409: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function deleteCategorySchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Delete a category",
    summary: "Delete category",
    tags: ["admin", "categories"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        id: {
          type: "string",
          description: "Category ID",
        },
      },
      required: ["id"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}

function getCategorySchema() {
  return {
    security: [{ bearerAuth: [] }],
    description: "Get a single category by ID",
    summary: "Get category",
    tags: ["admin", "categories"],
    consumes: ["application/json"],
    produces: ["application/json"],
    params: jsonApi.object({
      properties: {
        id: {
          type: "string",
          description: "Category ID",
        },
      },
      required: ["id"],
    } as const),
    response: {
      200: jsonApi.object({
        properties: {
          data: {
            type: "object",
            additionalProperties: true,
          },
        },
        required: ["data"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      401: authorizedRoute.unauthorizedResponse(),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
        },
        required: ["error"],
      } as const),
    } as const,
  };
}
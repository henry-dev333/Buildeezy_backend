import { json } from "node:stream/consumers";
import { jsonApi } from "../../../utility/fastify-json-api-schema";

export function createCatalogueSchema() {
  return {
    tags: ["catalogue"],
    description: "Create a new catalogue item.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        categoryId: { type: "integer" },
        typeId: { type: "integer" },
        title: { type: "string" },
        productName: { type: "string" },
        description: { type: "string" },
        price: { type: "number" },
        promotionPrice: { type: "number" },
        mediaKeys: { type: "array", items: { type: "string" } },
        productInformationFile: { type: "string", nullable: true },
      },
      required: [
        "categoryId",
        "typeId",
        "description",
        "price",
        "promotionPrice",
        "mediaKeys",
        "productName"
              ],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          catalogue: { type: "object" },
        },
        required: ["catalogue"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function updateCatalogueSchema() {
  return {
    tags: ["catalogue"],
    description: "Update an existing catalogue item.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        catalogueId: { type: "integer" },
        title: { type: "string" },
        description: { type: "string" },
        price: { type: "number" },
        promotionPrice: { type: "number" },
        productInformationFile: { type: "string", nullable: true },
        mediaKeys: { type: "array", items: { type: "string" } },
      },
      required: [
        "catalogueId",
        "title",
        "description",
        "price",
        "promotionPrice",
      ],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          catalogue: { type: "object" },
        },
        required: ["catalogue"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function deleteCatalogueSchema() {
  return {
    tags: ["catalogue"],
    description: "Delete a catalogue item.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        catalogueId: { type: "integer" },
      },
      required: ["catalogueId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          message: { type: "string" },
        },
        required: ["message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getAllByCategoryIdSchema() {
  return {
    tags: ["catalogue"],
    description: "Get all catalogues by category ID.",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        categoryId: { type: "integer" },
        page: { type: "integer", default: 1 },
        pageSize: { type: "integer", default: 10 },
        search: { type: "string", nullable: true },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "integer" },
          totalPages: { type: "integer" },
          currentPage: { type: "integer" },
          data: { type: "array", items: { type: "object" } },
        },
        required: ["total", "totalPages", "currentPage", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function 
getAllByTypeIdSchema() {
  return {
    tags: ["catalogue"],
    description: "Get all catalogues by type ID.",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        categoryId: { type: "integer" },
        page: { type: "integer", default: 1 },
        pageSize: { type: "integer", default: 10 },
        search: { type: "string", nullable: true },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "integer" },
          totalPages: { type: "integer" },
          currentPage: { type: "integer" },
          data: { type: "array", items: { type: "object" } },
        },
        required: ["total", "totalPages", "currentPage", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

  export function GetAllProductTypesByCatalogueTypeSchema() {
    return {
      tags: ["catalogue"],
      description: "Get product types (product titles) for a given catalogue type id.",
      // This is a public route so no bearerAuth required
      params: jsonApi.object({
        properties: {
          typeId: { type: "integer" },
        },
        required: ["typeId"],
      }),
      response: {
        200: jsonApi.object({
          properties: {
            message: { type: "string" },
            data: {
              type: "array",
              items: jsonApi.object({
                properties: {
                  id: { type: "string" },
                  catalogueTypeId: { type: "string" },
                  productType: { type: "string" },
                },
                required: ["id", "catalogueTypeId", "productType"],
              }),
            },
          },
          required: ["message", "data"],
        } as const),
        500: jsonApi.object({
          properties: {
            error: { type: "string" },
            message: { type: "string" },
          },
          required: ["error", "message"],
        } as const),
      },
    };
  }

export function getAllByVendorIdSchema() {
  return {
    tags: ["catalogue"],
    description: "Get all catalogues by vendor ID.",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        vendorId: { type: "integer" },
        page: { type: "integer", default: 1 },
        pageSize: { type: "integer", default: 10 },
        search: { type: "string", nullable: true },
      },
      required: ["vendorId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "integer" },
          totalPages: { type: "integer" },
          currentPage: { type: "integer" },
          data: { type: "array", items: { type: "object" } },
        },
        required: ["total", "totalPages", "currentPage", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getAllCataloguesSchema() {
  return {
    tags: ["catalogue"],
    description: "Get all catalogues.",
    security: [{ bearerAuth: [] }],
    querystring: jsonApi.object({
      properties: {
        page: { type: "integer", default: 1 },
        pageSize: { type: "integer", default: 10 },
        search: { type: "string", nullable: true },
        categoryId: { type: "integer", nullable: true },
        typeId: { type: "integer", nullable: true },
      },
    }),
    response: {
      200: jsonApi.object({
        properties: {
          total: { type: "integer" },
          totalPages: { type: "integer" },
          currentPage: { type: "integer" },
          data: { type: "array", items: { type: "object" } },
        },
        required: ["total", "totalPages", "currentPage", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getCatalogueByIdSchema() {
  return {
    tags: ["catalogue"],
    description: "Get a catalogue item by ID.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        catalogueId: { type: "integer" },
      },
      required: ["catalogueId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          catalogue: { type: "object" },
        },
        required: ["catalogue"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function createCatalogueReviewSchema() {
  return {
    tags: ["catalogue"],
    description: "Create a review for a catalogue item.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        catalogueId: { type: "integer" },
      },
      required: ["catalogueId"],
    }),
    body: jsonApi.object({
      properties: {
        rating: { type: "number", minimum: 0, maximum: 5 },
        title: { type: "string", nullable: true },
        description: { type: "string", nullable: true },
      },
      required: ["rating"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          review: { type: "object" },
        },
        required: ["success", "review"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function getCatalogueReviewSchema() {
  return {
    tags: ["catalogue"],
    description: "Create a review for a catalogue item.",
    security: [{ bearerAuth: [] }],
    params: jsonApi.object({
      properties: {
        catalogueId: { type: "integer" },
      },
      required: ["catalogueId"],
    }),
    response: {
      201: jsonApi.object({
        properties: {
          data:{ type: "object" },
        },
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function requestCataloguePaymentSchema() {
  return {
    tags: ["catalogue"],
    description: "Request a payment for catalogue items.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        items: {
          type: "array",
          items: jsonApi.object({
            properties: {
              id: { type: "string" },
              price: { type: "number" },
              quantity: { type: "number" },
            },
            required: ["id", "price", "quantity"],
          }),
        },
        paymentMethodProvider: {
          type: "string",
          enum: ["stripe", "startbutton"],
        },
        currency: { type: "string", nullable: true },
      },
      required: ["items", "paymentMethodProvider"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          orderId: { type: "string" },
          paymentDetailRequest: { type: "object" },
        },
        required: ["success", "orderId", "paymentDetailRequest"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function confirmCataloguePaymentSchema() {
  return {
    tags: ["catalogue"],
    description: "Confirm payment for a catalogue order.",
    security: [{ bearerAuth: [] }],
    body: jsonApi.object({
      properties: {
        orderId: { type: "string" },
      },
      required: ["orderId"],
    }),
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          paymentStatus: { type: "string" },
          data: { type: "object" },
        },
        required: ["success", "message", "paymentStatus", "data"],
      } as const),
      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      404: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"],
      } as const),
    },
  };
}

export function addToCartSchema() {
  return {
    tags: ["catalogue"],
    description: "Add an item to the cart.",
    security: [{ bearerAuth: [] }],
    body: 
     jsonApi.object({
      properties: {
        catalogueId: { type: "string" },
        quantity: { type: "integer" },
      },
      required: ["catalogueId", "quantity"],
    }),
    response: {
      201: 
        jsonApi.object({
  properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["success", "message", "data"],
        } as const),

      400: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"], // ✅ ADD THIS
    } as const),
      404 :jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"], // ✅ ADD THIS
      }as const),
      500: jsonApi.object({
        properties: {
          error: { type: "string" },
          message: { type: "string" },
        },
        required: ["error", "message"], // ✅ ADD THIS
      } as const),
    },
  };
}

export function getUserCartSchema() {
  return {
    tags: ["catalogue"],
    description: "Get all items in the user's cart.",
    security: [{ bearerAuth: [] }],
    response: {
      200: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          data: { type: "object" },
        },
        required: ["success", "message", "data"],
      } as const),
      500: jsonApi.object({
        properties: {
          success: { type: "boolean" },
          message: { type: "string" },
          error: { type: "string" },
        },
        required: ["success", "message", "error"],
      } as const),
    },
  };
}








export const updateCartItemSchema = () => ({
  body: {
    type: "object",
    required: ["catalogueId", "quantity"],
    properties: {
      catalogueId: { type: "string", format: "uuid" },
      quantity: { type: "integer", minimum: 1 },
    },
  },
  response: {
    200: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "object" },
      },
      required: ["success", "message", "data"],
    } as const),
    400: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        error: { type: "string" },
      },
      required: ["success", "message", "error"],
    } as const),
    500: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        error: { type: "string" },
      },
      required: ["success", "message", "error"],
    } as const),
  },
});

export const removeCartItemSchema = () => ({
  body: {
    type: "object",
    required: ["catalogueId"],
    properties: {
      catalogueId: { type: "string", format: "uuid" },
    },
  },
  response: {
    200: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        data: { type: "object" },
      },
      required: ["success", "message", "data"],
    } as const),
    400: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        error: { type: "string" },
      },
      required: ["success", "message", "error"],
    } as const),
    500: jsonApi.object({
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
        error: { type: "string" },
      },
      required: ["success", "message", "error"],
    } as const),
  },
});






import { FastifyInstance } from "fastify";
import { EntityManager } from "typeorm";
import {
  createCatalogueSchema,
  updateCatalogueSchema,
  deleteCatalogueSchema,
  getAllByCategoryIdSchema,
  getAllByTypeIdSchema,
  getAllByVendorIdSchema,
  getAllCataloguesSchema,
  getCatalogueByIdSchema,
  requestCataloguePaymentSchema,
  confirmCataloguePaymentSchema,
  createCatalogueReviewSchema,
  GetAllProductTypesByCatalogueTypeSchema,
  getCatalogueReviewSchema,
} from "./docs/catalogue.schema";
import CatalogueService from "../../domain/catalogues/catalogue.service";
import CatalogueCategoryTypeService from "../../domain/catalogues/catalogue-category-type.service";
import { AdminService } from "../../domain/admin/admin.service";
import { CataloguePaymentService } from "../../domain/catalogues/catalogue-payment-services";
import { CatalogueOrder } from "../../database/entity/CatalogueOrder";
import { CatalogueReview } from "../../database/entity/CatalogueReview";
import { Catalogue } from "../../database/entity/Catalogue";
import { User } from "../../database/entity/User";
import {
  addToCartSchema,
  updateCartItemSchema,
  removeCartItemSchema,
  getUserCartSchema,
} from "./docs/catalogue.schema";

export { registerCatalogueController };

type SuccessResponse = {
  success: boolean;
  orderId: string;
  paymentDetailRequest: object;
};

type ErrorResponse = {
  error: string;
  message: string;
};

type ConfirmPaymentSuccessResponse = {
  success: boolean;
  message: string;
  paymentStatus: string;
  data: object;
};

function registerCatalogueController(app: FastifyInstance) {
  return ({ entityManager }: { entityManager: EntityManager }) => {

    // Create a new catalogue
    app.typedRoute({
      method: "POST",
      url: "/catalogue",
      schema: createCatalogueSchema(),
      handler: async (req, reply) => {
        const {
          categoryId,
          typeId,
          description,
          price,
          promotionPrice,
          mediaKeys,
          productInformationFile,
          title,
          productName,
        } = req.body;
        try {
          const catalogue = await CatalogueService.createCatalogue(
            {
              title,
              userId: req.authorizedUserId,
              categoryId,
              typeId,
              description,
              price,
              promotionPrice,
              mediaKeys,
              productName,
              productInformationFile,
            },
            entityManager,
            req.authorizedUserId
          );
          reply.status(201).send({ catalogue });
        } catch (err) {
          reply.status(500).send({
            error: "Error creating catalogue",
            message: err.message,
          });
        }
      },
    });

    // Update an existing catalogue
    app.typedRoute({
      method: "PUT",
      url: "/catalogue",
      schema: updateCatalogueSchema(),
      handler: async (req, reply) => {
        const {
          catalogueId,
          title,
          description,
          price,
          promotionPrice,
          productInformationFile,
          mediaKeys,
        } = req.body;
        try {
          const catalogue = await CatalogueService.updateCatalogue(
            {
              catalogueId,
              title,
              description,
              price,
              promotionPrice,
              productInformationFile,
              mediaKeys,
            },
            entityManager,
            req.authorizedUserId
          );
          reply.status(200).send({ catalogue });
        } catch (err) {
          reply.status(500).send({
            error: "Error updating catalogue",
            message: err.message,
          });
        }
      },
    });

    // Delete a catalogue
    app.typedRoute({
      method: "DELETE",
      url: "/catalogue",
      schema: deleteCatalogueSchema(),
      handler: async (req, reply) => {
        const { catalogueId } = req.body as { catalogueId: string };
        try {
          const response = await CatalogueService.deleteCatalogue(
            catalogueId,
            entityManager,
            req.authorizedUserId
          );
          reply.status(200).send({ message: response.message });
        } catch (err) {
          reply.status(500).send({
            error: "Error deleting catalogue",
            message: err.message,
          });
        }
      },
    });

    // Get all catalogues by category ID
    app.typedRoute({
      method: "GET",
      url: "/catalogue/category",
      schema: getAllByCategoryIdSchema(),
      handler: async (req, reply) => {
        const { categoryId, page, pageSize, search } = req.query;
        try {
          const result = await CatalogueCategoryTypeService.getAllCategory(
            page,
            pageSize,
            entityManager,
            search,
            categoryId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching catalogues by category ID",
            message: err.message,
          });
        }
      },
    });

    // Get all catalogues by type ID
    app.typedRoute({
      method: "GET",
      url: "/catalogue/type",
      schema: getAllByTypeIdSchema(),
      handler: async (req, reply) => {
        const { page, pageSize, search, categoryId } = req.query;
        try {
          const result = await CatalogueCategoryTypeService.getAllType(
            page,
            pageSize,
            entityManager,
            search,
            categoryId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching catalogues by type ID",
            message: err.message,
          });
        }
      },
    });

    // Public: Get product types (product titles) for a given catalogue type id
    app.typedRoute({
      method: "GET",
      url: "/catalogue/type/:typeId/product-types",
      schema: GetAllProductTypesByCatalogueTypeSchema(),
      handler: async (req, reply) => {
        try {
          const { typeId } = req.params as { typeId: number };
          console.log("Fetching product types for catalogue type ID:", typeId);
          const result = await AdminService.getProductTypesByCatalogueType(typeId, entityManager);
          console.log("Fetched product types:", result);

          // Narrow the runtime shape and then cast to any when sending to satisfy the
          // route schema's static typing expectations. This is a small, low-risk
          // change to avoid the 'string is not assignable to never' TS error.
          const formattedResult: Array<{ id: string; catalogueTypeId: string; productType: string }> =
            (result || []).map((item: any) => ({
              id: String(item.id),
              catalogueTypeId: String(item.catalogueTypeId),
              productType: String(item.productType ?? ""),
            }));

          // Cast to any to satisfy the json-schema derived response typing
          return reply.status(200).send({ message: "Product types fetched", data: formattedResult } as any);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return reply.status(500).send({ error: "Error fetching product types", message });
        }
      },
    });



    // Get all catalogues by vendor ID
    app.typedRoute({
      method: "GET",
      url: "/catalogue/vendor",
      schema: getAllByVendorIdSchema(),
      handler: async (req, reply) => {
        const { vendorId, page, pageSize, search } = req.query;
        try {
          const result = await CatalogueService.getAllByVendorId(
            vendorId,
            page,
            pageSize,
            entityManager,
            search
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching catalogues by vendor ID",
            message: err.message,
          });
        }
      },
    });

    // Get all catalogues
    app.typedRoute({
      method: "GET",
      url: "/catalogue",
      schema: getAllCataloguesSchema(),
      handler: async (req, reply) => {
        const { page, pageSize, search, categoryId, typeId } = req.query;
        try {
          const result = await CatalogueService.getAll(
            page,
            pageSize,
            entityManager,
            search,
            categoryId,
            typeId
          );
          reply.status(200).send(result);
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching all catalogues",
            message: err.message,
          });
        }
      },
    });

    // Get catalogue by ID
    app.typedRoute({
      method: "GET",
      url: "/catalogue/:catalogueId",
      schema: getCatalogueByIdSchema(),
      handler: async (req, reply) => {
        const { catalogueId } = req.params;
        try {
          const catalogue = await CatalogueService.getById(
            catalogueId,
            entityManager
          );
          console.log("thsi si a single catalogie");

          if (!catalogue) {
            reply.status(404).send({
              error: "Catalogue not found",
              message: `Catalogue with ID ${catalogueId} does not exist.`,
            });
          } else {
            // Calculate average rating and review count from catalogue_reviews
            console.log("Calculating ratings for catalogueId:", catalogueId);
            try {
              const result = await entityManager
                .createQueryBuilder(CatalogueReview, "catalogue_reviews")
                .select("AVG(catalogue_reviews.rating)", "avg")
                .addSelect("COUNT(catalogue_reviews.id)", "count")
                .where("catalogue_reviews.catalogue_id = :catalogueId", { catalogueId })
                .getRawOne();

                console.log("Rating aggregation result:", result);
              const averageRating = result && result.avg ? Number(Number(result.avg).toFixed(2)) : 0;
              const reviewCount = result && result.count ? Number(result.count) : 0;

              // attach computed fields to the catalogue response

              // Try to fetch the user who created this catalogue. We select a
              // small, safe subset of fields to avoid leaking sensitive data.
              let userData = null;
              try {
                const userIdToFetch = (catalogue && (catalogue.userId || (catalogue.user && (catalogue.user.id || catalogue.userId)))) as any;
                if (userIdToFetch) {
                  userData = await entityManager.getRepository(User).findOne({
                    where: { id: Number(userIdToFetch) },
                    select: ["id", "firstName", "userType", "lastName", "email", "avatar", "phoneNumber"],
                  });
                }
              } catch (err) {
                // Non-fatal: log and continue returning catalogue without user
                console.error("Error fetching user for catalogue:", err);
                userData = null;
              }

              const catalogueWithRatings = {
                ...catalogue,
                averageRating,
                reviewCount,
                user: userData,
              };
              console.log("Catalogue with ratings:", catalogueWithRatings);
              reply.status(200).send({ catalogue: catalogueWithRatings });
            } catch (err) {
              // If rating aggregation fails, still return catalogue without ratings
              console.error("Error aggregating ratings:", err);
              reply.status(200).send({ catalogue });
            }
          }
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching catalogue by ID",
            message: err.message,
          });
        }
      },
    });

    // Request catalogue payment
    app.typedRoute({
      method: "POST",
      url: "/catalogue/request-payment",
      schema: requestCataloguePaymentSchema(),
      handler: async (req, reply) => {
        try {
          const { items, paymentMethodProvider, currency } = req.body;
          const userId = req.authorizedUserId;
          console.log("1",userId  );
          const result = await CataloguePaymentService.requestCataloguePayment(
            entityManager,
            items,
            paymentMethodProvider,
            userId,
            currency || "usd"
          );

          console.log("2",result)
          // Explicitly type the response to match your schema
          const responsePayload: SuccessResponse = {
            success: Boolean(result.success),
            orderId: String(result.orderId),
            paymentDetailRequest: result.paymentDetailRequest ?? {},
          };

          reply.status(200).send(responsePayload);
        } catch (err: unknown) {
          // Default error message
          let message = "An unknown error occurred";

          if (err instanceof Error) {
            message = err.message;
          } else if (typeof err === "string") {
            message = err;
          }

          const errorResponse: ErrorResponse = {
            error: "Error requesting catalogue payment",
            message: message,
          };

          reply.status(400).send(errorResponse);
        }
      },
    });

    // Confirm catalogue payment
    app.typedRoute({
      method: "POST",
      url: "/catalogue/confirm-payment",
      schema: confirmCataloguePaymentSchema(),
      handler: async (req, reply) => {
        const { orderId } = req.body;
        const userId = Number(req.authorizedUserId);

        console.log("Incoming confirm-payment request", { orderId, userId: req.authorizedUserId });

        // Validate that orderId is present
        if (!orderId) {
          return reply.status(400).send({
            error: "Missing orderId",
            message: "Please provide a valid orderId",
          });
        }

  try {
          // Fetch the order with the provided orderId
          const order = await entityManager.getRepository(CatalogueOrder).findOne({
            where: { id: orderId },
            relations: ["catalogue", "user"], // Ensure related catalogue and user data is loaded
          });

          // If order is not found, return 404
          if (!order) {
            return reply.status(404).send({
              error: "Order not found",
              message: `Order with ID ${orderId} does not exist.`,
            });
          }

          // Confirm payment for the order using the payment service
          console.log("Calling confirmCataloguePayment with", { orderId, userId });
          const result = await CataloguePaymentService.confirmCataloguePayment(
            entityManager,
            orderId,
            userId
          );

          console.log("confirmCataloguePayment result:", result);

          // If payment confirmation failed
          if (!result.success) {
            return reply.status(400).send({
              error: "Payment confirmation failed",
              message: result.message || "Payment confirmation failed for this order.",
            });
          }

          // Update the payment status in the database
          order.paymentStatus = result.paymentStatus || "pending"; // Update payment status
          await entityManager.save(CatalogueOrder, order); // Save the updated order

          // Return success response
          reply.status(200).send({
            success: true,
            message: result.message || "Payment confirmed successfully",
            paymentStatus: result.paymentStatus || "success",
            data: result.data || {}, // Include any additional payment data if available
          });
        } catch (error) {
          // Handle unexpected errors
          console.error("Error confirming payment:", error);
          reply.status(500).send({
            error: "Error confirming catalogue payment",
            message: error.message || "An unknown error occurred",
          });
        }
      },
    });


    // ✅ Add item to cart (prevent duplicates)
    app.typedRoute({
      method: "POST",
      url: "/catalogue/add-item",
      schema: addToCartSchema(),
      handler: async (req, reply) => {
        try {
          const { catalogueId, quantity } = req.body as { catalogueId: string; quantity: number };

          // ✅ Coerce types properly
          const parsedCatalogueId = String(catalogueId);
          const parsedQuantity = Number(quantity);
          const userId = String(req.authorizedUserId);

          console.log("Received add to cart request:", { catalogueId, quantity });

          // ✅ Call service with proper types
          const result = await CatalogueService.addToCart(
            entityManager,
            userId,
            parsedCatalogueId,
            parsedQuantity
          );

          reply.status(201).send({
            success: true,
            message: "Item added to cart successfully",
            data: result || {},
          });
        } catch (err) {
          reply.status(400).send({
            error: err.message,
            message: "Error adding to cart",
          });
        }
      },
    });

    //  ✅ Get all cart items of logged-in user
    app.typedRoute({
      method: "GET",
      url: "/catalogue/get-items",
      schema: getUserCartSchema(),
      handler: async (req, reply) => {
        try {
          const userId = String(req.authorizedUserId);

          // Properly call getUserCart method of CatalogueService
          
          const result = await CatalogueService.getUserCart(entityManager, userId);
        
          reply.status(200).send({
            success: true,
            message: "Fetched user cart successfully",
            data: result,
          });

        } catch (err) {
          reply.status(500).send({
            success: false,
            error: "Error fetching user cart",
            message: err.message,
          });
        }
      },
    });

    // // ✅ Update quantity of an existing cart item
    app.typedRoute({
      method: "PUT",
      url: "/catalogue-cart",
      schema: updateCartItemSchema(),
      handler: async (req, reply) => {
        try {
          const { catalogueId, quantity } = req.body as { catalogueId: string; quantity: number };
          const userId = Number(req.authorizedUserId);

          const result = await CatalogueService.updateQuantity(
            entityManager,
            userId,
            catalogueId,
            quantity
          );

          reply.status(200).send({
            success: true,
            message: "Cart item updated successfully",
            data: result,
          });
        } catch (err) {
          reply.status(400).send({
            success: false,
            error: "Error updating cart item",
            message: err.message,
          });
        }
      },
    });

    // ✅ Remove item from cart
    app.typedRoute({
      method: "DELETE",
      url: "/catalogue-cart",
      schema: removeCartItemSchema(),
      handler: async (req, reply) => {
        try {
          const { catalogueId } = req.body as { catalogueId: string };
          const userId = Number(req.authorizedUserId);

          const result = await CatalogueService.removeFromCart(
            entityManager,
            userId,
            catalogueId
          );

          reply.status(200).send({
            success: true,
            message: "Item removed from cart",
            data: result,
          });
        } catch (err) {
          reply.status(400).send({
            success: false,
            error: "Error removing cart item",
            message: err.message,
          });
        }
      },
    });

    // Add review for a catalogue item
    app.typedRoute({
      method: "POST",
      url: "/catalogue/:catalogueId/review",
      schema: createCatalogueReviewSchema(),
      handler: async (req, reply) => {
        try {
          const { catalogueId } = req.params as any;
          const { rating, title, description } = req.body;
          const userId = Number(req.authorizedUserId);

          // Validate catalogue exists
          const catalogue = await entityManager.getRepository(Catalogue).findOne({ where: { id: catalogueId } });
          if (!catalogue) {
            return reply.status(404).send({
              error: "Catalogue not found",
              message: `Catalogue with ID ${catalogueId} does not exist.`,
            });
          }

          // Basic validation
          if (rating == null || isNaN(Number(rating))) {
            return reply.status(400).send({ error: "Invalid rating", message: "Rating must be a number." });
          }

          const review = new CatalogueReview();
          review.userId = Number(userId);
          review.catalogue = catalogue;
          review.rating = Number(rating);
          review.title = title || "";
          review.description = description || "";

          const saved = await entityManager.save(CatalogueReview, review);

          reply.status(201).send({ success: true, review: saved });
        } catch (err) {reply.status(500).send({
            error: "Error creating catalogue review",
            message: err.message || String(err),
          });
        }
      },
    });

    // Get reviews for a catalogue
    app.typedRoute({
      method: "GET",
      url: "/catalogue/:catalogueId/reviews",
      schema:getCatalogueReviewSchema(),
      handler: async (req, reply) => {
        try {
          const { catalogueId } = req.params as any;

          // fetch reviews for the catalogue
          const reviews = await entityManager.find(CatalogueReview, {
            where: { catalogue: { id: Number(catalogueId) } },
            order: { createdAt: "DESC" },
          });

          // load basic user info for each review (if available)
          const enhanced = await Promise.all(
            reviews.map(async (r) => {
              let user = null;
              try {
                user = await entityManager.getRepository(User).findOne({
                  where: { id: Number(r.userId) },
                  select: ["id", "firstName", "lastName", "email", "avatar"],
                });
              } catch (e) {
                user = null;
              }

              return {
                id: r.id,
                userId: r.userId,
                title: r.title,
                description: r.description,
                rating: r.rating,
                createdAt: r.createdAt,
                user,
              };
            })
          );

          reply.status(201).send({ data: enhanced });
        } catch (err) {
          reply.status(500).send({
            error: "Error fetching catalogue reviews",
            message: err.message || String(err),
          });
        }
      },
    });


     app.typedRoute({
          method: "POST",
          url: "/catalogue/type/:typeId/product-types/new",
          schema: {
            params: {
              type: "object",
              properties: { typeId: { type: "number" } },
              required: ["typeId"],
            },
            body: {
              type: "object",
              properties: {
                productType: { type: "string", minLength: 1 },
              },
              required: ["productType"],
              additionalProperties: false,
            },
          },
          handler: async (req, reply) => {
            try {
              const params = req.params as { typeId: number };
              const body = req.body as { productType: string };
    
              const created = await CatalogueService.createProductType(
                params.typeId,
                body.productType,
                entityManager
              );
    
              return (reply as any).status(201).send({ message: "Product type created", data: created });
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              const status = message.includes('already exists') ? 400 : 500;
              return (reply as any).status(status).send({ error: "Error creating product type", message });
            }
          },
        });



  };
}

export default registerCatalogueController;

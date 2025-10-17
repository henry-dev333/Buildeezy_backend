import { EntityManager } from "typeorm";
import { Catalogue } from "../../database/entity/Catalogue";
import { CatalogueCreateDto, CatalogueUpdateDto } from "./dto/catalogue.dto";
import { isVendor } from "./catalogue-helpers";
import { CatalogueImage } from "../../database/entity/CatalogueImage";
import { buildContentUrl } from "../../routes/resources/urls";
import { User } from "../../database/entity/User";
import { CatalogueCart } from "../../database/entity/CatalogueCart";
import { ProductType } from "../../database/entity/ProductType";


class CatalogueService {
  static async createCatalogue(
    createDto: CatalogueCreateDto,
    entityManager: EntityManager,
    userId: number
  ) {
    await isVendor(userId, entityManager);

    const {
      productName, 
      categoryId,
      typeId,
      title,
      description,
      price,
      promotionPrice,
      mediaKeys,
      productInformationFile,
      buildeezyPoint,
    } = createDto;
    console.log("Creating catalogue with data:", productName);

    const catalogue = new Catalogue();
    catalogue.userId = userId;
    catalogue.categoryId = categoryId;
    catalogue.typeId = typeId;
     catalogue.title = title;
    catalogue.description = description;
    catalogue.price = price;
    catalogue.productname = productName;
    catalogue.promotionPrice = promotionPrice;
    catalogue.productInformationFile = productInformationFile;
    catalogue.buildeezyPoint = buildeezyPoint || 0;
    console.log("Creating catalogue with data:", catalogue);
    await entityManager.save(catalogue);

    const catalogueImages = mediaKeys.map((imageUrl, index) => {
      const catalogueImage = new CatalogueImage();
      catalogueImage.catalogueId = catalogue.id;
      catalogueImage.imageUrl = imageUrl;
      catalogueImage.isPrimary = index === 0;
      return catalogueImage;
    });

    await entityManager.save(CatalogueImage, catalogueImages);

    return catalogue;
  }


  static async updateCatalogue(
    updateDto: CatalogueUpdateDto,
    entityManager: EntityManager,
    userId: number | string
  ) {
    await isVendor(userId, entityManager);

    const {
      catalogueId,
      title,
      description,
      price,
      promotionPrice,
      productInformationFile,
      mediaKeys,
      buildeezyPoint,
    } = updateDto;

    const catalogue = await entityManager.findOne(Catalogue, {
      where: { id: Number(catalogueId), userId: Number(userId) },
    });
    if (!catalogue) throw new Error("Catalogue not found or unauthorized.");

    catalogue.title = title;
    catalogue.description = description;
    catalogue.price = price;
    catalogue.promotionPrice = promotionPrice;
    catalogue.productInformationFile = productInformationFile;
    catalogue.buildeezyPoint = buildeezyPoint || catalogue.buildeezyPoint;

    await entityManager.save(catalogue);

    await entityManager.delete(CatalogueImage, { catalogueId: catalogue.id });

    const catalogueImages = mediaKeys.map((imageUrl, index) => {
      const catalogueImage = new CatalogueImage();
      catalogueImage.catalogueId = catalogue.id;
      catalogueImage.imageUrl = imageUrl;
      catalogueImage.isPrimary = index === 0;
      return catalogueImage;
    });

    await entityManager.save(CatalogueImage, catalogueImages);

    return catalogue;
  }

  static async deleteCatalogue(
    catalogueId: number|string,
    entityManager: EntityManager,
    userId: number
  ) {
    await isVendor(userId, entityManager);

    const catalogue = await entityManager.findOne(Catalogue, {
      where: { id: Number(catalogueId), userId: Number(userId) },
    });
    if (!catalogue) throw new Error("Catalogue not found or unauthorized.");

    await entityManager.remove(catalogue);
    return { message: "Catalogue deleted successfully" };
  }

  static async getAllByCategoryId(
    categoryId: number,
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string
  ) {
    const queryBuilder = entityManager
      .getRepository(Catalogue)
      .createQueryBuilder("catalogue")
      .leftJoinAndSelect("catalogue.category", "category")
      .leftJoinAndSelect("catalogue.type", "type")
      .leftJoinAndSelect("catalogue.images", "images")
      .where("catalogue.categoryId = :categoryId", { categoryId });

    if (filter) {
      queryBuilder.andWhere(
        "(catalogue.title LIKE :filter OR catalogue.description LIKE :filter OR category.title LIKE :filter OR type.title LIKE :filter)",
        { filter: `%${filter}%` }
      );
    }

    queryBuilder.skip((page - 1) * pageSize).take(pageSize);

    const [catalogues, total] = await queryBuilder.getManyAndCount();

    const enrichedCatalogues = catalogues.map((catalogue) => {
      return {
        ...catalogue,
        categoryName: catalogue.category?.title || null,
        typeName: catalogue.type?.title || null,
        catalogueImages: catalogue.images.map((image) => ({
          ...image,
          imageUrl: buildContentUrl({ key: image.imageUrl }),
        })),
        productInformationFile: buildContentUrl({
          key: catalogue.productInformationFile,
        }),
      };
    });

    const totalPages = Math.ceil(total / pageSize);

    return {
      total,
      totalPages,
      currentPage: page,
      data: enrichedCatalogues,
    };
  }

  static async getAllByTypeId(
    typeId: number,
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string
  ) {
    const queryBuilder = entityManager
      .getRepository(Catalogue)
      .createQueryBuilder("catalogue")
      .leftJoinAndSelect("catalogue.category", "category")
      .leftJoinAndSelect("catalogue.type", "type")
      .leftJoinAndSelect("catalogue.images", "images")
      .where("catalogue.typeId = :typeId", { typeId });

    if (filter) {
      queryBuilder.andWhere(
        "(catalogue.title LIKE :filter OR catalogue.description LIKE :filter OR category.title LIKE :filter OR type.title LIKE :filter)",
        { filter: `%${filter}%` }
      );
    }

    queryBuilder.skip((page - 1) * pageSize).take(pageSize);

    const [catalogues, total] = await queryBuilder.getManyAndCount();

    const enrichedCatalogues = catalogues.map((catalogue) => {
      return {
        ...catalogue,
        categoryName: catalogue.category?.title || null,
        typeName: catalogue.type?.title || null,
        catalogueImages: catalogue.images.map((image) => ({
          ...image,
          imageUrl: buildContentUrl({ key: image.imageUrl }),
        })),
        productInformationFile: buildContentUrl({
          key: catalogue.productInformationFile,
        }),
      };
    });

    const totalPages = Math.ceil(total / pageSize);

    return {
      total,
      totalPages,
      currentPage: page,
      data: enrichedCatalogues,
    };
  }

  static async getAllByVendorId(
    userId: number,
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string
  ) {
    const queryBuilder = entityManager
      .getRepository(Catalogue)
      .createQueryBuilder("catalogue")
      .leftJoinAndSelect("catalogue.category", "category")
      .leftJoinAndSelect("catalogue.type", "type")
      .leftJoinAndSelect("catalogue.images", "images")
      .where("catalogue.userId = :userId", { userId });

    if (filter) {
      queryBuilder.andWhere(
        "(catalogue.title LIKE :filter OR catalogue.description LIKE :filter OR category.title LIKE :filter OR type.title LIKE :filter)",
        { filter: `%${filter}%` }
      );
    }

    queryBuilder.skip((page - 1) * pageSize).take(pageSize);

    const [catalogues, total] = await queryBuilder.getManyAndCount();

    const enrichedCatalogues = catalogues.map((catalogue) => {
      return {
        ...catalogue,
        categoryName: catalogue.category?.title || null,
        typeName: catalogue.type?.title || null,
        catalogueImages: catalogue.images.map((image) => ({
          ...image,
          imageUrl: buildContentUrl({ key: image.imageUrl }),
        })),
        productInformationFile: buildContentUrl({
          key: catalogue.productInformationFile,
        }),
      };
    });

    const totalPages = Math.ceil(total / pageSize);

    return {
      total,
      totalPages,
      currentPage: page,
      data: enrichedCatalogues,
    };
  }

  static async getAll(
    page: number,
    pageSize: number,
    entityManager: EntityManager,
    filter?: string,
    categoryId?: number,
    typeId?: number
  ) {
    console.log("Fetching catalogues with params:", { page, pageSize, filter, categoryId, typeId });
    const queryBuilder = entityManager
      .getRepository(Catalogue)
      .createQueryBuilder("catalogue")
      .leftJoinAndSelect("catalogue.category", "category")
      .leftJoinAndSelect("catalogue.type", "type")
      .leftJoinAndSelect("catalogue.images", "images");

    if (categoryId) {
      queryBuilder.where("catalogue.typeId = :categoryId", { categoryId });
    }

    if (typeId) {
      queryBuilder.andWhere("catalogue.typeId = :typeId", { typeId });
    }

    if (filter) {
      queryBuilder.where(
        "(catalogue.title LIKE :filter OR catalogue.description LIKE :filter OR category.title LIKE :filter OR type.title LIKE :filter)",
        { filter: `%${filter}%` }
      );
    }

    queryBuilder.skip((page - 1) * pageSize).take(pageSize);

    const [catalogues, total] = await queryBuilder.getManyAndCount();
    console.log(`Fetched ${catalogues.length} catalogues out of ${total} total.`);
    const enrichedCatalogues = catalogues.map((catalogue) => {
      return {
        ...catalogue,
        categoryName: catalogue.category?.title || null,
        typeName: catalogue.type?.title || null,
        catalogueImages: catalogue.images.map((image) => ({
          ...image,
          imageUrl: image.imageUrl,
        })),
        productInformationFile: buildContentUrl({
          key: catalogue.productInformationFile,
        }),
      };
    });

    const totalPages = Math.ceil(total / pageSize);

    return {
      total,
      totalPages,
      currentPage: page,
      data: enrichedCatalogues,
    };
  }

  static async getById(catalogueId: number, entityManager: EntityManager) {
    const catalogue = await entityManager.findOne(Catalogue, {
      where: { id: catalogueId },
      relations: ["category", "type", "images"],
    });

    if (!catalogue) throw new Error("Catalogue not found.");

    return {
      ...catalogue,
      categoryName: catalogue.category?.title || null,
      typeName: catalogue.type?.title || null,
      catalogueImages: catalogue.images.map((image) => ({
        ...image,
        imageUrl:image.imageUrl,
      })),
      productInformationFile: buildContentUrl({
        key: catalogue.productInformationFile,
      }),
    };
  }



  
    // Create new product type under a given catalogue type id
    static async createProductType(
      catalogueTypeId: number,
      productType: string,
      entityManager: EntityManager
    ) {
      const productTypeRepo = entityManager.getRepository(ProductType);
  
      // Normalize incoming productType for comparison
      const normalized = (productType || '').trim();
      if (!normalized) {
        throw new Error('productType is required');
      }
  
      // Check if a product type with same title already exists for this catalogue type
      const existing = await productTypeRepo.findOne({
        where: { catalogueTypeId, productType: normalized, deletedAt: null } as any,
      } as any);
  
      if (existing) {
        throw new Error('Product type already exists for this Sub Category');
      }
  
      const newProductType = productTypeRepo.create({
        catalogueTypeId,
        productType: normalized,
      } as any);
  
      const saved = (await productTypeRepo.save(newProductType as any)) as any;
  
      return {
        id: saved.id,
        catalogueTypeId: saved.catalogueTypeId,
        productType: saved.productType,
        createdAt: saved.createdAt,
      };
    }
  static async addToCart(
    entityManager: EntityManager,
    userId: string,
    catalogueId: string,
    quantity: number
  ) {

    // ✅ Check if catalogue exists
    const catalogue = await entityManager.findOne(Catalogue, {
      where: { id: Number(catalogueId) },
    });
    if (!catalogue) throw new Error("Catalogue not found.");

    // ✅ Check if user exists
    const user = await entityManager.findOne(User, {
      where: { id: Number(userId) },
    });
    if (!user) throw new Error("User not found.");
   
    // ✅ Check if already exists in user cart using FK columns
    const existingCartItem = await entityManager.findOne(CatalogueCart, {
      where: {
        user: { id: Number(userId) },
        catalogue: { id: Number(catalogueId) },
      },
      relations: ["user", "catalogue"],
    });
   
    const price = Number(catalogue.price ?? 0);

    if (existingCartItem) {
      // Update quantity & total
      existingCartItem.quantity += quantity;
      existingCartItem.total = existingCartItem.quantity * price;

      return await entityManager.save(CatalogueCart, existingCartItem);
    }

    // Create new cart item
    const newCartItem = new CatalogueCart();
    newCartItem.user = user;
    newCartItem.catalogue = catalogue;
    newCartItem.quantity = quantity;
    newCartItem.total = quantity * price;

    return await entityManager.save(CatalogueCart, newCartItem);
  }



  // 🛒 Get User Cart (auto-load when user revisits)
static async getUserCart(entityManager: EntityManager, userId: number|string) {
  // Load cart items without images (we'll load images in batch)
  const cartItems = await entityManager.find(CatalogueCart, {
    where: { user: { id: Number(userId) } },
    relations: ["catalogue"],
  });

  // Collect catalogueIds from cart
  const catalogueIds = Array.from(
    new Set(cartItems.map((ci) => ci.catalogue?.id).filter(Boolean))
  );

  // Load all images for these catalogues in one query
  const catalogueImages = catalogueIds.length
    ? await entityManager.find(CatalogueImage, {
        where: catalogueIds.map((cid) => ({ catalogueId: cid })),
      })
    : [];

  // Group images by catalogueId
  const imagesByCatalogueId: Record<number, CatalogueImage[]> = {};
  for (const img of catalogueImages) {
    if (!imagesByCatalogueId[img.catalogueId]) imagesByCatalogueId[img.catalogueId] = [];
    imagesByCatalogueId[img.catalogueId].push(img);
  }

  const items = cartItems.map((item) => {
    const catalogue = item.catalogue;
    const imgs = imagesByCatalogueId[catalogue?.id] ?? [];

    return {
      id: item.id, // cart item ID
      quantity: item.quantity ?? 0,
      total: Number(item.total ?? 0),

      // 👇 Full nested catalogue object
      catalogue: {
        id: catalogue?.id,
        title: catalogue?.title ?? "Untitled",
        description: catalogue?.description ?? "",
        price: Number(catalogue?.price ?? 0),
        productInformationFile: buildContentUrl({ key: catalogue.productInformationFile }),
        catalogueImages: imgs.map((img) => ({
          ...img,
          imageUrl: buildContentUrl({ key: img.imageUrl }),
        })),
      },
    };
  });

  const total = items.reduce((acc, item) => acc + item.total, 0);
  const count = items.length;
  console.log("User cart items:", items);
  return { count, total, items };
}






  // 🔄 Update Quantity
  static async updateQuantity(
    entityManager: EntityManager,
    userId: string|number,
    cartItemId: string,
    quantity: number
  ) {
    const cartItem = await entityManager.findOne(CatalogueCart, {
      where: { id: cartItemId, user: { id: Number(userId) } },
      relations: ["catalogue"],
    });
    if (!cartItem) throw new Error("Cart item not found.");

    cartItem.quantity = quantity;
    cartItem.total =
      quantity *
      Number(cartItem?.catalogue?.promotionPrice ?? cartItem?.catalogue?.price ?? 0);

    await entityManager.save(CatalogueCart, cartItem);
    return cartItem;
  }

  // ❌ Remove Item from Cart
  static async removeFromCart(
    entityManager: EntityManager,
    userId: string|number,
    cartItemId: string
  ) {
    const cartItem = await entityManager.findOne(CatalogueCart, {
      where: { id: cartItemId, user: { id: Number(userId) } },
    });
    if (!cartItem) throw new Error("Cart item not found.");

    await entityManager.remove(CatalogueCart, cartItem);
    return { message: "Item removed from cart" };
  }



}

export default CatalogueService;

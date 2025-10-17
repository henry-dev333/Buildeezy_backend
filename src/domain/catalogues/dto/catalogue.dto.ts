export class CatalogueCreateDto {
  userId: number;
  categoryId: number;
  typeId: number;
   title: string;
  description: string;
  price: number;
  promotionPrice: number;
  buildeezyPoint?: number;
  productName: string;
  mediaKeys: string[];
  productInformationFile?: string;
}

export class CatalogueUpdateDto {
  catalogueId: number;
  title: string;
  description: string;
  price: number;
  promotionPrice: number;
  buildeezyPoint?: number;
  productInformationFile?: string;
  mediaKeys: string[];
}

export class CatalogueReviewDto {
  catalogueId: number;
  rating: number;
  title: string;
  description: string;
}

export class CatalogueCategoryCreateDto {
  title: string;
  image?: string;
  isActive?: boolean;
}

export class CatalogueCategoryUpdateDto {
  categoryId: number;
  title: string;
  image?: string;
  isActive?: boolean;
}

export class CatalogueTypeCreateDto {
  categoryId: number;
  title: string;
  image?: string;
  isActive?: boolean;
}

export class CatalogueTypeUpdateDto {
  typeId: number;
  categoryId: number;
  title: string;
  image?: string;
  isActive?: boolean;
}

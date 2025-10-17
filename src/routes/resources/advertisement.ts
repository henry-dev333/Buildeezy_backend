import { Advertisement } from "../../database/entity/Advertisement";
import { User } from "../../database/entity/User";
import { AppSchemaValue } from "../../openapi";
import { jsonApi } from "../../utility/fastify-json-api-schema";
import { buildDocumentsResource } from "./pastClients";
import { buildContentUrl } from "./urls";
import { buildJobUserResource } from "./UserResource";
export { buildAdResource, adSchema };

type AdSchema = AppSchemaValue<ReturnType<typeof adSchema>>;

function adSchema() {
  return jsonApi.object({
    properties: {
      type: jsonApi.type("advertisement"),
      adType: { type: "string", nullable: true },
      businessName: { type: "string", nullable: true },
      headline: { type: "string", nullable: true },
      description: { type: "string", nullable: true },
      duration: { type: "string", nullable: true },
      expireAt: { type: "string" },
      startAt: { type: "string" },
      webinarId: { type: "string" },
      audience: {
        type: "array",
        items: {
          type: "string",
        },
      },
      professionalType: {
        type: "array",
        items: {
          type: "string",
        },
      },
      documents: {
        type: "array",
        items: {
          type: "string",
        },
      },
      id: { type: "string" },
      url: { type: "string" },
      logo: { type: "string" },
      state: { type: "string" },
      author: {
        type: "object",
        properties: {
          id: { type: "number" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          avatar: { type: "string" },
        },
      },
    },
    required: ["type", "author"],
  } as const);
}

function buildAdResource(ad: Advertisement, masked: boolean): AdSchema {
  const {
    id,
    createdAt,
    updatedAt,
    expireAt,
    documents,
    author,
    logo,
    startAt,
    ...restPayload
  } = ad;
  return {
    type: "advertisement",
    id,
    author: buildJobUserResource(author, masked),
    startAt: startAt ? startAt.toISOString() : null,
    expireAt: expireAt ? expireAt.toISOString() : null,
    documents:
      documents && documents.length ? buildDocumentsResource(documents) : null,
    logo: logo ? buildContentUrl({ key: logo }) : null,
    ...restPayload,
  };
}

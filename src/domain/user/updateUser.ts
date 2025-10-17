import { EntityManager } from "typeorm";
import { ClientAdditionalInfo } from "../../database/entity/ClientAdditionalInfo";
import { ContractorAdditionalInfo } from "../../database/entity/ContractorAdditionalInfo";
import { PastClients } from "../../database/entity/PastClients";
import { ProfessionalAffiliation } from "../../database/entity/ProfessionalAffiliation";
import { SpecialistAdditionalInfo } from "../../database/entity/SpecialistAdditionalInfo";
import { STATUS, User } from "../../database/entity/User";
import { VendorAdditionalInfo } from "../../database/entity/VendorAdditionalInfo";
import { sendMail, SUBJECTS, TEMPLATES } from "../../services/mail";
import { sendWhatsAppAlert } from "../../services/messageBird";
import { findUser, findUserOrFail } from "./findUser";

type UpdateArgs = {
  password?: string;
  avatar?: string;
  description?: string;
  isPasswordChanged?: boolean;
  status?: number;
  pastClient?: PastClientUpdateArgs[];
  clientAdditionalInfo?: ClientAdditionalInfo;
  contractorAdditionalInfo?: ContractorAdditionalInfo;
  vendorAdditionalInfo?: VendorAdditionalInfo;
  specialistAdditionalInfo?: SpecialistAdditionalInfo;
};
type PastClientUpdateArgs = {
  name?: string;
  email?: string;
  phoneNumber?: string;
  document?: string[];
};

type UpdateAdditonalInfo = {
  sellingProductType?: string[];
  isDeliver?: string;
  category?: string;
  verificationType?: string;
  verificationDoc?: string;
  residenceDoc?: string;
  companyDetails?: {
    website?: string;
    address?: string;
    email?: string;
    paymentAccount?: string;
    displayOrder?: number;
  };
  contactType?: string[];
  openingHours?: {
    daysOfWeek?: string[];
    startTime?: string;
    endTime?: string;
  };
  currency?: string[];
  experienceLevel?: string;
  pastClients?: {
    name?: string;
    email?: string;
    phoneNumber?: string;
    document?: string[];
  }[];
  preferContactedTime?: string[];
  professionalAffiliations?: {
    title?: string;
    memberSince?: string;
    licenceNumber?: string;
    description?: string;
    displayOrder?: number;
  }[];
};
export function updateUserByEmail({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ email, payload }: { email: string; payload: UpdateArgs }) => {
    return await entityManager.update(User, { email }, { ...payload });
  };
}

export function updateUsersPastClient({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    pastClients,
  }: {
    userId: number;
    pastClients: PastClientUpdateArgs[];
  }) => {
    await pastClients.map(async (pastClient) => {
      await entityManager.save(PastClients, {
        userId,
        ...pastClient,
      });
    });
  };
}

export function updateUserById({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    payload,
  }: {
    userId: number;
    payload: UpdateArgs;
  }) => {
    return await entityManager.update(User, { id: userId }, { ...payload });
  };
}

export function updateUserAdditionalInfo({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({
    userId,
    payload,
    user,
    userType,
  }: {
    userId: number;
    userType: string;
    user: User;
    payload: UpdateAdditonalInfo;
  }) => {
    const {
      experienceLevel,
      verificationType,
      verificationDoc,
      pastClients,
      contactType,
      preferContactedTime,
      sellingProductType,
      isDeliver,
      companyDetails,
      openingHours,
      currency,
      residenceDoc,
      category,
      professionalAffiliations,
    } = payload;
    switch (userType) {
      case "contractor":
        const contractorInfo = await entityManager.save(
          ContractorAdditionalInfo,
          {
            userId,
            experienceLevel,
            verificationType,
            verificationDoc,
            contactType,
            preferContactedTime,
            currency,
            category,
          }
        );

        if (
          Array.isArray(professionalAffiliations) &&
          professionalAffiliations.length > 0
        ) {
          await entityManager.delete(ProfessionalAffiliation, {
            contractorAdditionalInfo: contractorInfo,
          });

          await entityManager.save(
            ProfessionalAffiliation,
            professionalAffiliations.map((affiliation: any) => ({
              title: affiliation.title,
              memberSince: affiliation.memberSince,
              licenceNumber: affiliation.licenceNumber,
              description: affiliation.description,
              contractorAdditionalInfo: contractorInfo,
              displayOrder: affiliation.displayOrder || null,
            }))
          );
        }

        if (pastClients && pastClients.length) {
          await updateUsersPastClient({ entityManager })({
            userId,
            pastClients,
          });
          // Notify Client via whatsapp and email
          try {
            pastClients.map(async (pastClient) => {
              await sendMail({
                identifier: TEMPLATES.PAST_CLIENT_REVIEW,
                data: {
                  AddedBy: `${user.firstName} ${user.lastName || ""}`.trim(),
                  clientName: `${pastClient.name}`.trim(),
                  reviewLink: `${process.env.FRONTEND_URL}/add-review`,
                },
                subject: `${user.firstName} ${user.lastName || ""} ${SUBJECTS.PAST_CLIENT_REVIEW
                  }`,
                to: pastClient.email,
              });

              await sendWhatsAppAlert(
                {
                  phoneNumber: pastClient.phoneNumber,
                  template: "ADD_PAST_CLIENT",
                  receiverName: `${pastClient.name}`.trim(), // receiver_name
                  appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/profile`
                }
              );
            });
          } catch (emailError) {
            console.error("Failed to notify the client:", emailError);
          }
        }
        break;
      case "vendor":
        await entityManager.save(VendorAdditionalInfo, {
          userId,
          sellingProductType,
          preferContactedTime,
          isDeliver,
          verificationType,
          verificationDoc,
          companyDetails,
          contactType,
          openingHours,
          currency,
          category,
        });
        break;
      case "client":
        await entityManager.save(ClientAdditionalInfo, {
          userId,
          verificationType,
          verificationDoc,
          residenceDoc,
        });
        break;
      case "specialist":
        const specialistInfo = await entityManager.save(
          SpecialistAdditionalInfo,
          {
            userId,
            experienceLevel,
            verificationType,
            verificationDoc,
            pastClients,
            contactType,
            preferContactedTime,
            currency,
            category,
          }
        );

        if (
          Array.isArray(professionalAffiliations) &&
          professionalAffiliations.length > 0
        ) {
          await entityManager.delete(ProfessionalAffiliation, {
            specialistAdditionalInfo: specialistInfo,
          });

          await entityManager.save(
            ProfessionalAffiliation,
            professionalAffiliations.map((affiliation: any) => ({
              title: affiliation.title,
              memberSince: affiliation.memberSince,
              licenceNumber: affiliation.licenceNumber,
              description: affiliation.description,
              specialistAdditionalInfo: specialistInfo,
              displayOrder: affiliation.displayOrder || null,
            }))
          );
        }

        if (pastClients && pastClients.length) {
          await updateUsersPastClient({ entityManager })({
            userId,
            pastClients,
          });
          try {
            pastClients.map(async (pastClient) => {
              await sendMail({
                identifier: TEMPLATES.PAST_CLIENT_REVIEW,
                data: {
                  AddedBy: `${user.firstName} ${user.lastName || ""}`.trim(),
                  clientName: `${pastClient.name}`.trim(),
                  reviewLink: `${process.env.FRONTEND_URL}/add-review`,
                },
                subject: `${user.firstName} ${user.lastName || ""} ${SUBJECTS.PAST_CLIENT_REVIEW
                  }`,
                to: pastClient.email,
              });
              await sendWhatsAppAlert(
                {
                  phoneNumber: pastClient.phoneNumber,
                  template: "ADD_PAST_CLIENT",
                  receiverName: `${pastClient.name}`.trim(), // receiver_name
                  appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/profile`
                }
              );
            });
          } catch (emailError) {
            console.error("Failed to notify the client:", emailError);
          }
        }
        break;
      default:
        throw Error("User type not supported");
    }
    return await findUserOrFail({ entityManager })(userId);
  };
}

export function updateUserStatus({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async ({ user }: { user: User }) => {
    const {
      id,
      userType,
      clientAdditionalInfo,
      contractorAdditionalInfo,
      vendorAdditionalInfo,
      specialistAdditionalInfo,
      status,
    } = user;

    let toBeUpdated = status;
    switch (userType) {
      case "contractor":
        if (user.status === STATUS.REGISTERED) {
          toBeUpdated = STATUS.UNVERIFIED;
        }
        if (
          user.pastClients.length >= 2 &&
          contractorAdditionalInfo.verificationDoc &&
          contractorAdditionalInfo.verificationType
        ) {
          toBeUpdated = STATUS.VERIFIED;
        }
        break;
      case "vendor":
        if (user.status === STATUS.REGISTERED) {
          toBeUpdated = STATUS.UNVERIFIED;
        }
        if (
          vendorAdditionalInfo.verificationDoc &&
          vendorAdditionalInfo.verificationType
        ) {
          toBeUpdated = STATUS.VERIFIED;
        }
        break;
      case "client":
        if (user.status === STATUS.REGISTERED) {
          toBeUpdated = STATUS.UNVERIFIED;
        }
        if (
          clientAdditionalInfo.verificationDoc &&
          clientAdditionalInfo.verificationType &&
          clientAdditionalInfo.residenceDoc
        ) {
          toBeUpdated = STATUS.VERIFIED;
        }
        break;
      case "specialist":
        if (user.status === STATUS.REGISTERED) {
          toBeUpdated = STATUS.UNVERIFIED;
        }
        if (
          user.pastClients.length >= 2 &&
          specialistAdditionalInfo.verificationDoc &&
          specialistAdditionalInfo.verificationType
        ) {
          toBeUpdated = STATUS.VERIFIED;
        }
        break;
      default:
        throw Error(`${userType} User type not supported`);
    }
    await entityManager.update(User, { id }, { status: toBeUpdated });
    await findUserOrFail({ entityManager })(user.id);
  };
}

export function updateUserStripeStatus(
  {
    entityManager,
  }: {
    entityManager: EntityManager;
  },
  userId: number
) {
  const user = findUser({ entityManager })(userId);
  if (!user) {
    throw new Error("User not found");
  }
  return entityManager.update(
    User,
    { id: userId },
    { stripeAccountActive: true }
  );
}

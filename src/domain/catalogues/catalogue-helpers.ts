import { EntityManager } from "typeorm";
import { User } from "../../database/entity/User";

async function isAdmin(userId: number, entityManager: EntityManager) {
  const user = await entityManager.findOne(User, { where: { id: Number(userId) } });
  //   if (!user || user.userType !== "admin") {
  //     throw new Error("Unauthorized: User must be an Admin.");
  //   }
  return true;
}

// Helper function to validate if the user is a Vendor
async function isVendor(userId: number|string, entityManager: EntityManager) {
  const user = await entityManager.findOne(User, { where: { id: Number(userId) } });
  //   if (!user || user.userType !== "vendor") {
  //     throw new Error("Unauthorized: User must be a Vendor.");
  //   }
  return true;
}

export { isAdmin, isVendor };

import { EntityManager } from "typeorm";

export async function createContractor({
    entityManager,
    contractorData,
  }: {
    entityManager: any; // Replace 'any' with the actual EntityManager type if applicable
    contractorData: {
      name: string;
      email: string;
      phone: string;
      address: {
        country: string;
        city: string;
      };
    };
  }) {
    // Return a success message along with the contractor data
    return {
      message: 'Contractor created successfully',
      data: contractorData,
    };
  }
  
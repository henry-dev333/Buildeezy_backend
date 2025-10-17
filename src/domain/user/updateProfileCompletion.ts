import { EntityManager } from "typeorm";
import { User } from "../../database/entity/User";
import { PortfolioProject } from "../../database/entity/PortfolioProject";
import { ProfileDesign } from "../../database/entity/ProfileDesign";
import { ProfileSkill } from "../../database/entity/ProfileSkills";
import { ProfileCertification } from "../../database/entity/ProfileCertification";

/**
 * Profile completion percentage calculation service
 * Matches the frontend calculation logic to ensure consistency
 * between UI display and backend data
 */
export async function updateProfileCompletionPercentage({
  entityManager,
  userId,
}: {
  entityManager: EntityManager;
  userId: number;
}): Promise<number> {
  try {
    // Get user with all related data
    const user = await entityManager.findOne(User, {
      where: { id: userId },
      relations: [
        'profileDesign',
        'pastClients', 
        'contractorAdditionalInfo',
        'specialistAdditionalInfo', 
        'vendorAdditionalInfo'
      ],
    });

    if (!user) {
      throw new Error(`User with id ${userId} not found`);
    }

    // Get additional data needed for calculation
    const [portfolioCount, skillsCount, certificationsCount] = await Promise.all([
      entityManager.count(PortfolioProject, {
        where: { user: { id: userId } },
      }),
      entityManager.count(ProfileSkill, {
        where: { userId: userId },
      }),
      entityManager.count(ProfileCertification, {
        where: { userId: userId },
      }),
    ]);

    let completedFields = 0;
    let totalFields = 0;

    // Define user type helpers
    const isProfessionalType = user.userType === 'vendor' || 
                               user.userType === 'contractor' || 
                               user.userType === 'specialist' ||
                               user.userType === 'Contracting Companies' ||
                               user.userType === 'Professionals';

    const requiresPastClients = user.userType === 'contractor' || 
                                user.userType === 'specialist' ||
                                user.userType === 'Contracting Companies' ||
                                user.userType === 'Professionals';

    // 1. Basic Profile Fields (Required fields - matches frontend logic)
    const basicRequiredFields = [
      { id: 'firstName', value: user.firstName?.trim() },
      { id: 'lastName', value: user.lastName?.trim() },
      { id: 'description', value: user.description?.trim() },
      { id: 'email', value: user.email?.trim() },
      { id: 'phoneNumber', value: user.phoneNumber?.trim() },
      { id: 'country', value: user.country },
      { id: 'city', value: user.city },
    ];

    basicRequiredFields.forEach(field => {
      totalFields += 1;
      if (field.value && field.value !== '') {
        completedFields += 1;
      }
    });

    // Category field (required for vendors, contractors, specialists)
    if (isProfessionalType) {
      totalFields += 1;
      // Category can be in user table directly or in additionalInfo
      const category = user.contractorAdditionalInfo?.category || 
                      user.specialistAdditionalInfo?.category || 
                      user.vendorAdditionalInfo?.category;
      if (category && category.trim() !== '') {
        completedFields += 1;
      }
    }

    // Additional required fields for contractors/specialists
    if (user.userType === 'contractor' || 
        user.userType === 'specialist' ||
        user.userType === 'Contracting Companies' ||
        user.userType === 'Professionals') {
      
      // Contact type and preferred contact time, currency (3 fields)
      const additionalInfo = user.contractorAdditionalInfo || user.specialistAdditionalInfo;
      
      totalFields += 3; // contactType, preferContactedTime, currency
      
      if (additionalInfo?.contactType && Array.isArray(additionalInfo.contactType) && additionalInfo.contactType.length > 0) {
        completedFields += 1;
      }
      if (additionalInfo?.preferContactedTime && Array.isArray(additionalInfo.preferContactedTime) && additionalInfo.preferContactedTime.length > 0) {
        completedFields += 1;
      }
      if (additionalInfo?.currency && Array.isArray(additionalInfo.currency) && additionalInfo.currency.length > 0) {
        completedFields += 1;
      }
    }

    // Additional required fields for vendors
    if (user.userType === 'vendor') {
      totalFields += 3; // sellingProductType, isDeliver, contactType
      
      const vendorInfo = user.vendorAdditionalInfo;
      
      if (vendorInfo?.sellingProductType && Array.isArray(vendorInfo.sellingProductType) && vendorInfo.sellingProductType.length > 0) {
        completedFields += 1;
      }
      if (vendorInfo?.isDeliver && vendorInfo.isDeliver !== '') {
        completedFields += 1;
      }
      if (vendorInfo?.contactType && Array.isArray(vendorInfo.contactType) && vendorInfo.contactType.length > 0) {
        completedFields += 1;
      }
    }

    // 2. Profile Photo Requirement
    totalFields += 1;
    if (user.avatar && 
        user.avatar !== '' && 
        !user.avatar.includes('/default.png') && 
        !user.avatar.includes('/dafault.png')) {
      completedFields += 1;
    }

    // 3. Design Requirements (Banner)
    totalFields += 1;
    if (user.profileDesign?.layoutBanner?.trim()) {
      completedFields += 1;
    }

    // 4. Content Requirements
    // Skills
    totalFields += 1;
    if (skillsCount > 0) {
      completedFields += 1;
    }

    // Certifications
    totalFields += 1;
    if (certificationsCount > 0) {
      completedFields += 1;
    }

    // Intro Video
    totalFields += 1;
    if (user.profileDesign?.contentIntroVideo?.trim()) {
      completedFields += 1;
    }

    // 5. Portfolio Requirements (for vendors, contractors, specialists)
    if (isProfessionalType) {
      totalFields += 1;
      if (portfolioCount >= 1) {
        completedFields += 1;
      }
    }

    // 6. Past Clients Requirements (for contractors, specialists - min 2)
    if (requiresPastClients) {
      totalFields += 1;
      if (user.pastClients && user.pastClients.length >= 2) {
        completedFields += 1;
      }
    }

    // Calculate percentage
    const completionPercentage = totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;

    // Update user's completion percentage
    await entityManager.update(User, { id: userId }, {
      profileCompletionPercentage: completionPercentage
    });

    console.log(`✅ Updated profile completion for user ${userId}: ${completionPercentage}% (${completedFields}/${totalFields} fields)`);
    console.log(`   User type: ${user.userType}`);
    console.log(`   Portfolio count: ${portfolioCount}, Skills: ${skillsCount}, Certifications: ${certificationsCount}`);
    console.log(`   Past clients: ${user.pastClients?.length || 0}`);

    return completionPercentage;
  } catch (error) {
    console.error(`❌ Error updating profile completion for user ${userId}:`, error);
    // Return current percentage if update fails
    try {
      const user = await entityManager.findOne(User, { 
        where: { id: userId },
        select: ['profileCompletionPercentage']
      });
      return user?.profileCompletionPercentage || 0;
    } catch {
      return 0;
    }
  }
}
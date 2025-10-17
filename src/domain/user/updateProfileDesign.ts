import { EntityManager } from "typeorm";
import { ProfileDesign as ProfileDesignPayload } from "./interface/profileDesign.interface";
import { ProfileDesign } from "../../database/entity/ProfileDesign";
import { ProfileFaq } from "../../database/entity/ProfileFaq";
import { ProfileSkill } from "../../database/entity/ProfileSkills";
import { ReferenceData } from "../../database/entity/ReferenceData";
import { ProfileAward } from "../../database/entity/ProfileAwards";
import { ProfileCertification } from "../../database/entity/ProfileCertification";
import { User } from "../../database/entity/User";
import { Rating } from "../../database/entity/Rating"; // Add this import

export async function updateProfileDesign({
  entityManager,
  profileDesign,
  userId
}: {
  entityManager: EntityManager;
  profileDesign: ProfileDesignPayload;
  userId: number;
}) {

  // Update ProfileDesign table
  const profileDesignRepo = entityManager.getRepository(ProfileDesign);
  let userProfileDesign = await profileDesignRepo.findOne({ where: { userId } });

  if (!userProfileDesign) {
    userProfileDesign = profileDesignRepo.create({ userId });
  }

  if (profileDesign.layout) {
    userProfileDesign.layoutBanner =
      profileDesign.layout.banner !== undefined ? profileDesign.layout.banner : userProfileDesign.layoutBanner;
    userProfileDesign.layoutTheme =
      profileDesign.layout.theme !== undefined ? profileDesign.layout.theme : userProfileDesign.layoutTheme;
    userProfileDesign.layoutFont =
      profileDesign.layout.font !== undefined ? profileDesign.layout.font : userProfileDesign.layoutFont;
  }

  if (profileDesign.content) {
    userProfileDesign.contentSlogan =
      profileDesign.content.slogan !== undefined ? profileDesign.content.slogan : userProfileDesign.contentSlogan;
    userProfileDesign.contentIntroVideo =
      profileDesign.content.introVideo !== undefined
        ? profileDesign.content.introVideo
        : userProfileDesign.contentIntroVideo;
  }

  // ENHANCED: Handle highlight review update
  if (profileDesign.engagement) {
    const newHighlightReviewId = profileDesign.engagement.highlightReview;
    const oldHighlightReviewId = userProfileDesign.engagementHighlightReview;

    // Update profile design
    userProfileDesign.engagementHighlightReview =
      newHighlightReviewId !== undefined
        ? newHighlightReviewId
        : userProfileDesign.engagementHighlightReview;
    userProfileDesign.engagementCTA =
      profileDesign.engagement.callToAction !== undefined
        ? profileDesign.engagement.callToAction
        : userProfileDesign.engagementCTA;

    // NEW: Update Rating table highlight flags when highlight review changes
    if (newHighlightReviewId !== undefined && newHighlightReviewId !== oldHighlightReviewId) {
      const ratingRepo = entityManager.getRepository(Rating);
      
      console.log(`🔍 [HIGHLIGHT UPDATE] User ${userId}: Old highlight ${oldHighlightReviewId} -> New highlight ${newHighlightReviewId}`);

      // First, remove highlight from all reviews for this user
      await entityManager.transaction(async (transactionManager) => {
        // Remove highlight from all existing reviews for this user
        // For contractors: reviews where they are the target (client_reviewing_contractor)
        // For clients: reviews where they are the target (contractor_reviewing_client)
        await transactionManager.query(
          `UPDATE ratings SET highlight = false 
           WHERE (contractor_id = ? OR client_id = ?)`,
          [userId, userId]
        );

        // Set highlight for the new review if specified
        if (newHighlightReviewId && newHighlightReviewId !== '' && newHighlightReviewId !== 'null') {
          const reviewId = parseInt(newHighlightReviewId);
          if (!isNaN(reviewId)) {
            const updateResult = await transactionManager.query(
              `UPDATE ratings SET highlight = true 
               WHERE id = ? AND (contractor_id = ? OR client_id = ?)`,
              [reviewId, userId, userId]
            );
            
            console.log(`🔍 [HIGHLIGHT UPDATE] Set highlight=true for review ${reviewId}, affected rows: ${updateResult.affectedRows || updateResult.changedRows || 0}`);
          }
        }
      });
    }
  }

  if (profileDesign.interactive) {
    userProfileDesign.interactiveApproach =
      profileDesign.interactive.approach !== undefined
        ? profileDesign.interactive.approach
        : userProfileDesign.interactiveApproach;
  }

  await profileDesignRepo.save(userProfileDesign);

  // Update ProfileFaq table
  if (profileDesign.interactive?.faq) {
    const profileFaqRepo = entityManager.getRepository(ProfileFaq);

    // Remove existing FAQs related to the user
    await profileFaqRepo.delete({ userId });

    // Add new FAQs
    const faqs = profileDesign.interactive.faq.map((faq) =>
      profileFaqRepo.create({
        userId,
        question: faq.question,
        answer: faq.answer,
        displayOrder: faq.displayOrder,
      })
    );

    await profileFaqRepo.save(faqs);
  }

  // Update ProfileSkill table
  if (profileDesign.content?.skills) {
    const profileSkillRepo = entityManager.getRepository(ProfileSkill);
    const referenceDataRepo = entityManager.getRepository(ReferenceData);

    // Remove existing skills for the user
    await profileSkillRepo.delete({ userId });

    // Add new skills
    const skills = await Promise.all(
      profileDesign.content.skills.map(async (skillName) => {
        // Find or create the skill in ReferenceData
        let skillEntity = await referenceDataRepo.findOne({
          where: { type: "skill", label: skillName },
        });

        if (!skillEntity) {
          skillEntity = referenceDataRepo.create({
            type: "skill",
            label: skillName,
          });
          await referenceDataRepo.save(skillEntity);
        }

        return profileSkillRepo.create({
          userId,
          skill: skillEntity,
        });
      })
    );

    await profileSkillRepo.save(skills);
  }

  // Update ProfileAward table
  if (profileDesign.content?.awards) {
    const profileAwardRepo = entityManager.getRepository(ProfileAward);

    // Remove existing awards for the user
    await profileAwardRepo.delete({ userId });

    // Add new awards
    const awards = profileDesign.content.awards.map((award) =>
      profileAwardRepo.create({
        userId,
        title: award.title,
        year: Number(award.year),
      })
    );

    await profileAwardRepo.save(awards);
  }

  // Update ProfileCertification table
  if (profileDesign.content?.certifications) {
    const profileCertificationRepo = entityManager.getRepository(ProfileCertification);
    const referenceDataRepo = entityManager.getRepository(ReferenceData);

    // Remove existing certifications for the user
    await profileCertificationRepo.delete({ userId });

    // Add new certifications
    const certifications = await Promise.all(
      profileDesign.content.certifications.map(async (certification) => {
        // Find or create the organization in ReferenceData
        let organizationEntity = await referenceDataRepo.findOne({
          where: { type: "organization", label: certification.organization.label },
        });

        if (!organizationEntity) {
          organizationEntity = referenceDataRepo.create({
            type: "organization",
            label: certification.organization.label,
            extraData: {
              id: certification.organization.id,
            }, // Store the original `id` if useful
          });
          await referenceDataRepo.save(organizationEntity);
        }

        return profileCertificationRepo.create({
          userId,
          title: certification.title,
          year: Number(certification.year),
          organization: organizationEntity,
        });
      })
    );

    await profileCertificationRepo.save(certifications);
  }

  // Get the updated profile design information
  const userRepo = entityManager.getRepository(User);
  const user = await userRepo.findOne({
    where: { id: userId },
    relations: [
      "profileSkills",
      "profileSkills.skill",
      "profileFaqs",
      "profileAwards",
      "profileCertifications",
      "profileCertifications.organization",
      "profileDesign",
    ],
  });

  if (!user) {
    throw new Error(`User with id ${userId} not found`);
  }

  const skills: string[] =
    user.profileSkills?.map((profileSkill) => profileSkill.skill.label) ?? []

  const {
    profileDesign: {
      layoutBanner = null,
      layoutTheme = null,
      layoutFont = null,
      contentSlogan = null,
      contentIntroVideo = null,
      engagementHighlightReview = null,
      engagementCTA = null,
      interactiveApproach = null,
    } = {},
    profileFaqs = null,
    profileAwards = null,
    profileCertifications = null,
  } = user;
  
  return {
    layout: {
      banner: layoutBanner,
      theme: layoutTheme,
      font: layoutFont,
    },
    content: {
      slogan: contentSlogan,
      introVideo: contentIntroVideo,
      skills: skills,
      certifications: profileCertifications,
      awards: profileAwards,
    },
    engagement: {
      highlightReview: engagementHighlightReview,
      callToAction: engagementCTA,
    },
    interactive: {
      approach: interactiveApproach,
      faq: profileFaqs,
    },
  };
}
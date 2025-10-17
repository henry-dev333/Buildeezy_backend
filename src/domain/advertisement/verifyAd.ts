import { EntityManager } from "typeorm";
import { isImageExplicitFromS3 } from "../../videoAnalysis/image-labels";
import { analyzeVideoLabelsFromS3 } from "../../videoAnalysis/video-labels";
import { approveAd, rejectAd } from "../admin/ads";
import { findAdsById } from "../admin/advertisements";
import { config } from "../token/key";

export function verifyAd({ entityManager }: { entityManager: EntityManager }) {
  return async ({
    adId,
  }: {
    adId: string;
  }) => {
    console.log("🔍 [Verify Advertisement] Starting verification for advertisement:", adId);

    const targetAds = await findAdsById({ entityManager })(adId);

    if (!targetAds) {
      throw new Error("Advertisement not found");
    }

    const { documents, logo, banner } = targetAds;
    
    console.log("📊 [Verify Advertisement] Found advertisement with:", {
      documentsCount: documents?.length || 0,
      hasLogo: !!logo,
      hasBanner: !!banner
    });

    // check Google Vision explicit content against documents
    console.log("🔍 [Verify Advertisement] Analyzing documents for explicit content...");
    const documentsExplicit: { [key: string]: { reason: string } } = {};
    
    if (documents && documents.length > 0) {
      for (let document of documents) {
        console.log(`📄 [Verify Advertisement] Analyzing document: ${document}`);
        
        let isExplicit = false, reason = "";
        
        // check if document is a video
        if (checkIfVideoDocument(document)) {
          console.log(`🎥 [Verify Advertisement] Processing video document: ${document}`);
          const analysisResult = await analyzeVideoLabelsFromS3(
            document,
            config.userUploadBucket
          );
          console.log(`🎥 [Verify Advertisement] Video analysis result for ${document}: explicit=${analysisResult.explicitContentPresent}`);
          isExplicit = analysisResult.explicitContentPresent;
          reason = "Video contains explicit content";
        }
        // check if document is an image
        else if (checkIfImageDocument(document)) {
          console.log(`🖼️ [Verify Advertisement] Processing image document: ${document}`);
          const { explicit, reasons } = await isImageExplicitFromS3(document, config.userUploadBucket);
          console.log(`🖼️ [Verify Advertisement] Image analysis result for ${document}: explicit=${explicit}`);
          isExplicit = explicit;
          reason = reasons?.join(", ");
        } else {
          console.log(`❓ [Verify Advertisement] Unknown document type for: ${document}`);
          isExplicit = false;
          reason = "";
        }
        
        if(isExplicit) {
          documentsExplicit[document] = { reason };
        }
      }
    }

    console.log("🎥 [Verify Advertisement] Documents explicit content:", documentsExplicit);
    
    if(banner) {
      // check Google Vision explicit content against base64 banner
      console.log("🎨 [Verify Advertisement] Analyzing banner for explicit content...");
      const { explicit: bannerExplicit, reasons: bannerReasons } = await isImageExplicitFromS3(banner, config.userUploadBucket);
      console.log("🎨 [Verify Advertisement] Banner analysis result:", { explicit: bannerExplicit });
      if(bannerExplicit) {
        documentsExplicit[banner] = { reason: bannerReasons?.join(", ") };
      }
    }
    
    if(logo) {
      // check Google Vision explicit content against logo
      console.log("🏷️ [Verify Advertisement] Analyzing logo for explicit content...");
      const { explicit: logoExplicit, reasons: logoReasons } = await isImageExplicitFromS3(
        logo,
        config.userUploadBucket
      );
      console.log("🏷️ [Verify Advertisement] Logo analysis result:", { explicit: logoExplicit });
      if(logoExplicit) {
        documentsExplicit[logo] = { reason: logoReasons?.join(", ") };
      }
    }

    // Check if any content has explicit material
    const hasExplicitContent = Object.values(documentsExplicit).some(document => document.reason);
    
    console.log("📋 [Verify Advertisement] Analysis summary:", {
      documentsExplicit: documentsExplicit,
      hasExplicitContent
    });
    
    if (hasExplicitContent) {
      // Do nothing if explicit content is found
      console.log("🚫 [Verify Advertisement] Explicit content detected, advertisement not approved");
      await rejectAd(entityManager, adId, documentsExplicit);

      return {
        approved: false,
        message: "Explicit content detected, advertisement not approved",
        explicitContent: documentsExplicit
      };
    } else {
      // If no explicit content, approve the advertisement
      console.log("✅ [Verify Advertisement] No explicit content detected, approving advertisement...");
      await approveAd(entityManager, adId);
      console.log("✅ [Verify Advertisement] Advertisement approved successfully");

      return {
        approved: true,
        message: "No explicit content detected, advertisement approved"
      };
    }
  };
}

function checkIfVideoDocument(document: string) {
  return document.split(".").pop() === "mp4";
}

function checkIfImageDocument(document: string) {
  return (
    document.split(".").pop() === "png" ||
    document.split(".").pop() === "jpg" ||
    document.split(".").pop() === "webp" ||
    document.split(".").pop() === "jpeg"
  );
}

import { S3 } from 'aws-sdk';
import axios from "axios";
import { createWriteStream, unlinkSync } from 'fs';
import fs from 'fs/promises';
import { GoogleAuth } from "google-auth-library";
import { tmpdir } from 'os';
import { join } from 'path';

const VISION_API_URL = "https://vision.googleapis.com/v1/images:annotate";

const reasons = {
  adult: "Adult content detected",
  violence: "Violence content detected",
  racy: "Racy content detected",
  medical: "Medical content detected",
  spoof: "Spoof content detected",
}
const levels = {
  adult: ["VERY_LIKELY"],
  violence: ["LIKELY", "VERY_LIKELY"],
  racy: ["VERY_LIKELY"],
  medical: ["POSSIBLE", "LIKELY", "VERY_LIKELY"],
  spoof:  ["POSSIBLE", "LIKELY", "VERY_LIKELY"],
}

export async function isImageExplicit(imageFilePath: string, isBase64: boolean = false) {
  let imageBuffer;
  if (isBase64) {
    imageBuffer = imageFilePath.split(",")[1];
  } else {
    imageBuffer = await fs.readFile(imageFilePath);
  }
  const base64Image = imageBuffer.toString("base64");
  // Automatically uses GOOGLE_APPLICATION_CREDENTIALS environment variable for credentials

  const auth = new GoogleAuth({
    scopes: "https://www.googleapis.com/auth/cloud-platform",
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  const token = tokenResponse?.token;

  if (!token) {
    throw new Error("Failed to obtain Google API access token.");
  }

  // Construct request body for SafeSearch detection
  const requestBody = {
    requests: [
      {
        image: { content: base64Image },
        features: [{ type: "SAFE_SEARCH_DETECTION" }],
      },
    ],
  };

  // Make request to Vision API
  const response = await axios.post(VISION_API_URL, requestBody, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  

  const annotation = response.data.responses[0]?.safeSearchAnnotation;

  // Levels: VERY_UNLIKELY, UNLIKELY, POSSIBLE, LIKELY, VERY_LIKELY
  // Set threshold: flag as explicit if POSSIBLE or more (you can adjust as needed)

  const categories = {
    adult: annotation?.adult,
    violence: annotation?.violence,
    racy: annotation?.racy,
    medical: annotation?.medical,
    spoof: annotation?.spoof,
  };

  const explicit =
    levels.adult.includes(categories.adult) ||
    levels.violence.includes(categories.violence) ||
    levels.racy.includes(categories.racy);

  return {
    explicit,
    categories,
  };
}

export async function isImageExplicitFromS3(imageFilePath: string, bucket: string, shouldDeleteExplicitContent: boolean = true) {
  const s3 = new S3();
  
  // Create a temporary file path
  const tempFilePath = join(tmpdir(), `temp-image-${Date.now()}`);
  
  try {
    // Download file from S3 to temp location
    const writeStream = createWriteStream(tempFilePath);
    const s3Stream = s3.getObject({ Bucket: bucket, Key: imageFilePath }).createReadStream();
    
    await new Promise((resolve, reject) => {
      s3Stream.pipe(writeStream)
        .on('finish', resolve)
        .on('error', (error) => {
          console.error('Error downloading image from S3:', error);
          reject(new Error('Error downloading image from S3'));
        });
    });

    // Process image using existing logic
    const imageBuffer = await fs.readFile(tempFilePath);
    const base64Image = imageBuffer.toString("base64");
    
    // Automatically uses GOOGLE_APPLICATION_CREDENTIALS environment variable for credentials
    const auth = new GoogleAuth({
      scopes: "https://www.googleapis.com/auth/cloud-platform",
    });
    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();
    const token = tokenResponse?.token;

    if (!token) {
      throw new Error("Failed to obtain Google API access token.");
    }

    // Construct request body for SafeSearch detection
    const requestBody = {
      requests: [
        {
          image: { content: base64Image },
          features: [{ type: "SAFE_SEARCH_DETECTION" }],
        },
      ],
    };

    // Make request to Vision API
    const response = await axios.post(VISION_API_URL, requestBody, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const annotation = response.data.responses[0]?.safeSearchAnnotation;

    // Levels: VERY_UNLIKELY, UNLIKELY, POSSIBLE, LIKELY, VERY_LIKELY
    // Set threshold: flag as explicit if POSSIBLE or more (you can adjust as needed)

    const categories = {
      adult: annotation?.adult,
      violence: annotation?.violence,
      racy: annotation?.racy,
      medical: annotation?.medical,
      spoof: annotation?.spoof,
    };

    const explicit =
      levels.adult.includes(categories.adult) ||
      levels.violence.includes(categories.violence) ||
      levels.racy.includes(categories.racy);


    // delete explicit image from S3 if detected
    if(shouldDeleteExplicitContent && explicit) {
      console.log('🖼️ Deleting explicit image from S3');
      await s3.deleteObject({ Bucket: bucket, Key: imageFilePath }).promise();
      console.log('🖼️ Explicit image deleted from S3');
    }

    return {
      explicit,
      reasons: [
        ...(levels.adult.includes(categories.adult) ? [reasons.adult] : []),
        ...(levels.violence.includes(categories.violence) ? [reasons.violence] : []),
        ...(levels.racy.includes(categories.racy) ? [reasons.racy] : []),
      ]
    };
  }
  catch (error) {
    console.error('Error analyzing image labels from S3:', error);
    throw error;
  }
  finally {
    // Clean up: Delete temporary file
    try {
      unlinkSync(tempFilePath);
    } catch (err) {
      console.error('Error cleaning up temporary file:', err);
    }
  }
}
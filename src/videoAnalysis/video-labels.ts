// video-labels.ts
import { VideoIntelligenceServiceClient, protos } from '@google-cloud/video-intelligence';
import { S3 } from 'aws-sdk';
import { createWriteStream, readFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

export async function analyzeVideoLabels(filePath: string) {
  const client = new VideoIntelligenceServiceClient();
  const videoBuffer = readFileSync(filePath);
  const base64Video = videoBuffer.toString('base64');

  const request: protos.google.cloud.videointelligence.v1.IAnnotateVideoRequest = {
    inputContent: base64Video,
    features: [
        protos.google.cloud.videointelligence.v1.Feature.LABEL_DETECTION,
        protos.google.cloud.videointelligence.v1.Feature.EXPLICIT_CONTENT_DETECTION
    ],
  };

  const [operation] = await client.annotateVideo(request);
  const [operationResult] = await operation.promise();

  // Extract labels
  const annotationResults = operationResult.annotationResults?.[0];
  const labels = annotationResults?.segmentLabelAnnotations?.map(label => ({
    description: label.entity?.description || '',
    categories: label.categoryEntities?.map(cat => cat.description) || [],
  })) || [];
  
  const explicitAnnotation = annotationResults?.explicitAnnotation;
  const explicitContentFrames = explicitAnnotation?.frames ?? [];
  const explicitContentPresent = explicitContentFrames.some(
    f => typeof f.pornographyLikelihood === 'number' && f.pornographyLikelihood >= 4
  );

  return {
    labels,
    explicitContentPresent
  } 
}

export async function analyzeVideoLabelsFromS3(s3Key: string, bucket: string, shouldDeleteExplicitContent: boolean = true) {
  console.log('🎥 Analyzing video labels from S3:', s3Key, bucket);
  const client = new VideoIntelligenceServiceClient();
  const s3 = new S3();
  
  // Create a temporary file path
  const tempFilePath = join(tmpdir(), `temp-video-${Date.now()}`);
  try {
    // Download file from S3 to temp location
    const writeStream = createWriteStream(tempFilePath, {
      highWaterMark: 1024 * 1024
    });
    const s3Stream = s3.getObject({ Bucket: bucket, Key: s3Key }).createReadStream();
    
    console.log('🎥 Downloading video from S3 to temp file');
    await new Promise((resolve, reject) => {
      writeStream.on('error', (error) => {
        console.log('🎥 Error downloading video from S3:', error);
        reject(new Error('Error downloading video from S3'));
      })
      s3Stream
        .on('error', (error) => {
          console.log('🎥 Error downloading video from S3:', error);
          reject(new Error('Error downloading video from S3'));
        })
        .pipe(writeStream)
        .on('finish', () => {
          console.log('🎥 Successfully downloaded video from S3 to temp file');
          resolve(undefined);
        })
      
    });

    // Process video using existing logic
    console.log('🎥 Reading video file into buffer');
    const videoBuffer = readFileSync(tempFilePath);
    
    const base64Video = videoBuffer.toString('base64');
    console.log('🎥 Converted video to base64, length:', base64Video.length);

    const request: protos.google.cloud.videointelligence.v1.IAnnotateVideoRequest = {
      inputContent: base64Video,
      features: [
        protos.google.cloud.videointelligence.v1.Feature.LABEL_DETECTION,
        protos.google.cloud.videointelligence.v1.Feature.EXPLICIT_CONTENT_DETECTION
      ],
    };

    const [operation] = await client.annotateVideo(request);
    console.log('🎥 Video analysis operation initiated, waiting for results...');
        
    const [operationResult] = await operation.promise();
    console.log('🎥 Video analysis completed');

    // Extract labels
    const annotationResults = operationResult.annotationResults?.[0];
    const labels = annotationResults?.segmentLabelAnnotations?.map(label => ({
      description: label.entity?.description || '',
      categories: label.categoryEntities?.map(cat => cat.description) || [],
    })) || [];
    console.log('🎥 Extracted labels count:', labels.length);
    console.log('🎥 Extracted labels:', labels);
    const explicitAnnotation = annotationResults?.explicitAnnotation;
    const explicitContentFrames = explicitAnnotation?.frames ?? [];
    console.log('🎥 Explicit content frames count:', explicitContentFrames.length);
    const explicitContentPresent = explicitContentFrames.some(
      f => typeof f.pornographyLikelihood === 'number' && f.pornographyLikelihood >= 4
    );
    console.log('🎥 Explicit content present:', explicitContentPresent);

    // delete explicit video from S3 if detected
    if(shouldDeleteExplicitContent && explicitContentPresent) {
      console.log('🎥 Deleting explicit video from S3');
      await s3.deleteObject({ Bucket: bucket, Key: s3Key }).promise();
      console.log('🎥 Explicit video deleted from S3');
    }

    return {
      labels,
      explicitContentPresent
    };
  }
  catch (error) {
    console.error('🎥 Error analyzing video labels from S3:', error);
    throw error;
  }
   finally {
    // Clean up: Delete temporary file
    try {
      unlinkSync(tempFilePath);
    } catch (err) {
      console.error('🎥 Error cleaning up temporary file:', err);
    }
  }
}
import * as AWS from "aws-sdk";
import { createReadStream } from "fs";
import { config } from "../token/key";
import * as formidable from "formidable";
import fs from "fs";
import { EntityManager, In } from "typeorm";
import { Documents } from "../../database/entity/Documents";

export { uploadToS3, deleteFile, moveAndDeleteFiles, generateFileName };
AWS.config.update({
  accessKeyId: config.awsAccessKeyId,
  secretAccessKey: config.awsSecretAccessKey,
  region: config.awsRegion,
});

const bucketName = config.userUploadBucket;

const s3 = new AWS.S3();

async function uploadToS3({
  key,
  filePath,
  contentType,
}: {
  key: string;
  filePath: string;
  contentType: string;
}): Promise<AWS.S3.ManagedUpload.SendData> {
  const params: AWS.S3.PutObjectRequest = {
    Bucket: bucketName,
    Key: key,
    Body: createReadStream(filePath),
    ContentType: contentType,
  };

  const upload = s3.upload(params);

  const result = await upload.promise();

  return result;
}

// Upload formidable.File[] and return pre-signed URLs
export async function uploadToS3WithPresignedUrl(
  files: formidable.File[]
): Promise<string[]> {
  try {
    const uploadPromises = files.map(async (file) => {
      const key = `emails/${Date.now()}-${file.originalFilename || "unnamed"}`;

      const uploadParams = {
        Bucket: bucketName,
        Key: key,
        Body: fs.readFileSync(file.filepath),
        ContentType: file.mimetype || "application/octet-stream",
      };

      await s3.upload(uploadParams).promise();

      const presignedUrl = s3.getSignedUrl("getObject", {
        Bucket: bucketName,
        Key: key,
        Expires: 7 * 24 * 60 * 60, // 7 days
      });

      return presignedUrl;
    });

    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error("Error uploading files to S3 with pre-signed URLs:", error);
    throw new Error(`Failed to upload files: ${error.message}`);
  }
}

async function moveAndDeleteFiles({
  oldFolder,
  newFolder,
}: {
  oldFolder: string;
  newFolder: string;
}): Promise<void> {
  const s3 = new AWS.S3();

  const listParams = {
    Bucket: bucketName,
    Prefix: oldFolder,
  };

  const objects: AWS.S3.ListObjectsV2Output = await s3
    .listObjectsV2(listParams)
    .promise();

  if (objects.Contents && objects.Contents.length > 0) {
    const movePromises = objects.Contents.map(async (object: AWS.S3.Object) => {
      const copyParams = {
        Bucket: bucketName,
        CopySource: `${bucketName}/${object.Key}`,
        Key: object.Key!.replace(oldFolder, newFolder),
      };
      await s3.copyObject(copyParams).promise();

      const deleteParams = {
        Bucket: bucketName,
        Key: object.Key!,
      };
      await s3.deleteObject(deleteParams).promise();
    });

    await Promise.all(movePromises);
  }
}

async function deleteFile({ key }: { key: string }): Promise<void> {
  const s3 = new AWS.S3();

  const params = {
    Bucket: bucketName,
    Key: key,
  };

  await s3.deleteObject(params).promise();
}

function generateFileName({
  prefix,
  ext,
  includeMilliseconds = false,
}: {
  prefix: string;
  ext: string;
  includeMilliseconds: boolean;
}) {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[-T:]/g, "").slice(0, -5);
  const milliseconds = includeMilliseconds
    ? now.getMilliseconds().toString().padStart(3, "0")
    : "";
  return `${prefix}_${timestamp}${milliseconds}${ext}`;
}

export type documentArgs = {
  key: string;
  url: string;
  fileType: string;
  fileSize: number;
  authorId: number;
  fileName: string;
};

export async function createFileUpload(
  entityManager: EntityManager,
  fileData: documentArgs
) {
  const documentRepo = entityManager.getRepository(Documents);

  const docRecord = documentRepo.create({
    key: fileData.key,
    url: fileData.url,
    fileType: fileData.fileType,
    fileSize: fileData.fileSize,
    authorId: fileData.authorId,
    fileName: fileData.fileName,
  });

  return await documentRepo.save(docRecord);
}

export async function updateDocumentJob(
   entityManager: EntityManager,
   jobId: string,
   documents: number[],
) {
  const documentRepo = entityManager.getRepository(Documents);
  await documentRepo.update(
    {id : In(documents)}, 
    {jobId: jobId}
  )
}

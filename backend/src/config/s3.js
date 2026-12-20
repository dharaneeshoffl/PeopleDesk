import "dotenv/config";

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const s3 = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
});

const bucket = process.env.AWS_S3_BUCKET;

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

// Upload employee image
export const uploadEmployeeImage = async (file) => {
  if (!file) {
    throw new Error("Image is required");
  }

  const extension = extensions[file.mimetype];

  if (!extension) {
    throw new Error("Unsupported image type");
  }

  const key = `employees/${randomUUID()}${extension}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }),
  );

  return key;
};

// Generate temporary image URL
export const getEmployeeImageUrl = async (key) => {
  if (!key) return null;

  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
    {
      expiresIn: 3600,
    },
  );
};

// Delete employee image
export const deleteEmployeeImage = async (key) => {
  if (!key) return;

  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
};

export default s3;

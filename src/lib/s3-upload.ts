import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/config/s3";
import { env } from "@/config/env";

export const uploadToS3 = async (
  buffer:   Buffer,
  key:      string,
  mimeType: string
): Promise<string> => {
  await s3.send(
    new PutObjectCommand({
      Bucket:      env.AWS_S3_BUCKET,
      Key:         key,
      Body:        buffer,
      ContentType: mimeType,
    })
  );
  return `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  await s3.send(new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key }));
};

/** Extract S3 key from a full URL */
export const keyFromUrl = (url: string): string => url.split(".amazonaws.com/")[1] ?? "";

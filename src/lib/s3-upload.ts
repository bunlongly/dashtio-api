import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "@/config/s3";
import { env } from "@/config/env";

export const uploadToS3 = async (
  buffer:   Buffer,
  key:      string,
  mimeType: string
): Promise<string> => {
  const bucket = env.AWS_S3_BUCKET ?? "";
  await s3.send(
    new PutObjectCommand({
      Bucket:      bucket,
      Key:         key,
      Body:        buffer,
      ContentType: mimeType,
    })
  );
  return `https://${bucket}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  await s3.send(new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET ?? "", Key: key }));
};

/** Extract S3 key from a full URL */
export const keyFromUrl = (url: string): string => url.split(".amazonaws.com/")[1] ?? "";

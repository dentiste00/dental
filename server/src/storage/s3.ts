import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const region = process.env.AWS_REGION || 'eu-west-1';
const bucket = process.env.S3_BUCKET as string;

if (!bucket) {
  console.warn('[storage] S3_BUCKET not set');
}

export const s3 = new S3Client({ region });

export async function createPresignedPutUrl(params: {
  key: string;
  contentType?: string;
  expiresInSeconds?: number;
}) {
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType || 'application/octet-stream',
  });
  const url = await getSignedUrl(s3, command, { expiresIn: params.expiresInSeconds || 900 });
  return url;
}

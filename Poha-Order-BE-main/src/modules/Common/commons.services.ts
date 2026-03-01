import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getUploadUriResponse } from './common.schema';
const mimeTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  pdf: 'application/pdf',
} as const;
export default class CommonsService {
  private S3: S3Client; // Declare the 'S3' property

  constructor() {
    this.S3 = new S3Client({
      region: process.env.S3_REGION!,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS!,
      },
    });
  }

  async createPresignedUrl(filename: string): Promise<getUploadUriResponse> {
    const timestamp = Date.now();
    const fileExtension = filename.split('.').pop();
    const fileNameWithoutExtension = filename.replace(`.${fileExtension}`, '');

    const Key = `${timestamp}/${fileNameWithoutExtension}_${timestamp}.${fileExtension}`;
    let ext = filename.split('.').pop() as keyof typeof mimeTypes;
    if (ext) {
      ext = ext.toLowerCase() as keyof typeof mimeTypes;
    } else {
      ext = 'jpg' as const;
    }
    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME!,
      Key,
      ContentType: mimeTypes[ext] || 'application/octet-stream',
    });

    const url = await getSignedUrl(this.S3, command, {
      expiresIn: 300,
    });
    return {
      key: Key,
      uploadURL: url,
    };
  }
}

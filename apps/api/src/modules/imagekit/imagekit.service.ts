import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ImageKit } from '@imagekit/nodejs';
import { toFile } from '@imagekit/nodejs';

export interface UploadResult {
  url: string;
  fileId: string;
  name: string;
  filePath: string;
  size: number;
  fileType: string;
}

@Injectable()
export class ImageKitService {
  private readonly logger = new Logger(ImageKitService.name);
  private ik: ImageKit | null = null;

  private getPrivateKey(): string {
    const rawKey =
      process.env.IMAGEKIT_PRIVATE_KEY ||
      process.env.IMAGE_KIT_PRIVATE_KEY ||
      process.env.IMAGEKIT_SECRET_KEY ||
      process.env.IMAGEKIT_PRIVATE ||
      process.env.IMAGEKIT_KEY ||
      '';

    return rawKey.trim().replace(/^["']|["']$/g, '');
  }

  private getClient(): ImageKit {
    const privateKey = this.getPrivateKey();

    if (!privateKey) {
      this.logger.error(
        'IMAGEKIT_PRIVATE_KEY is not configured! Please set IMAGEKIT_PRIVATE_KEY in your server environment variables.',
      );
      throw new BadRequestException(
        'Image upload service is not configured. Please ensure IMAGEKIT_PRIVATE_KEY is set in Render environment variables.',
      );
    }

    if (!this.ik) {
      this.ik = new ImageKit({
        privateKey,
      });
    }

    return this.ik;
  }

  /**
   * Upload a file buffer to ImageKit.
   * Returns an UploadResult containing the public URL and fileId.
   */
  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads',
  ): Promise<UploadResult> {
    if (!file || !file.buffer) {
      throw new BadRequestException('No file provided for upload.');
    }

    // Security & Optimization: Global File Constraints
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        'File size exceeds the 5MB limit. Please compress your file before uploading.',
      );
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'application/pdf',
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed. Supported formats: JPG, PNG, WEBP, GIF, MP4, PDF.`,
      );
    }

    const safeName = (file.originalname || 'upload')
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');
    const fileName = `${Date.now()}-${safeName}`;

    try {
      const client = this.getClient();
      const blob = await toFile(file.buffer, fileName, { type: file.mimetype });

      const result = await client.files.upload({
        file: blob,
        fileName,
        folder: `/${folder}`,
        useUniqueFileName: true,
      });

      return {
        url: (result as any).url,
        fileId: (result as any).fileId,
        name: (result as any).name,
        filePath: (result as any).filePath,
        size: (result as any).size,
        fileType: (result as any).fileType,
      };
    } catch (error: any) {
      this.logger.error(`ImageKit upload failed: ${error.message}`);
      throw new BadRequestException(
        error.message?.includes('IMAGEKIT_PRIVATE_KEY')
          ? error.message
          : `Failed to upload file to ImageKit: ${error.message}`,
      );
    }
  }

  /**
   * Delete a file from ImageKit by its fileId.
   */
  async deleteFile(fileId: string, _resourceType?: string): Promise<void> {
    try {
      const client = this.getClient();
      await client.files.delete(fileId);
    } catch (error: any) {
      this.logger.error(
        `ImageKit delete failed for ${fileId}: ${error.message}`,
      );
      // Don't re-throw — a failed delete should not break the main flow
    }
  }
}

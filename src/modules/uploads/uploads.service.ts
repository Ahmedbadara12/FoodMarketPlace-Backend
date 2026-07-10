import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { UploadResult } from './interfaces/upload-result.interface';

export const UPLOADS_DIRECTORY = resolve(process.cwd(), 'uploads');
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

interface UploadedFileLike {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class UploadsService {
  constructor() {
    mkdirSync(UPLOADS_DIRECTORY, { recursive: true });
  }

  toUploadResult(file: UploadedFileLike | undefined): UploadResult {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    this.assertValidImage(file.mimetype, file.size);

    return {
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: `/uploads/${file.filename}`,
    };
  }

  resolveUploadPath(filename: string): string {
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      throw new NotFoundException('File not found');
    }

    const resolvedPath = resolve(join(UPLOADS_DIRECTORY, filename));

    if (!resolvedPath.startsWith(UPLOADS_DIRECTORY) || !existsSync(resolvedPath)) {
      throw new NotFoundException('File not found');
    }

    return resolvedPath;
  }

  assertValidImage(mimeType: string, size: number): void {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      throw new BadRequestException('Only JPG, PNG, and WEBP images are allowed');
    }

    if (size > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('Image file must be 5MB or smaller');
    }
  }
}

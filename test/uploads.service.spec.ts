import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UploadsService } from '../src/modules/uploads/uploads.service';

describe('UploadsService', () => {
  let service: UploadsService;

  beforeEach(() => {
    service = new UploadsService();
  });

  it('accepts safe image uploads and returns a public URL', () => {
    const result = service.toUploadResult({
      filename: 'store-logo-123.png',
      originalname: 'logo.png',
      mimetype: 'image/png',
      size: 128_000,
    });

    expect(result).toEqual({
      filename: 'store-logo-123.png',
      originalName: 'logo.png',
      mimeType: 'image/png',
      size: 128_000,
      url: '/uploads/store-logo-123.png',
    });
  });

  it('rejects missing uploads', () => {
    expect(() => service.toUploadResult(undefined)).toThrow(BadRequestException);
  });

  it('rejects unsupported MIME types', () => {
    expect(() =>
      service.toUploadResult({
        filename: 'payload.svg',
        originalname: 'payload.svg',
        mimetype: 'image/svg+xml',
        size: 10_000,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects files larger than five megabytes', () => {
    expect(() =>
      service.toUploadResult({
        filename: 'huge.jpg',
        originalname: 'huge.jpg',
        mimetype: 'image/jpeg',
        size: 6 * 1024 * 1024,
      }),
    ).toThrow(BadRequestException);
  });

  it('blocks unsafe filenames when resolving uploaded files', () => {
    expect(() => service.resolveUploadPath('../secret.png')).toThrow(NotFoundException);
  });
});

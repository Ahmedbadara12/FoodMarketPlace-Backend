import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { diskStorage } from 'multer';
import { ApiEnvelopeCreated } from '../../common/swagger/api-envelope.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UploadRateLimit } from '../../common/rate-limits/rate-limit.decorators';
import { AuditLogService } from '../audit/audit-log.service';
import { auditContextFromRequest } from '../audit/audit-request-context';
import { AuditLogAction, AuditLogResourceType } from '../audit/entities/audit-log.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  UPLOADS_DIRECTORY,
  UploadsService,
} from './uploads.service';
import { UploadResult } from './interfaces/upload-result.interface';

@ApiTags('uploads')
@Controller('uploads')
export class UploadsController {
  constructor(
    private readonly uploadsService: UploadsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  @Post('images')
  @UploadRateLimit()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a store logo or surprise bag image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiEnvelopeCreated()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.MERCHANT, UserRole.ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOADS_DIRECTORY,
        filename: (_request, file, callback) => {
          callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`);
        },
      }),
      limits: { fileSize: MAX_UPLOAD_BYTES },
      fileFilter: (_request, file, callback) => {
        callback(null, ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype as never));
      },
    }),
  )
  async uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: Request,
  ): Promise<UploadResult> {
    const result = this.uploadsService.toUploadResult(file);
    await this.auditLogService.record({
      actorUserId: user.id,
      action: AuditLogAction.IMAGE_UPLOADED,
      resourceType: AuditLogResourceType.UPLOAD,
      resourceId: result.filename,
      metadata: {
        originalName: result.originalName,
        mimeType: result.mimeType,
        size: result.size,
        url: result.url,
      },
      ...auditContextFromRequest(request),
    });

    return result;
  }

  @Get(':filename')
  @ApiOperation({ summary: 'Read a previously uploaded image' })
  readImage(@Param('filename') filename: string, @Res() response: Response): void {
    response.sendFile(this.uploadsService.resolveUploadPath(filename));
  }
}

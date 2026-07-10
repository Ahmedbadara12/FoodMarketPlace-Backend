import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { HealthService } from './health.service';
import { HealthResponse, ReadinessResponse } from './interfaces/health-response.interface';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check whether the API process is alive' })
  @ApiEnvelopeOk()
  getHealth(): HealthResponse {
    return this.healthService.getHealth();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Check whether the API and PostgreSQL are ready for traffic' })
  @ApiEnvelopeOk()
  getReadiness(): Promise<ReadinessResponse> {
    return this.healthService.getReadiness();
  }
}

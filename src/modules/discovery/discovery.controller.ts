import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeOk } from '../../common/swagger/api-envelope.decorator';
import { DiscoverBagsQueryDto } from './dto/discover-bags-query.dto';
import { DiscoveryResult } from './interfaces/discovery-result.interface';
import { DiscoveryService } from './discovery.service';

@ApiTags('discovery')
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('bags')
  @ApiOperation({ summary: 'Find nearby active bags from verified stores for the mobile app' })
  @ApiEnvelopeOk()
  findNearbyBags(@Query() query: DiscoverBagsQueryDto): Promise<DiscoveryResult[]> {
    return this.discoveryService.findNearbyBags(query);
  }

  @Get('nearby-bags')
  @ApiOperation({ summary: 'Find nearby active bags sorted closest-first with exact distance' })
  @ApiEnvelopeOk()
  findNearbyBagsByDistance(@Query() query: DiscoverBagsQueryDto): Promise<DiscoveryResult[]> {
    return this.discoveryService.findNearbyBags(query);
  }
}

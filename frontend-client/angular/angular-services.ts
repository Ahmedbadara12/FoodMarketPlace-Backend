import type { ApiTransport } from '../shared/api-client';
import {
  CommunicationsFrontendService,
  LogisticsFrontendService,
  LoyaltyFrontendService,
  MonitoringFrontendService,
  PayoutsFrontendService,
  SupportFrontendService,
} from '../shared/frontend-services';

// Framework-ready service classes for Angular apps.
// In the Angular project, wrap these with @Injectable() and provide ApiTransport via DI.

export class AdminMonitoringAngularService extends MonitoringFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class AdminSupportAngularService extends SupportFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class MerchantPayoutsAngularService extends PayoutsFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class AdminCommunicationsAngularService extends CommunicationsFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class ConsumerLoyaltyAngularService extends LoyaltyFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class LogisticsAngularService extends LogisticsFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}


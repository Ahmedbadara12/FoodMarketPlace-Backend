import type { ApiTransport } from '../shared/api-client';
import {
  CommunicationsFrontendService,
  LogisticsFrontendService,
  LoyaltyFrontendService,
  SupportFrontendService,
} from '../shared/frontend-services';

// Framework-ready service classes for Ionic apps.
// In the Ionic project, wrap these with @Injectable() and inject ApiTransport from the app shell.

export class ConsumerSupportIonicService extends SupportFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class ConsumerLoyaltyIonicService extends LoyaltyFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class ConsumerCommunicationsIonicService extends CommunicationsFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}

export class MerchantLogisticsIonicService extends LogisticsFrontendService {
  constructor(api: ApiTransport) {
    super(api);
  }
}


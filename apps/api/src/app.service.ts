import { Injectable } from '@nestjs/common';
import { ServiceCategory } from '@yatra/shared';

@Injectable()
export class AppService {
  health() {
    return {
      status: 'ok',
      app: 'Yatra Nepal API',
      categories: Object.values(ServiceCategory),
    };
  }
}

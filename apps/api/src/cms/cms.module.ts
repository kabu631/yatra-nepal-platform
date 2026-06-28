import { Module } from '@nestjs/common';
import { CmsService } from './cms.service';
import { CmsController } from './cms.controller';
import { CmsAdminController } from './cms-admin.controller';

@Module({
  providers: [CmsService],
  controllers: [CmsController, CmsAdminController],
  exports: [CmsService],
})
export class CmsModule {}

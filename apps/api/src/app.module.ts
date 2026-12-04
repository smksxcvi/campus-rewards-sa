import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { IdentityModule } from './modules/identity/identity.module.js';
import { OrganisationsModule } from './modules/organisations/organisations.module.js';
import { SitesModule } from './modules/sites/sites.module.js';
import { CollectionsModule } from './modules/collections/collections.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { TransfersModule } from './modules/transfers/transfers.module.js';
import { ReportingModule } from './modules/reporting/reporting.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { RewardsModule } from './modules/rewards/rewards.module.js';
import { PrivacyModule } from './modules/privacy/privacy.module.js';
import { EvidenceModule } from './modules/evidence/evidence.module.js';
import { EnquiriesModule } from './modules/enquiries/enquiries.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { JwtAuthGuard } from './modules/identity/guards/jwt-auth.guard.js';
import { RolesGuard } from './modules/identity/guards/roles.guard.js';
import { OrgScopeGuard } from './modules/identity/guards/org-scope.guard.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health/health.controller.js';

@Module({
  imports: [ScheduleModule.forRoot(), IdentityModule, OrganisationsModule, SitesModule, CollectionsModule, VerificationModule, TransfersModule, ReportingModule, DashboardModule, RewardsModule, AuditModule, PrivacyModule, EvidenceModule, EnquiriesModule, AdminModule],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: OrgScopeGuard },
  ],
})
export class AppModule {}

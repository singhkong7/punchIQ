import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BACKEND_CONFIG } from './constants';
import { AcademyModule } from './academy/academy.module';
import { AiCoachModule } from './ai-coach/ai-coach.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { ProfileModule } from './profile/profile.module';
import { ProgressModule } from './progress/progress.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: BACKEND_CONFIG.envFilePath,
      isGlobal: true,
    }),
    HealthModule,
    AuthModule,
    AcademyModule,
    AiCoachModule,
    ProgressModule,
    ProfileModule,
  ],
})
export class AppModule {}

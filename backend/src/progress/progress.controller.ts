import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('progress')
@Controller('progress')
export class ProgressController {}

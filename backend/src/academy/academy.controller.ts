import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('academy')
@Controller('academy')
export class AcademyController {}

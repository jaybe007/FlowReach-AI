import { Module } from '@nestjs/common';
import { SearchInterpreterService } from './search-interpreter.service';

@Module({
  providers: [SearchInterpreterService],
  exports: [SearchInterpreterService],
})
export class AiInterpreterModule {}

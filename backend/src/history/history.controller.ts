import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import { UserGuard, type UserRequest } from '../auth/session.js';
import { HistoryService } from './history.service.js';

@Controller('conversations')
@UseGuards(UserGuard)
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  @Get()
  list(@Req() request: UserRequest) {
    return this.history.list(request.user.id);
  }

  @Get(':id')
  read(@Req() request: UserRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.history.read(request.user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() request: UserRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.history.remove(request.user.id, id);
  }

  @Delete()
  @HttpCode(204)
  removeAll(@Req() request: UserRequest) {
    return this.history.removeAll(request.user.id);
  }
}

import { Controller, Get, Post, Body, Param, Render, Res, Req } from '@nestjs/common';
import { Response, Request } from 'express';
import { DepartmentsService } from './departments.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/constants/roles.enum';

@Controller('admin/departments')
@Roles(Role.IT_MANAGER)
export class DepartmentsController {
  constructor(private departmentsService: DepartmentsService) {}

  @Get()
  @Render('admin/departments/index')
  async index(@Req() req: Request) {
    const user = req.user as any;
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);
    return { title: 'Departments', departments };
  }

  @Get('create')
  @Render('admin/departments/create')
  createForm() {
    return { title: 'Create Department' };
  }

  @Post()
  async create(@Body() body: any, @Req() req: Request, @Res() res: Response) {
    const user = req.user as any;
    await this.departmentsService.create({
      name: body.name,
      facilityId: user.facilityId,
    });
    (req.session as any).flash = { success: 'Department created successfully' };
    res.redirect('/admin/departments');
  }

  @Get(':id/edit')
  @Render('admin/departments/edit')
  async editForm(@Param('id') id: number) {
    const department = await this.departmentsService.findOne(id);
    return { title: 'Edit Department', department };
  }

  @Post(':id')
  async update(@Param('id') id: number, @Body() body: any, @Req() req: Request, @Res() res: Response) {
    await this.departmentsService.update(id, { name: body.name });
    (req.session as any).flash = { success: 'Department updated successfully' };
    res.redirect('/admin/departments');
  }

  @Post(':id/delete')
  async remove(@Param('id') id: number, @Req() req: Request, @Res() res: Response) {
    await this.departmentsService.remove(id);
    (req.session as any).flash = { success: 'Department deleted successfully' };
    res.redirect('/admin/departments');
  }
}

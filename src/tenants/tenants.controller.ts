import { Controller, Get, Post, Body, Param, Render, Res, Redirect } from '@nestjs/common';
import { Response } from 'express';
import { TenantsService } from './tenants.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/constants/roles.enum';

@Controller('admin/facilities')
@Roles(Role.GENERAL_MANAGER)
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  @Get()
  @Render('admin/facilities/index')
  async index() {
    const facilities = await this.tenantsService.findAll();
    return { title: 'Facilities', facilities };
  }

  @Get('create')
  @Render('admin/facilities/create')
  createForm() {
    return { title: 'Create Facility' };
  }

  @Post()
  async create(@Body() body: any, @Res() res: Response) {
    await this.tenantsService.create(body);
    (res.req.session as any).flash = { success: 'Facility created successfully' };
    res.redirect('/admin/facilities');
  }

  @Get(':id/edit')
  @Render('admin/facilities/edit')
  async editForm(@Param('id') id: number) {
    const facility = await this.tenantsService.findOne(id);
    return { title: 'Edit Facility', facility };
  }

  @Post(':id')
  async update(@Param('id') id: number, @Body() body: any, @Res() res: Response) {
    await this.tenantsService.update(id, {
      name: body.name,
      address: body.address,
      isActive: body.isActive === 'on' || body.isActive === 'true',
    });
    (res.req.session as any).flash = { success: 'Facility updated successfully' };
    res.redirect('/admin/facilities');
  }

  @Post(':id/delete')
  async remove(@Param('id') id: number, @Res() res: Response) {
    await this.tenantsService.remove(id);
    (res.req.session as any).flash = { success: 'Facility deleted successfully' };
    res.redirect('/admin/facilities');
  }
}

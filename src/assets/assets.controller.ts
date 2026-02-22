import { Controller, Get, Post, Body, Param, Render, Res, Req } from '@nestjs/common';
import { Response, Request } from 'express';
import { AssetsService } from './assets.service';
import { DepartmentsService } from '../departments/departments.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/constants/roles.enum';

@Controller('admin/assets')
@Roles(Role.IT_MANAGER)
export class AssetsController {
  constructor(
    private assetsService: AssetsService,
    private departmentsService: DepartmentsService,
  ) {}

  @Get()
  @Render('admin/assets/index')
  async index(@Req() req: Request) {
    const user = req.user as any;
    const assets = await this.assetsService.findAllByFacility(user.facilityId);
    return { title: 'Assets', assets };
  }

  @Get('create')
  @Render('admin/assets/create')
  async createForm(@Req() req: Request) {
    const user = req.user as any;
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);
    return { title: 'Create Asset', departments };
  }

  @Post()
  async create(@Body() body: any, @Req() req: Request, @Res() res: Response) {
    const user = req.user as any;
    await this.assetsService.create({
      name: body.name,
      assetTag: body.assetTag,
      location: body.location,
      facilityId: user.facilityId,
      departmentId: body.departmentId ? Number(body.departmentId) : null,
    });
    (req.session as any).flash = { success: 'Asset created successfully' };
    res.redirect('/admin/assets');
  }

  @Get(':id/edit')
  @Render('admin/assets/edit')
  async editForm(@Param('id') id: number, @Req() req: Request) {
    const user = req.user as any;
    const asset = await this.assetsService.findOne(id);
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);
    return { title: 'Edit Asset', asset, departments };
  }

  @Post(':id')
  async update(@Param('id') id: number, @Body() body: any, @Req() req: Request, @Res() res: Response) {
    await this.assetsService.update(id, {
      name: body.name,
      assetTag: body.assetTag,
      location: body.location,
      departmentId: body.departmentId ? Number(body.departmentId) : null,
    });
    (req.session as any).flash = { success: 'Asset updated successfully' };
    res.redirect('/admin/assets');
  }

  @Post(':id/delete')
  async remove(@Param('id') id: number, @Req() req: Request, @Res() res: Response) {
    await this.assetsService.remove(id);
    (req.session as any).flash = { success: 'Asset deleted successfully' };
    res.redirect('/admin/assets');
  }
}

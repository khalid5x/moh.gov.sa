import { Controller, Get, Post, Body, Param, Render, Res, Req } from '@nestjs/common';
import { Response, Request } from 'express';
import { UsersService } from './users.service';
import { DepartmentsService } from '../departments/departments.service';
import { TenantsService } from '../tenants/tenants.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/constants/roles.enum';

@Controller('admin/users')
@Roles(Role.IT_MANAGER, Role.GENERAL_MANAGER)
export class UsersController {
  constructor(
    private usersService: UsersService,
    private departmentsService: DepartmentsService,
    private tenantsService: TenantsService,
  ) {}

  @Get()
  @Render('admin/users/index')
  async index(@Req() req: Request) {
    const user = req.user as any;
    let users: any[];
    if (user.role === Role.GENERAL_MANAGER) {
      users = await this.usersService.findAll();
    } else {
      users = await this.usersService.findAllByFacility(user.facilityId);
    }
    return { title: 'Users', users };
  }

  @Get('create')
  @Render('admin/users/create')
  async createForm(@Req() req: Request) {
    const user = req.user as any;
    const departments = await this.departmentsService.findAllByFacility(user.facilityId);
    const facilities = user.role === Role.GENERAL_MANAGER
      ? await this.tenantsService.findAll()
      : [await this.tenantsService.findOne(user.facilityId)];
    return { title: 'Create User', departments, facilities, roles: Object.values(Role) };
  }

  @Post()
  async create(@Body() body: any, @Req() req: Request, @Res() res: Response) {
    const user = req.user as any;
    const facilityId = user.role === Role.GENERAL_MANAGER && body.facilityId
      ? Number(body.facilityId)
      : user.facilityId;
    await this.usersService.create({
      fullName: body.fullName,
      email: body.email,
      password: body.password,
      role: body.role,
      facilityId,
      departmentId: body.departmentId ? Number(body.departmentId) : null,
    });
    (req.session as any).flash = { success: 'User created successfully' };
    res.redirect('/admin/users');
  }

  @Get(':id/edit')
  @Render('admin/users/edit')
  async editForm(@Param('id') id: number, @Req() req: Request) {
    const currentUser = req.user as any;
    const editUser = await this.usersService.findById(id);
    const departments = await this.departmentsService.findAllByFacility(editUser.facilityId);
    const facilities = currentUser.role === Role.GENERAL_MANAGER
      ? await this.tenantsService.findAll()
      : [await this.tenantsService.findOne(currentUser.facilityId)];
    return { title: 'Edit User', editUser, departments, facilities, roles: Object.values(Role) };
  }

  @Post(':id')
  async update(@Param('id') id: number, @Body() body: any, @Req() req: Request, @Res() res: Response) {
    const data: any = {
      fullName: body.fullName,
      email: body.email,
      role: body.role,
      departmentId: body.departmentId ? Number(body.departmentId) : null,
      isActive: body.isActive === 'on' || body.isActive === 'true',
    };
    if (body.password) {
      data.password = body.password;
    }
    if (body.facilityId) {
      data.facilityId = Number(body.facilityId);
    }
    await this.usersService.update(id, data);
    (req.session as any).flash = { success: 'User updated successfully' };
    res.redirect('/admin/users');
  }

  @Post(':id/delete')
  async remove(@Param('id') id: number, @Req() req: Request, @Res() res: Response) {
    await this.usersService.remove(id);
    (req.session as any).flash = { success: 'User deleted successfully' };
    res.redirect('/admin/users');
  }
}

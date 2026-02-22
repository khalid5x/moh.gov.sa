import { Controller, Get, Post, Req, Res, Render, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { LoginGuard } from './login.guard';
import { Public } from '../common/decorators/public.decorator';

@Controller('auth')
export class AuthController {
  @Public()
  @Get('login')
  @Render('auth/login')
  loginForm(@Req() req: Request) {
    const flash = (req.session as any)?.flash || {};
    delete (req.session as any)?.flash;
    return { title: 'Login', layout: 'layouts/auth', flash, user: null, locale: (req as any).locale || 'ar', dir: (req as any).dir || 'rtl', t: (k: string) => k };
  }

  @Public()
  @UseGuards(LoginGuard)
  @Post('login')
  login(@Res() res: Response) {
    res.redirect('/dashboard');
  }

  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    req.logout(() => {
      req.session.destroy(() => {
        res.redirect('/auth/login');
      });
    });
  }
}

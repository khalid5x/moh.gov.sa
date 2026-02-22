import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LocaleMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const lang = (req.query.lang as string) || req.cookies?.lang || 'ar';
    if (req.query.lang) {
      res.cookie('lang', lang, { maxAge: 365 * 24 * 60 * 60 * 1000 });
    }
    (req as any).locale = lang;
    (req as any).dir = lang === 'ar' ? 'rtl' : 'ltr';
    next();
  }
}

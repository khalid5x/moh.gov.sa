import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import * as fs from 'fs';
import * as path from 'path';

const translations: Record<string, any> = {};

function loadTranslations(lang: string) {
  if (!translations[lang]) {
    try {
      const filePath = path.join(__dirname, '..', '..', 'i18n', lang, 'translation.json');
      translations[lang] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      translations[lang] = {};
    }
  }
  return translations[lang];
}

function t(translations: any, key: string): string {
  const keys = key.split('.');
  let value = translations;
  for (const k of keys) {
    value = value?.[k];
  }
  return value || key;
}

@Injectable()
export class ViewDataInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const locale = (req as any).locale || 'ar';
    const dir = (req as any).dir || 'rtl';
    const user = req.user;
    const trans = loadTranslations(locale);
    const flash = req.session?.flash || {};
    delete req.session?.flash;

    const currentPath = req.path || req.url || '/';

    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && !Buffer.isBuffer(data)) {
          return {
            ...data,
            user,
            locale,
            dir,
            currentPath,
            t: (key: string) => t(trans, key),
            flash,
          };
        }
        return data;
      }),
    );
  }
}

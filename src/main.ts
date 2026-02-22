import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import session from 'express-session';
import passport from 'passport';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ejsLayouts = require('express-ejs-layouts');
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // EJS view engine with layouts
  app.setBaseViewsDir(join(__dirname, '..', 'views'));
  app.setViewEngine('ejs');
  app.use(ejsLayouts);
  app.set('layout', false);
  app.set('layout extractScripts', true);
  app.set('layout extractStyles', true);

  // Static assets
  app.useStaticAssets(join(__dirname, '..', 'public'));

  // Session
  const SQLiteStore = require('connect-sqlite3')(session);
  app.use(
    session({
      store: new SQLiteStore({ db: 'sessions.db', dir: '.' }),
      secret: 'hcm-tickets-secret-key-change-in-production',
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 24 * 60 * 60 * 1000 },
    }),
  );

  // Cookie parser for locale
  app.use((req: any, res: any, next: any) => {
    req.cookies = {};
    const cookieHeader = req.headers.cookie;
    if (cookieHeader) {
      cookieHeader.split(';').forEach((cookie: string) => {
        const [name, ...rest] = cookie.trim().split('=');
        req.cookies[name] = rest.join('=');
      });
    }
    next();
  });

  // Passport
  app.use(passport.initialize());
  app.use(passport.session());

  await app.listen(process.env.PORT ?? 3000);
  console.log(`Application running on http://localhost:${process.env.PORT ?? 3000}`);
}
bootstrap();

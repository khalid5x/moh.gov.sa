import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = exception instanceof HttpException
      ? exception.message
      : 'Internal server error';

    if (request.url?.startsWith('/api')) {
      response.status(status).json({ statusCode: status, message });
      return;
    }

    response.status(status).render('error', {
      status,
      message,
      user: request.user,
      locale: (request as any).locale || 'en',
      dir: (request as any).dir || 'ltr',
      t: (key: string) => key,
      flash: {},
    });
  }
}

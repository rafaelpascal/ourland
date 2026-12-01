import { BadRequestException, ValidationPipe } from '@nestjs/common';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
    exceptionFactory: (errors) => new BadRequestException({
      message: 'Please correct the highlighted fields.',
      errors: Object.fromEntries(errors.map((error) => [
        error.property,
        Object.values(error.constraints ?? {})[0] ?? 'Invalid value',
      ])),
    }),
  });
}

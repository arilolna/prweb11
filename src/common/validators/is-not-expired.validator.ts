import { registerDecorator, ValidationOptions } from 'class-validator';

/**
 * Дата придатності не може бути у минулому (прострочені ліки).
 * Порівнюються лише календарні дні (UTC): ліки, що спливають сьогодні, ще придатні.
 */
export function IsNotExpired(validationOptions?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      name: 'isNotExpired',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== 'string') return false;
          const date = new Date(value);
          if (Number.isNaN(date.getTime())) return false;
          const now = new Date();
          const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
          const expiration = Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
          );
          return expiration >= today;
        },
      },
    });
  };
}

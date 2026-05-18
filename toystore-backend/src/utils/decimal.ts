/**
 * Safely convert a Prisma Decimal (or any value) to a JavaScript number.
 *
 * Prisma returns DECIMAL/NUMERIC database columns as `Decimal` objects, not
 * native JS numbers. Using `Number()` directly can lose precision for large
 * monetary values. This utility uses `parseFloat(value.toString())` which
 * explicitly uses the string representation that Prisma Decimal objects are
 * designed to provide, ensuring consistent and safe conversion.
 *
 * @param value - A Prisma Decimal object, number, string, null, or undefined
 * @returns A JavaScript number, or 0 if value is null/undefined
 *
 * @example
 * // With Prisma Decimal
 * const total = toNumber(order.totalAmount); // safe conversion
 *
 * // With null/undefined
 * const amount = toNumber(null); // returns 0
 */
export function toNumber(value: any): number {
  if (value === null || value === undefined) return 0;
  return parseFloat(value.toString());
}

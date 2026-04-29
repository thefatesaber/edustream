export function generateCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

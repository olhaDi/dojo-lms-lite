export function getRandomString(length: number): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  let result = '';
  result += characters.charAt(Math.floor(Math.random() * characters.length));
  for (let i = 1; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

export function getRandomEmail(): string {
  const email = `${getRandomString(6)}-${Date.now()}@dojo.test`;
  return email;
}

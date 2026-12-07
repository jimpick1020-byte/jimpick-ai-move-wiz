/** 브라우저 푸시 서비스 주소만 허용합니다(임의 서버로 요청을 보내지 않도록). */
const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
export function isPushServiceUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && !url.port && HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

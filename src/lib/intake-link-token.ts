/** 현재 화면이 고객 사전정보 링크일 때 그 토큰(주소 검색·길찾기 권한 확인용) */
let current: string | undefined;
export function setIntakeLinkToken(token: string | undefined) { current = token; }
export function intakeLinkToken() { return current; }

const PREFIX = '9heroes.';

/** localStorage 래퍼. 사용 불가 환경(시크릿 모드 등)에서는 조용히 기본값을 사용 */
export function loadNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

export function saveNumber(key: string, value: number): void {
  try {
    localStorage.setItem(PREFIX + key, String(value));
  } catch {
    /* 저장 불가 시 무시 */
  }
}

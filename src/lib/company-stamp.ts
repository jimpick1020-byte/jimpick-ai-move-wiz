// 업체 도장 이미지 (비공개 Storage 버킷 "business-docs" 의 본인 폴더).
//
// - 경로는 항상 "<user_id>/stamp_<시각>.<확장자>" → 저장 규칙으로 본인만 올리고 읽습니다.
// - 공개 주소를 만들지 않고, 인쇄할 때만 짧게 유효한 서명 주소를 씁니다.
// - 투명 배경 PNG 를 그대로 보관합니다(변환·재생성 없음).
import { supabase } from "@/integrations/supabase/client";
import { CERT_BUCKET } from "./business-cert";

export const STAMP_MAX_BYTES = 2 * 1024 * 1024;
export const STAMP_ACCEPT = "image/png,image/jpeg";

export function validateStampFile(file: File): string | null {
  if (file.type !== "image/png" && file.type !== "image/jpeg") return "PNG 또는 JPG 이미지만 올릴 수 있습니다.";
  if (file.size > STAMP_MAX_BYTES) return "파일이 너무 큽니다. 2MB 이하로 올려 주세요.";
  return null;
}

async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** 도장 이미지를 올리고 새 경로를 돌려줍니다 (이전 파일 정리는 저장이 끝난 뒤 따로 합니다) */
export async function uploadStamp(file: File): Promise<{ ok: boolean; path?: string; error?: string }> {
  const invalid = validateStampFile(file);
  if (invalid) return { ok: false, error: invalid };
  const uid = await currentUserId();
  if (!uid) return { ok: false, error: "로그인이 필요합니다. 다시 로그인해 주세요." };
  const path = `${uid}/stamp_${Date.now()}.${file.type === "image/png" ? "png" : "jpg"}`;
  const { error } = await supabase.storage.from(CERT_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, path };
}

/** 본인 도장을 잠깐 볼 수 있는 서명 주소 (기본 10분) */
export async function stampSignedUrl(path: string, expiresInSec = 600): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(CERT_BUCKET).createSignedUrl(path, expiresInSec);
  if (error) return null;
  return data?.signedUrl ?? null;
}

/** 본인 폴더의 도장 파일만 지웁니다 */
export async function removeStampFile(path: string): Promise<void> {
  const uid = await currentUserId();
  if (!path || !uid || !path.startsWith(`${uid}/stamp_`)) return;
  await supabase.storage.from(CERT_BUCKET).remove([path]).catch(() => undefined);
}

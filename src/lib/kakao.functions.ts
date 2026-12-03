import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { kakaoErrorMessage, searchOsm, type KakaoPlace } from "./kakao.server";

/** 카카오 로컬 API 응답 한 건 (필요한 항목만) */
interface KakaoDocument {
  address_name?: string;
  place_name?: string;
  road_address_name?: string;
  road_address?: { address_name?: string; zone_no?: string; building_name?: string } | null;
  address?: { address_name?: string } | null;
  x?: string;
  y?: string;
}

export type { KakaoPlace };

/** 카카오맵 JS SDK 로딩용 키 (브라우저에 노출되는 공개용 JavaScript 키) */
export const getKakaoJsKey = createServerFn({ method: "GET" }).handler(async () => {
  return { key: process.env.KAKAO_MAP_JS_KEY ?? "" };
});

/** 주소·장소 검색 (카카오 로컬 API, 실패 시 OSM 대체) */
export const searchAddress = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ query: z.string().min(1).max(100), intakeToken: z.string().max(64).optional() }).parse(d))
  .handler(async ({ data }): Promise<{ places: KakaoPlace[]; error?: string }> => {
    const { assertMapAccess } = await import("./kakao-access.server");
    await assertMapAccess(data.intakeToken);
    const key = process.env.KAKAO_REST_API_KEY;
    if (!key) {
      const fallback = await searchOsm(data.query);
      if (fallback.length > 0) return { places: fallback };
      return { places: [], error: "카카오 REST API 키가 설정되지 않았습니다." };
    }

    const headers = { Authorization: `KakaoAK ${key}` };
    const q = encodeURIComponent(data.query);

    const [addrRes, kwRes] = await Promise.all([
      fetch(`https://dapi.kakao.com/v2/local/search/address.json?query=${q}&size=8`, { headers }),
      fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?query=${q}&size=8`, { headers }),
    ]);

    const places: KakaoPlace[] = [];
    if (addrRes.ok) {
      const j = (await addrRes.json()) as { documents?: KakaoDocument[] };
      for (const d of j.documents ?? []) {
        const address = d.address_name ?? "";
        places.push({
          address,
          roadAddress: d.road_address?.address_name ?? address,
          name: d.road_address?.building_name || address,
          buildingName: d.road_address?.building_name,
          jibunAddress: d.address?.address_name ?? address,
          zipCode: d.road_address?.zone_no ?? "",
          x: Number(d.x),
          y: Number(d.y),
        });
      }
    }
    if (kwRes.ok) {
      const j = (await kwRes.json()) as { documents?: KakaoDocument[] };
      for (const d of j.documents ?? []) {
        const address = d.address_name ?? "";
        places.push({
          address,
          roadAddress: d.road_address_name || address,
          name: d.place_name ?? address,
          buildingName: d.place_name,
          jibunAddress: address,
          x: Number(d.x),
          y: Number(d.y),
        });
      }
    }

    if (!addrRes.ok && !kwRes.ok) {
      const body = await kwRes.text().catch(() => "");
      // 카카오 로컬 서비스가 꺼져 있어도 앱이 동작하도록 대체 검색을 사용합니다.
      const fallback = await searchOsm(data.query);
      if (fallback.length > 0) return { places: fallback };
      return { places: [], error: kakaoErrorMessage(kwRes.status, body) };
    }

    const seen = new Set<string>();
    const unique = places.filter((p) => {
      const k = `${p.name}|${p.address}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (unique.length === 0) {
      const fallback = await searchOsm(data.query);
      if (fallback.length > 0) return { places: fallback };
    }
    return { places: unique };
  });

/** 출발지 → 도착지 실제 자동차 도로 경로 (카카오모빌리티 길찾기 API) */
export const getRoute = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        originX: z.number(),
        originY: z.number(),
        destX: z.number(),
        destY: z.number(),
        intakeToken: z.string().max(64).optional(),
      })
      .parse(d),
  )
  .handler(
    async ({
      data,
    }): Promise<{
      ok: boolean;
      distanceKm: number;
      durationMin: number;
      path: { x: number; y: number }[];
      error?: string;
    }> => {
      const { assertMapAccess } = await import("./kakao-access.server");
      await assertMapAccess(data.intakeToken);
      const fail = (error: string) => ({
        ok: false,
        distanceKm: 0,
        durationMin: 0,
        path: [],
        error,
      });

      const key = process.env.KAKAO_REST_API_KEY;
      if (!key) return fail("도로 경로 API 키가 설정되지 않았습니다. 관리자에게 문의해 주세요.");

      try {
        const url =
          `https://apis-navi.kakaomobility.com/v1/directions?origin=${data.originX},${data.originY}` +
          `&destination=${data.destX},${data.destY}&priority=RECOMMEND&car_fuel=DIESEL`;
        const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` } });
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error("[getRoute] kakao mobility error", res.status, body);
          return fail("도로 경로를 계산할 수 없습니다. 주소를 다시 확인해 주세요.");
        }

        const j = (await res.json()) as {
          routes?: {
            result_code?: number;
            result_msg?: string;
            summary?: { distance: number; duration: number };
            sections?: { roads?: { vertexes?: number[] }[] }[];
          }[];
        };
        const route = j.routes?.[0];
        const s = route?.summary;
        if (!s || (route?.result_code ?? -1) !== 0 || !s.distance) {
          console.error("[getRoute] no route", route?.result_code, route?.result_msg);
          return fail("도로 경로를 계산할 수 없습니다. 주소를 다시 확인해 주세요.");
        }

        const path: { x: number; y: number }[] = [];
        for (const sec of route?.sections ?? []) {
          for (const road of sec.roads ?? []) {
            const v = road.vertexes ?? [];
            for (let i = 0; i + 1 < v.length; i += 2) path.push({ x: v[i], y: v[i + 1] });
          }
        }

        return {
          ok: true,
          distanceKm: Math.round((s.distance / 1000) * 10) / 10,
          durationMin: Math.max(1, Math.round(s.duration / 60)),
          path,
        };
      } catch (err) {
        console.error("[getRoute] request failed", err);
        return fail("도로 경로를 계산할 수 없습니다. 주소를 다시 확인해 주세요.");
      }
    },
  );

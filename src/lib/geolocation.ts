import type { GpsCoordinates } from "@/types/complaint";

export interface LiveGpsResult {
  gps: GpsCoordinates;
  formattedLocation: string;
}

interface NominatimResponse {
  address?: {
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city_district?: string;
    town?: string;
    city?: string;
    county?: string;
  };
  display_name?: string;
}

async function reverseGeocodeLabel(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=16`,
      {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
        },
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as NominatimResponse;
    const addr = data.address;
    if (!addr) return null;

    const parts = [
      addr.road || addr.neighbourhood || addr.suburb,
      addr.town || addr.city || addr.city_district || addr.county,
    ].filter((part): part is string => Boolean(part && part.trim()));

    if (parts.length === 0) return null;
    return Array.from(new Set(parts)).join(", ");
  } catch {
    return null;
  }
}

export function captureLiveGpsLocation(): Promise<LiveGpsResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(
        new Error("Live GPS is not supported in this browser. Please type your location.")
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const coordText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        const areaLabel = await reverseGeocodeLabel(lat, lng);
        const formattedLocation = areaLabel
          ? `${areaLabel} (GPS: ${coordText})`
          : `GPS: ${coordText}`;

        resolve({
          gps: { lat, lng },
          formattedLocation,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              "Location permission was denied. Allow browser location access or type your address manually."
            )
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(
            new Error(
              "GPS lookup timed out. Please try again or type your location manually."
            )
          );
          return;
        }
        reject(
          new Error(
            "Unable to determine live GPS coordinates. Please type your location manually."
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  });
}

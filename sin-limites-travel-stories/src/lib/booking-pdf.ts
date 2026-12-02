import { VUELOSEGURO_LOGO_DATA_URI } from "@/components/VueloSeguroLogo";

export interface PublicBookingData {
  id?: number;
  code: string;
  logo_image?: string | null;
  first_name?: string;
  email?: string;
  hotel_name?: string;
  address?: string;
  check_in_date?: string;
  check_out_date?: string;
  total?: string;
  room_value?: string | number;
  card_last_digits?: string;
  first_image?: string | null;
  second_image?: string | null;
  currency_code?: string;
  room_type?: string;
  location?: string;
  phone?: string;
  rooms_count?: number;
  guests_count?: number;
  children_count?: number;
  pets_count?: number;
  notes?: string;
  apiBaseUsed?: string;
}

const PROXY_MARKER = "__PROXY__";

const API_CANDIDATES = [
  (import.meta as any).env?.VITE_API_URL,
  "http://31.220.21.83:8000",
  "https://globetrek.cloud",
].filter(Boolean) as string[];

function buildApiUrl(base: string, endpoint: string, extraQuery: string = ""): string {
  if (base === PROXY_MARKER) {
    return `/api-proxy.php?endpoint=${encodeURIComponent(endpoint)}${extraQuery ? `&${extraQuery}` : ""}`;
  }
  const cleanBase = base.replace(/\/+$/, "");
  return `${cleanBase}${endpoint}${extraQuery ? `?${extraQuery}` : ""}`;
}

export function getPrimaryApiBase(preferred?: string): string {
  if (preferred) return preferred === PROXY_MARKER ? PROXY_MARKER : preferred.replace(/\/+$/, "");
  if (typeof window !== "undefined") {
    const saved = sessionStorage.getItem("rumbo_api_base");
    if (saved) return saved;
    if (window.location.protocol === "https:") {
      return PROXY_MARKER;
    }
  }
  return API_CANDIDATES[0]?.replace(/\/+$/, "") || "http://31.220.21.83:8000";
}

export async function fetchBookingByCode(rawCode: string): Promise<PublicBookingData> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    throw new Error("Ingresa un código de reserva válido");
  }

  const isHttpsPage = typeof window !== "undefined" && window.location.protocol === "https:";
  const orderedBases = isHttpsPage
    ? [PROXY_MARKER, ...API_CANDIDATES.filter((u) => u.startsWith("https://"))]
    : [...API_CANDIDATES];

  let lastError: Error | null = null;

  for (const base of orderedBases) {
    const cleanBase = base === PROXY_MARKER ? PROXY_MARKER : base.replace(/\/+$/, "");
    try {
      const url = buildApiUrl(cleanBase, "/users/api/bookings/by-code/", `code=${encodeURIComponent(code)}`);
      const res = await fetch(url, { cache: "no-store" });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        // e.g. PHP not executed on local dev server
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastError = new Error(data?.detail || "Código de reserva no encontrado");
        continue;
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem("rumbo_api_base", cleanBase);
      }

      const normalized: PublicBookingData = {
        id: data.id,
        code: (data.code || code).toUpperCase(),
        logo_image: data.logo_image || null,
        first_name: data.first_name || "",
        email: data.email || "",
        hotel_name: data.hotel_name || "",
        address: data.address || "",
        check_in_date: data.check_in_date || "",
        check_out_date: data.check_out_date || "",
        total: String(data.room_value ?? data.total ?? "0"),
        room_value: data.room_value ?? data.total ?? "0",
        card_last_digits: data.card_last_digits || "244",
        first_image: data.first_image || null,
        second_image: data.second_image || null,
        currency_code: data.currency_code || "EUR",
        room_type: data.room_type || "",
        location: data.location || "",
        phone: data.phone || "",
        rooms_count: Number(data.rooms_count || 1),
        guests_count: Number(data.guests_count || 1),
        children_count: Number(data.children_count || 0),
        pets_count: Number(data.pets_count || 0),
        notes: data.notes || "",
        apiBaseUsed: cleanBase,
      };

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`booking:${code}`, JSON.stringify(normalized));
        } catch {
          // ignore storage quota errors
        }
      }

      return normalized;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error("Error de conexión al validar el código");
    }
  }

  throw lastError || new Error("Código de reserva no encontrado");
}

export function resolvePublicMediaUrl(
  path: string | null | undefined,
  apiBase?: string,
): string | null {
  if (!path) return null;
  if (/^data:/.test(path) || /^blob:/.test(path)) return path;
  if (/^https?:\/\//.test(path)) return path;
  const base = getPrimaryApiBase(apiBase);
  const normalizedPath = path.startsWith("/") ? path : `/${path.startsWith("media/") ? path : `media/${path}`}`;
  if (base === PROXY_MARKER) {
    return `/api-proxy.php?endpoint=${encodeURIComponent(normalizedPath)}`;
  }
  return `${base}${normalizedPath}`;
}

export function formatCurrencyAmount(amount: number, code: string = "EUR"): string {
  const c = (code || "EUR").toUpperCase();
  const sym =
    c === "EUR"
      ? "€"
      : c === "USD" || c === "CAD"
        ? "$"
        : c === "GBP"
          ? "£"
          : c === "CHF"
            ? "CHF"
            : c;
  try {
    const formatted = new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${sym} ${formatted}`;
  } catch {
    return `${sym} ${amount.toFixed(2)}`;
  }
}

export function formatRoomTypeLabel(value?: string): string {
  const raw = (value || "").trim();
  if (!raw) return "-";
  const v = raw.toLowerCase();
  if (v === "suite") return "Suite";
  if (v === "triple") return "Triple";
  if (v === "doble" || v === "double") return "Doble";
  if (v === "individual" || v === "single") return "Individual";
  return raw;
}

async function resolveImageDataUrl(
  path: string | null | undefined,
  apiBase?: string,
): Promise<string | null> {
  if (!path) return null;
  if (/^data:/.test(path)) return path;

  const fullUrl =
    path.startsWith("/") && !path.startsWith("/media/")
      ? path
      : resolvePublicMediaUrl(path, apiBase);
  if (!fullUrl) return null;

  const sep = fullUrl.includes("?") ? "&" : "?";
  const cacheBusted = `${fullUrl}${sep}_cb=${Date.now()}`;

  try {
    const res = await fetch(cacheBusted, { cache: "no-store" });
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ""));
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
      if (dataUrl && dataUrl.startsWith("data:image")) return dataUrl;
    }
  } catch {
    // Fallback to Image + Canvas
  }

  try {
    const viaCanvas = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || img.width || 400;
          canvas.height = img.naturalHeight || img.height || 160;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL("image/png"));
            return;
          }
        } catch {
          // Canvas tainted
        }
        resolve(fullUrl);
      };
      img.onerror = () => resolve(null);
      img.src = cacheBusted;
    });
    if (viaCanvas) return viaCanvas;
  } catch {
    // ignore
  }

  return fullUrl;
}

async function resolveBookingHeaderLogo(booking: PublicBookingData): Promise<string> {
  const fromLogoImage = await resolveImageDataUrl(booking.logo_image, booking.apiBaseUsed);
  if (fromLogoImage) return fromLogoImage;
  return VUELOSEGURO_LOGO_DATA_URI;
}

async function waitForImagesInContainer(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            if (typeof img.decode === "function") {
              img.decode().catch(() => {}).finally(() => resolve());
            } else {
              resolve();
            }
            return;
          }
          const done = () => {
            if (typeof img.decode === "function") {
              img.decode().catch(() => {}).finally(() => resolve());
            } else {
              resolve();
            }
          };
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
          setTimeout(() => resolve(), 4000);
        }),
    ),
  );
}

export function buildReceiptInnerHtml(
  booking: PublicBookingData,
  logoSrc: string,
  qrDataUrl: string | null,
): string {
  const inDate = booking.check_in_date ? new Date(booking.check_in_date) : new Date();
  const outDate = booking.check_out_date ? new Date(booking.check_out_date) : new Date();
  const nightsRaw = Math.round((outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24));
  const nights = isNaN(nightsRaw) ? 1 : Math.max(1, nightsRaw);
  const roomRatePerNight = Number(booking.room_value ?? booking.total ?? 0);
  const roomsCount = Number(booking.rooms_count || 1);
  const totalStay = roomRatePerNight * roomsCount * nights;
  const todayStr = new Date().toLocaleDateString("es-ES");

  return `
    <div style="background-color:#ffffff;color:#000000;padding:24px;font-family:Arial,sans-serif;width:794px;min-height:1115px;max-height:1120px;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;line-height:1.4;border-top:8px solid #111111;">
      <div style="height:100%;display:flex;flex-direction:column;width:80%;max-width:80%;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${logoSrc}" alt="Agencia" style="height:48px;max-width:220px;object-fit:contain;display:block;" />
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="text-align:right;font-size:18px;color:#111827;font-weight:700;">
              <div>Numero de reserva</div>
              <div style="font-weight:700;">${booking.code || booking.id || "-"}</div>
            </div>
            ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR" style="height:70px;width:70px;border:1px solid #e5e7eb;border-radius:6px;display:block;" />` : ""}
          </div>
        </div>
        <div style="margin-top:6px;color:#6b7280;font-size:12px;">Este es tu recibo</div>
        
        <div style="margin-top:18px;font-size:18px;font-weight:700;color:#000000;">Tus datos</div>
        <div style="margin-top:8px;">
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Nombre</div><div style="font-weight:600;">${booking.first_name || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Correo</div><div style="font-weight:600;">${booking.email || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Fecha</div><div style="font-weight:600;">${todayStr}</div>
          </div>
        </div>
        
        <div style="margin-top:18px;font-size:18px;font-weight:700;color:#000000;">Datos de la Reserva</div>
        <div style="margin-top:8px;">
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Nombre del alojamiento</div><div style="text-align:right;font-weight:600;">${booking.hotel_name || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Direccion del alojamiento</div><div style="text-align:right;font-weight:600;">${booking.address || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Numero de reserva</div><div style="font-weight:600;">${booking.code || booking.id || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Entrada</div><div style="font-weight:600;">${booking.check_in_date || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Salida</div><div style="font-weight:600;">${booking.check_out_date || "-"}</div>
          </div>
          <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;">
            <div>Total</div><div style="font-weight:700;">${formatCurrencyAmount(totalStay, booking.currency_code || "EUR")}</div>
          </div>
        </div>
        
        <div style="margin-top:18px;font-size:14px;">Pago realizado con tarjeta de credito ****${String(booking.card_last_digits || "244")}</div>
        <div style="margin-top:12px;font-size:14px;">Gracias por tu compra</div>
        <div style="margin-top:4px;font-size:14px;">Comprobante oficial de reserva emitida por el sistema.</div>
        <div style="margin-top:22px;font-size:12px;color:#374151;">
          <div style="padding:8px 0;border-top:1px solid #e5e7eb;">El precio final incluye tasas aplicables por el alojamiento.</div>
          <div style="padding:8px 0;border-top:1px solid #e5e7eb;">La entidad emisora puede aplicar un cargo por transacción internacional.</div>
          <div style="padding:8px 0;border-top:1px solid #e5e7eb;">En caso de no presentación o cancelación, pueden aplicarse políticas de cargos del alojamiento.</div>
          <div style="padding:8px 0;border-top:1px solid #e5e7eb;">Revisa las condiciones de tu reserva, podrían contener información adicional importante.</div>
        </div>
      </div>
    </div>
  `;
}

export function buildReservationInnerHtml(
  booking: PublicBookingData,
  logoSrc: string,
  firstImgSrc: string | null,
  secondImgSrc: string | null,
  qrDataUrl: string | null,
): string {
  const inDate = booking.check_in_date ? new Date(booking.check_in_date) : new Date();
  const outDate = booking.check_out_date ? new Date(booking.check_out_date) : new Date();
  const nightsRaw = Math.round((outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24));
  const nights: number | string = isNaN(nightsRaw) ? "-" : Math.max(1, nightsRaw);
  const subtotal = Number(booking.room_value ?? booking.total ?? 0) * Number(booking.rooms_count || 1);
  const total = typeof nights === "number" ? subtotal * nights : subtotal;

  return `
    <div style="background-color:#ffffff;color:#000000;padding:16px;font-family:Arial,sans-serif;width:794px;min-height:1115px;max-height:1120px;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:2px solid #111111;">
        <div style="display:flex;align-items:center;">
          <img src="${logoSrc}" alt="Agencia" style="height:80px;max-width:260px;object-fit:contain;display:block;" />
        </div>
        <div style="display:flex;align-items:center;gap:12px;background:#ffffff;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="text-align:right;">
            <p style="margin:0;color:#0f172a;font-size:16px;font-weight:700;">Comprobante reserva</p>
            <p style="margin:4px 0 0 0;color:#64748b;font-size:12px;">Código de confirmación</p>
            <p style="margin:2px 0 0 0;font-family:monospace;font-size:20px;font-weight:700;color:#111111;">${booking.code || booking.id || "-"}</p>
          </div>
          ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR" style="height:70px;width:70px;border:1px solid #e5e7eb;border-radius:6px;display:block;" />` : ""}
        </div>
      </div>
      <div>
        <p style="margin:0;color:#0f172a;font-size:14px;">Estimado/a <span style="font-weight:600;">${booking.first_name || "-"}</span>, su reserva está confirmada.</p>
      </div>
      <div style="display:grid;grid-template-columns:300px 1fr;gap:16px;align-items:start;">
        <div style="background:#f8fafc;padding:12px;border-radius:6px;">
          <div style="position:relative;width:100%;height:150px;border:1px solid #e2e8f0;border-radius:6px;background:#ffffff;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;">
            ${firstImgSrc ? `<img src="${firstImgSrc}" alt="Imagen 1" style="width:100%;height:100%;object-fit:cover;display:block;" />` : `<span style="color:#94a3b8;font-size:12px;">Sin imagen</span>`}
          </div>
        </div>
        <div style="background:#f8fafc;padding:12px;border-radius:6px;">
          <div style="margin-bottom:10px;color:#0f172a;font-size:26px;font-weight:900;letter-spacing:0.3px;">${booking.hotel_name || "-"}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-family:'Calibri',Arial,sans-serif;">
            <div style="grid-column:1 / span 2;">
              <div style="color:#000000;font-size:12px;font-weight:700;">Dirección</div>
              <div style="color:#0f172a;font-size:12px;">${booking.address || "-"}</div>
            </div>
            <div>
              <div style="color:#000000;font-size:12px;font-weight:700;">Check-in</div>
              <div style="color:#0f172a;font-size:12px;">${booking.check_in_date || "-"}</div>
            </div>
            <div>
              <div style="color:#000000;font-size:12px;font-weight:700;">Check-out</div>
              <div style="color:#0f172a;font-size:12px;">${booking.check_out_date || "-"}</div>
            </div>
          </div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 300px;gap:16px;align-items:start;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
          <div style="background:#111111;color:#ffffff;padding:10px;font-size:13px;font-weight:600;">Resumen de la Reserva</div>
          <div>
            <table style="width:100%;border-collapse:separate;border-spacing:0;">
              <tbody>
                <tr style="background:#f8fafc;">
                  <td style="padding:10px;color:#000000;font-weight:bold;font-size:12px;width:35%;">Nombre del hotel</td>
                  <td style="padding:10px;color:#000000;font-size:12px;">${booking.hotel_name || "-"}</td>
                </tr>
                <tr>
                  <td style="padding:10px;color:#000000;font-weight:bold;font-size:12px;width:35%;">Tipo de habitación</td>
                  <td style="padding:10px;color:#000000;font-size:12px;">${formatRoomTypeLabel(booking.room_type)}</td>
                </tr>
                <tr style="background:#f8fafc;">
                  <td style="padding:10px;color:#000000;font-weight:bold;font-size:12px;width:35%;">Ubicación</td>
                  <td style="padding:10px;color:#000000;font-size:12px;">${booking.location || "-"}</td>
                </tr>
                <tr>
                  <td style="padding:10px;color:#000000;font-weight:bold;font-size:12px;width:35%;">Teléfono</td>
                  <td style="padding:10px;color:#000000;font-size:12px;">${booking.phone || "-"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div style="background:#f8fafc;padding:12px;border-radius:6px;">
          <div style="position:relative;width:100%;height:200px;border:1px solid #e2e8f0;border-radius:6px;background:#ffffff;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;">
            ${secondImgSrc ? `<img src="${secondImgSrc}" alt="Imagen 2" style="width:100%;height:100%;object-fit:cover;display:block;" />` : `<span style="color:#94a3b8;font-size:12px;">Sin imagen</span>`}
          </div>
        </div>
      </div>
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
        <div style="background:#111111;color:#ffffff;padding:8px;font-size:12px;font-weight:600;">Información del Pago</div>
        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;">
          <tbody>
            <tr style="border-bottom:1px solid #e2e8f0;">
              <td style="padding:12px;color:#0f172a;font-size:12px;font-weight:700;width:30%;">Habitación:</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:center;">${booking.rooms_count || 1}</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:right;border-left:1px solid #e2e8f0;width:25%;">${formatCurrencyAmount(subtotal, booking.currency_code || "EUR")}</td>
            </tr>
            <tr style="border-bottom:1px solid #e2e8f0;">
              <td style="padding:12px;color:#0f172a;font-size:12px;font-weight:700;">Dias:</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:center;">${typeof nights === "number" ? nights : "-"}</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:right;border-left:1px solid #e2e8f0;">${typeof nights === "number" ? nights : "-"}</td>
            </tr>
            <tr style="border-bottom:1px solid #e2e8f0;">
              <td style="padding:12px;color:#0f172a;font-size:12px;font-weight:700;">Huéspedes:</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:center;">${booking.guests_count || 1}</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:right;border-left:1px solid #e2e8f0;">-</td>
            </tr>
            <tr>
              <td style="padding:12px;color:#0f172a;font-size:12px;font-weight:700;">Total:</td>
              <td style="padding:12px;color:#0f172a;font-size:12px;text-align:center;"></td>
              <td style="padding:12px;color:#0f172a;font-size:14px;font-weight:700;text-align:right;border-left:1px solid #e2e8f0;">${formatCurrencyAmount(total, booking.currency_code || "EUR")}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style="margin-top:4px;background:#dbeafe;border:1px solid #e2e8f0;border-radius:8px;padding:10px;font-size:12px;color:#0f172a;line-height:1.6;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;">
          <div>
            <p style="margin:0;font-weight:700;">El precio final que se muestra ya ha sido pagado.</p>
            <p style="margin:0;">No se realizarán cargos adicionales.</p>
            <p style="margin:4px 0 0 0;"><span style="font-weight:700;">Total pagado:</span> <span style="font-weight:700;">${formatCurrencyAmount(total, booking.currency_code || "EUR")}</span></p>
          </div>
          <div>
            <p style="margin:0;">Este alojamiento acepta las siguientes formas de pago: American Express, Visa, Diners Club, Maestro</p>
          </div>
          <div style="grid-column:1 / span 2;">
            <p style="margin:8px 0 0 0;font-weight:600;">Información adicional</p>
            <p style="margin:2px 0 0 0;color:#334155;">Los suplementos adicionales (como cama supletoria) no están incluidos en el precio total. Si no te presentas o cancelas la reserva, es posible que el alojamiento te cargue los impuestos correspondientes. Recuerda leer la información importante que aparece a continuación, ya que puede contener datos relevantes que no se mencionan aquí.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function getHtml2Pdf() {
  const mod = await import("html2pdf.js");
  return (mod as any).default || mod;
}

export async function generateQrCode(url: string, width: number = 140): Promise<string | null> {
  try {
    const QRCode = await import("qrcode");
    const qr = (QRCode as any).default || QRCode;
    return await qr.toDataURL(url, { width, margin: 1 });
  } catch (err) {
    console.error("Error generating QR:", err);
    return null;
  }
}

async function renderHtmlToPdfBlob(innerHtml: string, filename: string): Promise<Blob> {
  const html2pdf = await getHtml2Pdf();

  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error("No se pudo inicializar el lienzo del documento PDF");
    }

    iframeDoc.open();
    iframeDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; border-color: #e5e7eb; }
    html, body { margin: 0; padding: 0; width: 794px; background: #ffffff; color: #000000; font-family: Arial, sans-serif; -webkit-print-color-adjust: exact; }
  </style>
</head>
<body>
  <div id="pdf-root">${innerHtml}</div>
</body>
</html>`);
    iframeDoc.close();

    const targetEl = iframeDoc.getElementById("pdf-root")?.firstElementChild as HTMLElement | null;
    if (!targetEl) {
      throw new Error("No se pudo construir la plantilla del PDF");
    }

    await waitForImagesInContainer(targetEl);

    let pdfBlob!: Blob;
    await html2pdf()
      .set({
        margin: 0,
        filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          letterRendering: true,
          logging: false,
          width: 794,
          windowWidth: 794,
          onclone: (clonedDoc: Document) => {
            clonedDoc.querySelectorAll('link[rel="stylesheet"]').forEach((el) => el.remove());
          },
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
        pagebreak: { mode: ["avoid-all", "css", "legacy"] },
      })
      .from(targetEl)
      .toPdf()
      .get("pdf")
      .then((pdf: any) => {
        pdfBlob = pdf.output("blob");
      });

    return pdfBlob;
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function createReceiptPdfBlob(
  booking: PublicBookingData,
): Promise<{ blob: Blob; filename: string }> {
  const qrDataUrl = await generateQrCode(`https://vueloaseguro.es/download/${booking.code || ""}`, 140);
  const logoSrc = await resolveBookingHeaderLogo(booking);
  const filename = `Comprobante_${booking.code || booking.id || "RESERVA"}.pdf`;
  const html = buildReceiptInnerHtml(booking, logoSrc, qrDataUrl);
  const blob = await renderHtmlToPdfBlob(html, filename);
  return { blob, filename };
}

export async function createReservationPdfBlob(
  booking: PublicBookingData,
): Promise<{ blob: Blob; filename: string }> {
  const qrDataUrl = await generateQrCode(`https://vueloaseguro.es/download/${booking.code || ""}`, 120);
  const logoSrc = await resolveBookingHeaderLogo(booking);
  const firstImgSrc = await resolveImageDataUrl(booking.first_image, booking.apiBaseUsed);
  const secondImgSrc = await resolveImageDataUrl(booking.second_image, booking.apiBaseUsed);
  const filename = `Reserva_${booking.code || booking.id || "RESERVA"}.pdf`;
  const html = buildReservationInnerHtml(booking, logoSrc, firstImgSrc, secondImgSrc, qrDataUrl);
  const blob = await renderHtmlToPdfBlob(html, filename);
  return { blob, filename };
}

export async function downloadReceiptPdf(booking: PublicBookingData): Promise<void> {
  const { blob, filename } = await createReceiptPdfBlob(booking);
  triggerBrowserDownload(blob, filename);
}

export async function downloadReservationPdf(booking: PublicBookingData): Promise<void> {
  const { blob, filename } = await createReservationPdfBlob(booking);
  triggerBrowserDownload(blob, filename);
}

export async function sendBookingDocumentsByEmail(booking: PublicBookingData): Promise<void> {
  if (!booking.id) {
    throw new Error("ID de reserva no disponible");
  }
  const { blob: receiptBlob, filename: receiptName } = await createReceiptPdfBlob(booking);
  const { blob: reservationBlob, filename: reservationName } =
    await createReservationPdfBlob(booking);

  const formData = new FormData();
  formData.append("receipt_pdf", receiptBlob, receiptName);
  formData.append("reservation_pdf", reservationBlob, reservationName);

  const apiBase = getPrimaryApiBase(booking.apiBaseUsed);
  const sendUrl = buildApiUrl(apiBase, `/users/api/bookings/${booking.id}/send-receipt/`);
  const res = await fetch(sendUrl, {
    method: "POST",
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Error al enviar el correo");
  }
}


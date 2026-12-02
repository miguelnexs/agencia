import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import {
  Compass,
  CheckCircle2,
  MapPin,
  Calendar,
  Users,
  Phone,
  Mail,
  FileText,
  Download,
  Send,
  HelpCircle,
  ArrowLeft,
  KeyRound,
  BedDouble,
  Sparkles,
  ShieldCheck,
  Loader2,
  ChevronDown,
  AlertCircle,
  Eye,
} from "lucide-react";
import {
  type PublicBookingData,
  fetchBookingByCode,
  resolvePublicMediaUrl,
  formatCurrencyAmount,
  formatRoomTypeLabel,
  downloadReceiptPdf,
  downloadReservationPdf,
  sendBookingDocumentsByEmail,
  buildReceiptInnerHtml,
  buildReservationInnerHtml,
  generateQrCode,
} from "@/lib/booking-pdf";
import { BookingCodeModal } from "@/components/BookingCodeModal";
import { VueloSeguroLogo, VUELOSEGURO_LOGO_DATA_URI } from "@/components/VueloSeguroLogo";

export const Route = createFileRoute("/download/$code")({
  head: () => ({
    meta: [
      { title: "RUMBO — Documentación de Reserva y Recibo Oficial" },
      {
        name: "description",
        content:
          "Consulta los detalles de tu reserva confirmada y descarga tu recibo oficial y comprobante de alojamiento.",
      },
    ],
  }),
  component: DownloadBookingPage,
});

function DownloadBookingPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const normalizedCode = (code || "-").toUpperCase();

  const [booking, setBooking] = useState<PublicBookingData>({ code: normalizedCode });
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [downloadingReceipt, setDownloadingReceipt] = useState(false);
  const [downloadingReservation, setDownloadingReservation] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [confirmEmailOpen, setConfirmEmailOpen] = useState(false);
  const [emailSentOpen, setEmailSentOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<"reservation" | "receipt">("reservation");
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    title: string;
    description: string;
  } | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>("faq-1");

  const showToast = (
    type: "success" | "error",
    title: string,
    description: string,
  ) => {
    setToastMessage({ type, title, description });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.title === title ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    let active = true;
    setLoadingInitial(true);
    setFetchError(null);

    try {
      const cached = localStorage.getItem(`booking:${normalizedCode}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        setBooking({ code: normalizedCode, ...parsed });
      }
    } catch {
      // ignore cache errors
    }

    fetchBookingByCode(normalizedCode)
      .then((fresh) => {
        if (!active) return;
        setBooking(fresh);
        setLoadingInitial(false);
      })
      .catch((err: any) => {
        if (!active) return;
        setLoadingInitial(false);
        const cached = localStorage.getItem(`booking:${normalizedCode}`);
        if (cached) {
          showToast(
            "error",
            "Modo sin conexión",
            "Mostrando los últimos datos guardados de tu reserva.",
          );
        } else {
          setFetchError(
            err?.message || "No se encontró una reserva con este código.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [normalizedCode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = `https://vueloaseguro.es/download/${booking.code || normalizedCode}`;
    generateQrCode(url, 140).then((qr) => setQrPreviewUrl(qr));
  }, [booking.code, normalizedCode]);

  useEffect(() => {
    const updateScale = () => {
      const el = previewContainerRef.current;
      if (!el) return;
      const availableWidth = el.clientWidth - 24;
      const scale = Math.min(1, Math.max(0.34, availableWidth / 794));
      setPreviewScale(scale);
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [loadingInitial, previewTab]);

  const handleDownloadReceipt = async () => {
    try {
      setDownloadingReceipt(true);
      await downloadReceiptPdf(booking);
      showToast(
        "success",
        "Recibo descargado",
        `Se ha generado y descargado Comprobante_${booking.code}.pdf correctamente.`,
      );
    } catch (err: any) {
      console.error("Error generating receipt PDF:", err);
      showToast(
        "error",
        "Error",
        err?.message || "No se pudo generar el recibo en PDF.",
      );
    } finally {
      setDownloadingReceipt(false);
    }
  };

  const handleDownloadReservation = async () => {
    try {
      setDownloadingReservation(true);
      await downloadReservationPdf(booking);
      showToast(
        "success",
        "Reserva descargada",
        `Se ha generado y descargado Reserva_${booking.code}.pdf correctamente.`,
      );
    } catch (err: any) {
      console.error("Error generating reservation PDF:", err);
      showToast(
        "error",
        "Error",
        err?.message || "No se pudo generar el comprobante de reserva.",
      );
    } finally {
      setDownloadingReservation(false);
    }
  };

  const handleConfirmSendEmail = async () => {
    try {
      setSendingEmail(true);
      await sendBookingDocumentsByEmail(booking);
      setConfirmEmailOpen(false);
      setEmailSentOpen(true);
      showToast(
        "success",
        "Correo enviado",
        "Hemos enviado tu reserva y recibo por correo electrónico.",
      );
    } catch (err: any) {
      showToast(
        "error",
        "Error al enviar",
        err?.message || "No se pudo enviar el correo en este momento.",
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const heroImage = resolvePublicMediaUrl(
    booking.first_image,
    booking.apiBaseUsed,
  );
  const secondaryImage = resolvePublicMediaUrl(
    booking.second_image,
    booking.apiBaseUsed,
  );
  const customLogoUrl =
    resolvePublicMediaUrl(booking.logo_image, booking.apiBaseUsed) || VUELOSEGURO_LOGO_DATA_URI;

  const checkInDate = booking.check_in_date
    ? new Date(booking.check_in_date)
    : undefined;
  const checkOutDate = booking.check_out_date
    ? new Date(booking.check_out_date)
    : undefined;
  const rawNights =
    checkInDate && checkOutDate
      ? Math.round(
          (checkOutDate.getTime() - checkInDate.getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : undefined;
  const nights =
    typeof rawNights === "number" && !isNaN(rawNights)
      ? Math.max(1, rawNights)
      : undefined;
  const perNight = Number(booking.room_value ?? booking.total ?? 0);
  const roomsCount = Number(booking.rooms_count || 1);
  const subtotalPerNight = perNight * roomsCount;
  const totalAmount = nights ? subtotalPerNight * nights : subtotalPerNight;

  const previewHtml =
    previewTab === "reservation"
      ? buildReservationInnerHtml(
          booking,
          customLogoUrl,
          heroImage,
          secondaryImage,
          qrPreviewUrl,
        )
      : buildReceiptInnerHtml(booking, customLogoUrl, qrPreviewUrl);

  const faqs = [
    {
      id: "faq-1",
      q: "¿Cómo descargo mis documentos oficiales?",
      a: "Utiliza los botones 'Descargar Recibo' y 'Descargar Reserva'. Ambos archivos se generan exactamente con el formato oficial A4 listos para guardar, compartir o presentar desde tu celular.",
    },
    {
      id: "faq-2",
      q: "¿Puedo modificar o actualizar mi reserva?",
      a: "Sí. Comunícate con nuestro equipo de conserjería indicando tu código de confirmación para gestionar cambios de fechas, categoría de habitación o servicios especiales.",
    },
    {
      id: "faq-3",
      q: "No encuentro los documentos en mi correo",
      a: "Revisa tu bandeja de entrada o carpeta de promociones/spam. También puedes pulsar 'Enviar por Correo' en esta misma página para reenviar ambos PDFs al instante.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col pb-24 lg:pb-12">
      {/* Compact, Mobile-First Editorial Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 sm:h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <VueloSeguroLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-bold text-secondary-foreground transition hover:bg-muted active:scale-95 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Cambiar código</span>
              <span className="sm:hidden">Código</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-bold text-ink-foreground transition hover:opacity-90 active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Volver al inicio</span>
              <span className="sm:hidden">Inicio</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 sm:max-w-sm rounded-2xl border border-border bg-card p-4 shadow-soft ring-1 ring-border animate-in slide-in-from-bottom-5">
          <div className="flex items-start gap-3">
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
            )}
            <div>
              <p className="text-sm font-bold text-foreground">
                {toastMessage.title}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {toastMessage.description}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {loadingInitial && !booking.hotel_name ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 font-display text-xl font-bold text-foreground">
              Recuperando tu expediente de viaje...
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Código #{normalizedCode}
            </p>
          </div>
        ) : fetchError && !booking.hotel_name ? (
          <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 text-center shadow-soft">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-foreground">
              Código no encontrado
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{fetchError}</p>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setCodeModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-sunset px-6 py-3 text-xs font-bold text-primary-foreground shadow-soft transition hover:opacity-95 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                Probar otro código
              </button>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-6 py-3 text-xs font-bold text-secondary-foreground transition hover:bg-muted"
              >
                Volver al inicio
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {/* Editorial Confirmation Header */}
            <div className="text-center space-y-2.5 sm:space-y-3">
              <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Reserva Confirmada · #{booking.code}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
                ¡Todo listo{booking.first_name ? `, ${booking.first_name}` : ""}!
              </h1>
              <p className="mx-auto max-w-xl text-sm sm:text-base text-muted-foreground leading-relaxed px-2">
                Tu estancia en{" "}
                <span className="font-bold text-foreground">
                  {booking.hotel_name || "tu alojamiento seleccionado"}
                </span>{" "}
                está confirmada. Descarga tranquilamente tu{" "}
                <strong className="text-foreground">Recibo</strong> y tu{" "}
                <strong className="text-foreground">Comprobante de Reserva</strong> oficiales.
              </p>
            </div>

            {/* Mobile/Tablet Quick Download Card (immediately accessible at top on phones!) */}
            <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-soft lg:hidden">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    Tus Documentos Oficiales (PDF)
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-primary">
                  #{booking.code}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  disabled={downloadingReceipt}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-sunset px-3 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {downloadingReceipt ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {downloadingReceipt ? "Generando..." : "Descargar Recibo"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadReservation}
                  disabled={downloadingReservation}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink px-3 text-xs sm:text-sm font-bold text-ink-foreground shadow-sm transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {downloadingReservation ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <Download className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {downloadingReservation ? "Generando..." : "Descargar Reserva"}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setConfirmEmailOpen(true)}
                disabled={sendingEmail}
                className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 text-xs font-bold text-secondary-foreground transition hover:bg-muted active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {sendingEmail ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    Enviando documentos...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5 text-primary" />
                    Enviar Recibo y Reserva a mi correo
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8 lg:items-start">
              {/* Left 2 Columns: Hotel, Official Document Preview & Booking Details */}
              <div className="lg:col-span-2 space-y-5 sm:space-y-6">
                {/* Main Hotel Boarding-Pass Card */}
                <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
                  {heroImage ? (
                    <div className="relative h-52 sm:h-72 w-full overflow-hidden bg-ink">
                      <img
                        src={heroImage}
                        alt={booking.hotel_name || "Alojamiento"}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-fade" />
                      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 px-3 py-1 text-[11px] font-bold text-white shadow-md backdrop-blur-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmada
                        </span>
                      </div>
                      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 rounded-xl bg-white/95 px-2.5 py-1.5 shadow-md backdrop-blur-md">
                        <img
                          src={customLogoUrl}
                          alt="Logo Agencia"
                          className="h-6 sm:h-8 w-auto max-w-[120px] sm:max-w-[140px] object-contain"
                        />
                      </div>
                      <div className="absolute bottom-3.5 left-4 right-4 sm:bottom-5 sm:left-6 sm:right-6 text-ink-foreground">
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-ink-foreground/80">
                          Alojamiento Oficial
                        </p>
                        <h2 className="font-display text-xl sm:text-3xl font-extrabold leading-snug drop-warm">
                          {booking.hotel_name}
                        </h2>
                      </div>
                    </div>
                  ) : (
                    <div className="border-b border-border p-5 sm:p-7 flex items-center justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 text-[11px] font-bold text-emerald-700 mb-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Confirmada
                        </span>
                        <h2 className="font-display text-xl sm:text-3xl font-extrabold text-foreground">
                          {booking.hotel_name || "Alojamiento Confirmado"}
                        </h2>
                      </div>
                      <img
                        src={customLogoUrl}
                        alt="Logo Agencia"
                        className="h-10 sm:h-12 w-auto max-w-[140px] object-contain"
                      />
                    </div>
                  )}

                  <div className="p-4 sm:p-7 space-y-5">
                    {/* Address & Secondary Thumbnail */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5 sm:mt-0" />
                        <span className="leading-snug">
                          {booking.address ||
                            booking.location ||
                            "Dirección confirmada en el comprobante"}
                        </span>
                      </div>
                      {secondaryImage && (
                        <img
                          src={secondaryImage}
                          alt="Vista del alojamiento"
                          className="h-11 w-16 sm:h-12 sm:w-20 shrink-0 rounded-xl border border-border object-cover"
                        />
                      )}
                    </div>

                    {/* Side-by-Side Boarding-Pass Check-in / Check-out */}
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 rounded-2xl border border-border bg-secondary/50 p-3.5 sm:p-5">
                      <div className="space-y-1 pr-2 border-r border-border/80">
                        <p className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>Entrada</span>
                        </p>
                        <p className="font-display text-base sm:text-xl font-extrabold text-foreground">
                          {booking.check_in_date || "-"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Desde las 15:00
                        </p>
                      </div>

                      <div className="space-y-1 pl-2 text-right">
                        <p className="flex items-center justify-end gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          <span>Salida</span>
                          <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                        </p>
                        <p className="font-display text-base sm:text-xl font-extrabold text-foreground">
                          {booking.check_out_date || "-"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Hasta las 12:00
                        </p>
                      </div>
                    </div>

                    {/* 2x2 Scannable Mobile Grid for Key Metadata */}
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                      <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Código Reserva
                        </p>
                        <p className="font-mono text-base sm:text-lg font-extrabold tracking-wider text-primary">
                          {booking.code}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Huéspedes
                        </p>
                        <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-foreground">
                          <Users className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">
                            {booking.guests_count || 1} Adulto(s)
                          </span>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Habitación
                        </p>
                        <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-foreground">
                          <BedDouble className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">
                            {formatRoomTypeLabel(booking.room_type)}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Teléfono Hotel
                        </p>
                        <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-foreground">
                          <Phone className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">{booking.phone || "-"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Interactive Preview of the Exact Reserva & Recibo PDFs */}
                <div className="rounded-3xl border border-border bg-card p-4 sm:p-7 shadow-soft">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                        <Eye className="h-3.5 w-3.5 text-primary" />
                        Vista Previa Oficial A4
                      </span>
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-foreground">
                        Tus Documentos Oficiales
                      </h3>
                    </div>

                    {/* Toggle Tabs: Reserva vs Recibo */}
                    <div className="grid grid-cols-2 rounded-2xl bg-secondary p-1 border border-border/70">
                      <button
                        type="button"
                        onClick={() => setPreviewTab("reservation")}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          previewTab === "reservation"
                            ? "bg-ink text-ink-foreground shadow-xs"
                            : "text-secondary-foreground hover:text-foreground"
                        }`}
                      >
                        Diseño Reserva
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab("receipt")}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                          previewTab === "receipt"
                            ? "bg-sunset text-primary-foreground shadow-xs"
                            : "text-secondary-foreground hover:text-foreground"
                        }`}
                      >
                        Diseño Recibo
                      </button>
                    </div>
                  </div>

                  {/* Scaled A4 Document Preview Box */}
                  <div
                    ref={previewContainerRef}
                    className="relative w-full overflow-hidden rounded-2xl border border-border bg-neutral-200/70 p-3 flex justify-center"
                    style={{
                      height: `${Math.round(1120 * previewScale) + 24}px`,
                    }}
                  >
                    <div
                      style={{
                        width: "794px",
                        height: "1120px",
                        transform: `scale(${previewScale})`,
                        transformOrigin: "top center",
                      }}
                      className="shadow-xl rounded-sm overflow-hidden bg-white shrink-0"
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                  </div>

                  {/* Direct Download Action under Preview */}
                  <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-muted-foreground text-center sm:text-left">
                      {previewTab === "reservation"
                        ? `Estás viendo el diseño oficial de Reserva_${booking.code}.pdf`
                        : `Estás viendo el diseño oficial de Comprobante_${booking.code}.pdf`}
                    </p>
                    <div className="flex w-full sm:w-auto items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownloadReceipt}
                        disabled={downloadingReceipt}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full bg-sunset px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {downloadingReceipt ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <FileText className="h-3.5 w-3.5" />
                        )}
                        Descargar Recibo
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadReservation}
                        disabled={downloadingReservation}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-ink-foreground shadow-xs transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
                      >
                        {downloadingReservation ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        Descargar Reserva
                      </button>
                    </div>
                  </div>
                </div>

                {/* Payment Summary Card */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-soft">
                  <div className="mb-4">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-foreground">
                      Resumen de pago
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Importe por noche, duración de estancia e impuestos incluidos
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
                    <div className="rounded-2xl border border-border/70 bg-secondary/40 p-3.5 sm:p-4 space-y-1">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Precio / noche
                      </p>
                      <p className="font-display text-base sm:text-xl font-extrabold text-foreground">
                        {formatCurrencyAmount(
                          subtotalPerNight,
                          booking.currency_code || "EUR",
                        )}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border/70 bg-secondary/40 p-3.5 sm:p-4 space-y-1">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Estancia
                      </p>
                      <p className="font-display text-base sm:text-xl font-extrabold text-foreground">
                        {typeof nights === "number" ? `${nights} noche(s)` : "-"}
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1 rounded-2xl bg-ink p-4 text-ink-foreground flex sm:block items-center justify-between sm:space-y-1">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-ink-foreground/75">
                        Total Pagado
                      </p>
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-primary">
                        {formatCurrencyAmount(
                          totalAmount,
                          booking.currency_code || "EUR",
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Guest Details Card */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-soft">
                  <div className="mb-4">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-foreground">
                      Datos del titular
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Información registrada para el check-in
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Nombre Completo
                      </p>
                      <p className="text-sm sm:text-base font-bold text-foreground">
                        {booking.first_name || "-"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-secondary/40 border border-border/60 p-3.5 sm:p-4 space-y-1">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Correo Electrónico
                      </p>
                      <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-foreground break-all">
                        <Mail className="h-4 w-4 text-primary shrink-0" />
                        <span>{booking.email || "-"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* FAQ Accordion */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-soft space-y-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-foreground mb-3">
                    Preguntas frecuentes
                  </h3>
                  {faqs.map((item) => {
                    const isOpen = openFaq === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-border/70 bg-background/60 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : item.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 text-left text-xs sm:text-sm font-bold text-foreground transition hover:text-primary cursor-pointer"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                              isOpen ? "rotate-180 text-primary" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-3.5 sm:px-5 sm:pb-4 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Important Info Notice */}
                <div className="flex items-start gap-3.5 sm:gap-4 rounded-3xl border border-primary/25 bg-primary/5 p-4 sm:p-6">
                  <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-full bg-sunset text-primary-foreground shadow-xs">
                    <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-base sm:text-lg font-bold text-foreground">
                      Información Importante para tu Check-in
                    </h4>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                      Recuerda presentar tu documento de identidad o pasaporte vigente
                      junto con el comprobante de reserva descargado en esta página al
                      momento de tu llegada al alojamiento.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Desktop Sticky Documentation & Help Sidebar */}
              <div className="space-y-6 lg:sticky lg:top-28">
                {/* Desktop Documentation Card */}
                <div className="hidden lg:block rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-soft">
                  <div className="mb-5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      Archivos Oficiales PDF
                    </span>
                    <h3 className="mt-1 font-display text-2xl font-extrabold text-foreground">
                      Documentación
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Descarga tu recibo de pago y tu comprobante de reserva en formato A4
                    </p>
                  </div>

                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={handleDownloadReceipt}
                      disabled={downloadingReceipt}
                      className="flex h-13 w-full items-center justify-between rounded-2xl bg-sunset px-5 text-sm font-bold text-primary-foreground shadow-soft transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {downloadingReceipt ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                        {downloadingReceipt
                          ? "Generando recibo..."
                          : "Descargar Recibo"}
                      </span>
                      <Download className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadReservation}
                      disabled={downloadingReservation}
                      className="flex h-13 w-full items-center justify-between rounded-2xl bg-ink px-5 text-sm font-bold text-ink-foreground shadow-soft transition hover:opacity-90 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        {downloadingReservation ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {downloadingReservation
                          ? "Generando reserva..."
                          : "Descargar Reserva"}
                      </span>
                      <FileText className="h-4 w-4" />
                    </button>

                    <div className="my-3 h-px bg-border" />

                    <button
                      type="button"
                      onClick={() => setConfirmEmailOpen(true)}
                      disabled={sendingEmail}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-secondary px-5 text-xs font-bold tracking-wide text-secondary-foreground transition hover:bg-muted active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      {sendingEmail ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          Enviando por correo...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 text-primary" />
                          Enviar por Correo Electrónico
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Help Box */}
                <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-soft space-y-3.5">
                  <div className="flex items-center gap-2 font-display text-lg font-extrabold text-foreground">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    ¿Necesitas asistencia?
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Nuestro equipo de conserjería está disponible 24/7 para ayudarte con
                    cualquier detalle de tu itinerario o reserva.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 text-xs pt-1">
                    <div className="flex items-center gap-2 rounded-xl bg-secondary/50 px-3.5 py-2.5 font-bold text-foreground">
                      <Phone className="h-4 w-4 text-primary shrink-0" />
                      <span>+34 900 123 456</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-secondary/50 px-3.5 py-2.5 font-bold text-foreground">
                      <Mail className="h-4 w-4 text-primary shrink-0" />
                      <span>hola@rumboviajes.com</span>
                    </div>
                  </div>
                </div>

                <div className="hidden lg:block text-center">
                  <button
                    type="button"
                    onClick={() => navigate({ to: "/" })}
                    className="text-xs font-bold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer"
                  >
                    Volver a la página principal
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Fixed Bottom Action Bar on Mobile/Tablet so PDFs are always 1 tap away */}
      {!loadingInitial && !fetchError && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-background/95 px-3.5 py-2.5 backdrop-blur-xl shadow-soft lg:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadReceipt}
              disabled={downloadingReceipt}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-sunset px-3 text-xs font-bold text-primary-foreground shadow-xs transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {downloadingReceipt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <FileText className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Recibo PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadReservation}
              disabled={downloadingReservation}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-xs font-bold text-ink-foreground shadow-xs transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {downloadingReservation ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <Download className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Reserva PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmEmailOpen(true)}
              disabled={sendingEmail}
              aria-label="Enviar por correo"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-secondary text-secondary-foreground transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {sendingEmail ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : (
                <Send className="h-4 w-4 text-primary" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Confirm Send Email Modal */}
      {confirmEmailOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/75 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-card p-6 sm:p-8 text-center shadow-soft ring-1 ring-border animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border sm:hidden" />
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
              <Mail className="h-7 w-7" />
            </div>
            <h3 className="font-display text-2xl font-extrabold text-foreground">
              ¿Enviar reserva y recibo?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Se enviarán los archivos PDF del comprobante de reserva y el recibo al
              correo electrónico registrado ({booking.email || "del cliente"}).
            </p>
            <div className="mt-6 flex items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={sendingEmail}
                onClick={() => setConfirmEmailOpen(false)}
                className="flex-1 sm:flex-initial rounded-full bg-secondary px-5 py-3 text-xs font-bold text-secondary-foreground transition hover:bg-muted cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={sendingEmail}
                onClick={handleConfirmSendEmail}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full bg-sunset px-6 py-3 text-xs font-bold text-primary-foreground shadow-soft transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {sendingEmail ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  "Confirmar envío"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Sent Success Modal */}
      {emailSentOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/75 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-card p-6 sm:p-8 text-center shadow-soft ring-1 ring-border animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border sm:hidden" />
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="font-display text-2xl font-extrabold text-foreground">
              ¡Correo enviado!
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              La reserva y el recibo han sido enviados correctamente a la dirección de
              correo electrónico.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setEmailSentOpen(false)}
                className="w-full sm:w-auto rounded-full bg-ink px-8 py-3 text-xs font-bold text-ink-foreground shadow-soft transition hover:opacity-90 cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Switch Code Modal */}
      <BookingCodeModal
        open={codeModalOpen}
        onOpenChange={setCodeModalOpen}
        initialCode={booking.code}
      />
    </div>
  );
}

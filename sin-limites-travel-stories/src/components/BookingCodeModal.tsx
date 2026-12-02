import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { KeyRound, ArrowRight, X, ShieldCheck, Loader2, Sparkles } from "lucide-react";
import { fetchBookingByCode } from "@/lib/booking-pdf";

interface BookingCodeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCode?: string;
}

export function BookingCodeModal({
  open,
  onOpenChange,
  initialCode = "",
}: BookingCodeModalProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError("");
      if (initialCode) setCode(initialCode.toUpperCase());
    }
  }, [open, initialCode]);

  if (!open) return null;

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError("Por favor ingresa tu código de reserva.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await fetchBookingByCode(trimmed);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("allowed_code", trimmed);
      }
      onOpenChange(false);
      navigate({ to: "/download/$code", params: { code: trimmed } });
    } catch (err: any) {
      setError(
        err instanceof Error
          ? err.message
          : "Código no encontrado. Verifica e intenta nuevamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-ink/75 p-0 sm:p-4 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => !loading && onOpenChange(false)}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-t-3xl sm:rounded-3xl bg-card p-6 sm:p-8 text-card-foreground shadow-soft ring-1 ring-border animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle indicator */}
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border sm:hidden" />

        <button
          type="button"
          onClick={() => !loading && onOpenChange(false)}
          className="absolute top-5 right-5 grid h-9 w-9 place-items-center rounded-full bg-secondary text-secondary-foreground transition hover:bg-ink hover:text-ink-foreground cursor-pointer"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[11px] font-bold tracking-wider text-primary uppercase">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Portal de Viajeros
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Ingresa tu código de reserva
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Validaremos tu código de confirmación y te llevaremos directamente a tu recibo y
          comprobante de reserva listos para descargar.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              Código de confirmación
            </label>
            <div className="relative flex items-center">
              <KeyRound className="pointer-events-none absolute left-4 h-4 w-4 text-primary" />
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (error) setError("");
                }}
                placeholder="Ej. AEROA1"
                autoFocus
                disabled={loading}
                className="h-13 w-full rounded-2xl border border-border bg-background pl-11 pr-4 font-mono text-base font-bold tracking-widest text-foreground uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Verificación inmediata</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                disabled={loading}
                onClick={() => onOpenChange(false)}
                className="flex-1 sm:flex-initial rounded-full bg-secondary px-4 py-3 text-xs font-bold text-secondary-foreground transition hover:bg-muted cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full bg-sunset px-6 py-3 text-xs font-bold tracking-wide text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Validando...
                  </>
                ) : (
                  <>
                    Continuar
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

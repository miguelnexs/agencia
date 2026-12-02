import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { KeyRound, ArrowRight, ShieldCheck, Loader2, ArrowLeft } from "lucide-react";
import { VueloSeguroLogo } from "@/components/VueloSeguroLogo";
import { fetchBookingByCode } from "@/lib/booking-pdf";

export const Route = createFileRoute("/code")({
  head: () => ({
    meta: [
      { title: "VueloAseguro.es — Ingresa tu Código de Reserva" },
      {
        name: "description",
        content: "Consulta tu reserva y descarga tu recibo y comprobante oficial.",
      },
    ],
  }),
  component: CodeLookupPage,
});

function CodeLookupPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/80 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5">
            <VueloSeguroLogo size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-ink-foreground transition hover:opacity-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-soft">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Ingresa tu código de reserva
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Usaremos tu código para validar tu expediente y llevarte a la página de
            descargas de recibo y reserva.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="relative flex items-center">
              <KeyRound className="pointer-events-none absolute left-4 h-4 w-4 text-primary" />
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (error) setError("");
                }}
                placeholder="Código (p.ej. AEROA1)"
                autoFocus
                disabled={loading}
                className="h-13 w-full rounded-2xl border border-border bg-background pl-11 pr-4 font-mono text-base font-bold tracking-widest text-foreground uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sunset px-6 text-xs font-bold tracking-wide text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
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

            <div className="flex items-center justify-center gap-1.5 pt-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Descarga inmediata de Recibo y Comprobante PDF</span>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

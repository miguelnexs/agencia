import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KeyRound, FileText, ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { BookingCodeModal } from "@/components/BookingCodeModal";
import { VueloSeguroLogo } from "@/components/VueloSeguroLogo";
import { fetchBookingByCode } from "@/lib/booking-pdf";
import hero from "@/assets/hero.jpg";
import p1 from "@/assets/p1.jpg";
import p2 from "@/assets/p2.jpg";
import p3 from "@/assets/p3.jpg";
import p4 from "@/assets/p4.jpg";
import p5 from "@/assets/p5.jpg";
import p6 from "@/assets/p6.jpg";
import p7 from "@/assets/p7.jpg";
import p8 from "@/assets/p8.jpg";
import p9 from "@/assets/p9.jpg";
import p10 from "@/assets/p10.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VueloAseguro.es — Agencia de viajes, reservas y paisajes" },
      { name: "description", content: "Descubre los paisajes que capturan nuestros viajeros y descarga tu reserva oficial en vueloaseguro.es." },
      { property: "og:title", content: "VueloAseguro.es — Agencia de viajes y reservas" },
      { property: "og:description", content: "Paisajes reales y gestión oficial de reservas en vueloaseguro.es." },
    ],
  }),
  component: Index,
});

type Place = { img: string; name: string; country: string; cat: string; by: string; tall?: boolean; likes: number };

const PLACES: Place[] = [
  { img: p1, name: "Machu Picchu", country: "Perú", cat: "Montaña", by: "@laura.viaja", tall: true, likes: 2841 },
  { img: p2, name: "Santorini", country: "Grecia", cat: "Playa", by: "@andres.mundo", likes: 3120 },
  { img: p3, name: "Auroras boreales", country: "Islandia", cat: "Aventura", by: "@nordic.sofi", tall: true, likes: 4512 },
  { img: p6, name: "Cartagena", country: "Colombia", cat: "Ciudad", by: "@caribe.cami", likes: 1987 },
  { img: p7, name: "Costa Amalfitana", country: "Italia", cat: "Playa", by: "@limone.vale", tall: true, likes: 3902 },
  { img: p5, name: "Sahara", country: "Marruecos", cat: "Aventura", by: "@dunas.pablo", tall: true, likes: 2650 },
  { img: p4, name: "Kioto", country: "Japón", cat: "Ciudad", by: "@sakura.vale", likes: 3388 },
  { img: p8, name: "Catarata La Fortuna", country: "Costa Rica", cat: "Aventura", by: "@selva.dani", likes: 2733 },
  { img: hero, name: "Bora Bora", country: "Polinesia", cat: "Playa", by: "@isla.mateo", likes: 5204 },
  { img: p9, name: "Hallstatt", country: "Austria", cat: "Montaña", by: "@nieve.fer", tall: true, likes: 3410 },
  { img: p10, name: "Capadocia", country: "Turquía", cat: "Aventura", by: "@globos.ana", likes: 4180 },
];

const CATS = ["Todos", "Playa", "Montaña", "Ciudad", "Aventura"];

const MARQUEE = ["Islandia", "Perú", "Grecia", "Japón", "Marruecos", "Italia", "Colombia", "Costa Rica", "Polinesia", "Austria", "Turquía", "Noruega"];

const DESTACADOS = [
  { img: p3, name: "Islandia", country: "Auroras y glaciares", days: "7 días", season: "Ago – Mar", rating: "4.9" },
  { img: p1, name: "Machu Picchu", country: "Incas entre nubes", days: "5 días", season: "Abr – Oct", rating: "4.8" },
  { img: p7, name: "Costa Amalfitana", country: "Acantilados y limones", days: "6 días", season: "May – Sep", rating: "4.9" },
  { img: p10, name: "Capadocia", country: "Globos al amanecer", days: "4 días", season: "Abr – Jun", rating: "5.0" },
];

const TEMPORADAS = [
  { img: p4, name: "Primavera", pick: "Kioto en flor", months: "Mar – May" },
  { img: p2, name: "Verano", pick: "Islas griegas", months: "Jun – Ago" },
  { img: p10, name: "Otoño", pick: "Capadocia dorada", months: "Sep – Nov" },
  { img: p9, name: "Invierno", pick: "Alpes nevados", months: "Dic – Feb" },
];

const PASOS = [
  { n: "01", t: "Te inspiras", d: "Deslizas por la galería de nuestros viajeros y guardas la foto que te roba el sueño." },
  { n: "02", t: "La armamos", d: "Diseñamos la ruta a tu ritmo: hospedaje, traslados y guías que conocen cada rincón." },
  { n: "03", t: "La vives", d: "Vives el viaje y, si quieres, tu foto se une a la galería de la próxima temporada." },
];

const POSTALES = [
  { img: p6, cap: "Cartagena, atardecer amurallado", rot: "-rotate-3" },
  { img: p8, cap: "La Fortuna, selva mojada", rot: "rotate-2" },
  { img: p5, cap: "Sahara, noche de dunas", rot: "-rotate-2" },
  { img: p2, cap: "Santorini, azul infinito", rot: "rotate-3" },
  { img: p4, cap: "Kioto, callejón de sakura", rot: "-rotate-1" },
];

const FAQ = [
  { q: "¿Los viajes salen en grupo o a medida?", a: "Los dos. Hay salidas grupales con fecha fija y rutas diseñadas solo para ti, tu pareja o tu grupo." },
  { q: "¿Qué incluye una ruta?", a: "Hospedaje seleccionado, traslados internos, guía local en español y las experiencias marcadas en el itinerario." },
  { q: "¿Puedo cambiar algo del plan?", a: "Sí. Cada ruta se puede estirar, acortar o mezclar con otro destino antes de cerrarla." },
  { q: "¿Y si el clima arruina la foto?", a: "Tienes fecha alterna y un plan B local. Las auroras, por ejemplo, se persiguen hasta que aparecen." },
  { q: "¿Cómo llegan las fotos a la galería?", a: "Al volver compartes tus mejores tomas y las subimos con tu firma. La más votada abre la temporada siguiente." },
];

const VOCES: [string, string, string][] = [
  ["“Islandia superó todo lo que imaginé. Ver la aurora fue mágico.”", "Sofía R.", p3],
  ["“Organizaron cada detalle. Solo tuve que disfrutar Santorini.”", "Andrés M.", p2],
  ["“Machu Picchu al amanecer me cambió la vida.”", "Laura G.", p1],
];

const NAV = [
  ["Paisajes", "#paisajes"],
  ["Destinos", "#destinos"],
  ["Temporadas", "#temporadas"],
  ["Mi Reserva", "#mi-reserva"],
  ["Voces", "#voces"],
];

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-in={seen} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function Index() {
  const navigate = useNavigate();
  const [cat, setCat] = useState("Todos");
  const [open, setOpen] = useState<number | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [scrolled, setScrolled] = useState(false);
  const [touchX, setTouchX] = useState(0);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [inlineCode, setInlineCode] = useState("");
  const [inlineError, setInlineError] = useState("");
  const [inlineLoading, setInlineLoading] = useState(false);
  const list = PLACES.filter((p) => cat === "Todos" || p.cat === cat);

  const handleInlineLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inlineCode.trim().toUpperCase();
    if (!trimmed) {
      setInlineError("Ingresa tu código de reserva (ej. AEROA1)");
      return;
    }
    setInlineError("");
    setInlineLoading(true);
    try {
      await fetchBookingByCode(trimmed);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("allowed_code", trimmed);
      }
      navigate({ to: "/download/$code", params: { code: trimmed } });
    } catch (err: any) {
      setInlineError(err instanceof Error ? err.message : "Código no encontrado");
    } finally {
      setInlineLoading(false);
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => ((o ?? 0) + 1) % list.length);
      if (e.key === "ArrowLeft") setOpen((o) => ((o ?? 0) - 1 + list.length) % list.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, list.length]);

  const toggle = (n: string) => setLiked((l) => ({ ...l, [n]: !l[n] }));

  return (
    <main className="font-sans text-foreground">
      {/* Nav */}
      <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${scrolled ? "bg-background/90 shadow-soft backdrop-blur-xl" : ""}`}>
        <div className="flex items-center justify-between px-5 py-3.5 md:px-10">
          <VueloSeguroLogo size="sm" lightText={!scrolled} />
          <nav className={`hidden items-center gap-8 text-sm font-semibold md:flex ${scrolled ? "text-foreground" : "text-ink-foreground drop-warm"}`}>
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="transition hover:text-primary">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-sunset px-4 py-2 text-xs sm:text-sm font-bold text-primary-foreground shadow-glow transition hover:scale-105 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Ingresar código
            </button>
            <a
              href="#paisajes"
              className={`hidden sm:inline-block rounded-full px-5 py-2 text-sm font-semibold transition ${scrolled ? "bg-ink text-ink-foreground hover:bg-ink/85" : "bg-ink-foreground/15 text-ink-foreground backdrop-blur-md hover:bg-ink-foreground/25"}`}
            >
              Ver paisajes
            </a>
          </div>
        </div>
      </header>

      {/* Hero — corto */}
      <section className="relative h-[62svh] max-h-[680px] min-h-[440px] overflow-hidden bg-ink md:h-[70svh]">
        <img src={hero} alt="Bungalows sobre el agua al atardecer" width={1600} height={1008} className="absolute inset-0 h-full w-full object-cover animate-kenburns" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/60 to-transparent" />
        <div className="absolute inset-0 bg-fade" />
        <div className="relative z-10 flex h-full flex-col justify-end px-5 pb-10 md:px-10 md:pb-14">
          <p className="animate-rise text-xs font-semibold uppercase tracking-[0.3em] text-ink-foreground/85 sm:text-sm">+12.000 viajeros felices</p>
          <h1 className="animate-rise mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[0.98] text-ink-foreground drop-warm sm:text-6xl md:text-7xl" style={{ animationDelay: ".12s" }}>
            El mundo que <em className="text-sunset-bright">sueñas</em>, visto por quienes ya lo vivieron.
          </h1>
          <div className="animate-rise mt-6 flex flex-wrap items-center gap-3 sm:gap-4" style={{ animationDelay: ".26s" }}>
            <a href="#paisajes" className="rounded-full bg-sunset px-7 py-3.5 font-bold text-primary-foreground shadow-glow transition hover:scale-105">
              Ver paisajes
            </a>
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-ink-foreground px-7 py-3.5 font-bold text-ink shadow-soft transition hover:scale-105 cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-primary" />
              Ingresar código
            </button>
            <a href="#destinos" className="rounded-full border border-ink-foreground/45 bg-ink/25 px-7 py-3.5 font-bold text-ink-foreground backdrop-blur-sm transition hover:bg-ink/40">
              Destinos
            </a>
          </div>
        </div>
      </section>

      {/* Portal rápido de Consulta de Reserva y Descarga de Documentos */}
      <section id="mi-reserva" className="scroll-mt-20 border-b border-border bg-card px-4 py-8 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 rounded-3xl border border-border bg-background p-6 shadow-soft lg:flex-row lg:items-center lg:justify-between lg:p-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-primary">
              <FileText className="h-3.5 w-3.5 text-primary" />
              Documentación Oficial de Viaje
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              ¿Ya tienes una reserva confirmada?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ingresa tu código de confirmación para visualizar tu itinerario y descargar al instante tu{" "}
              <strong className="text-foreground">Recibo Oficial</strong> y{" "}
              <strong className="text-foreground">Comprobante de Reserva (PDF)</strong>.
            </p>
          </div>

          <form onSubmit={handleInlineLookup} className="w-full max-w-md space-y-2">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                <input
                  type="text"
                  value={inlineCode}
                  onChange={(e) => {
                    setInlineCode(e.target.value.toUpperCase());
                    if (inlineError) setInlineError("");
                  }}
                  placeholder="Código (p.ej. AEROA1)"
                  disabled={inlineLoading}
                  className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-4 font-mono text-sm font-bold tracking-widest text-foreground uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="submit"
                disabled={inlineLoading}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 text-xs font-bold uppercase tracking-wider text-ink-foreground transition hover:bg-sunset hover:text-primary-foreground disabled:opacity-60 cursor-pointer"
              >
                {inlineLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Validando...
                  </>
                ) : (
                  <>
                    Consultar
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            {inlineError ? (
              <p className="px-3 text-xs font-semibold text-destructive">{inlineError}</p>
            ) : (
              <p className="flex items-center gap-1.5 px-3 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Validación directa y descarga de Recibo + Reserva en PDF A4
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 border-b border-border bg-background md:grid-cols-4">
        {[
          ["48", "Países"],
          ["12k", "Viajeros"],
          ["4.9★", "Reseñas"],
          ["1.2M", "Fotos"],
        ].map(([n, l], i) => (
          <Reveal key={l} delay={i * 90} className="px-4 py-6 text-center md:border-r md:last:border-r-0">
            <div className="font-display text-3xl font-extrabold text-primary md:text-4xl">{n}</div>
            <div className="mt-1 text-[11px] uppercase tracking-widest text-muted-foreground md:text-xs">{l}</div>
          </Reveal>
        ))}
      </section>

      {/* Marquee de países */}
      <section className="overflow-hidden border-b border-border bg-ink py-4">
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
          {[...MARQUEE, ...MARQUEE].map((c, i) => (
            <span key={`${c}-${i}`} className="pr-8 font-display text-lg font-bold uppercase tracking-[0.2em] text-ink-foreground/70 md:text-2xl">
              {c} <span className="text-primary">·</span>
            </span>
          ))}
        </div>
      </section>

      {/* Galería */}
      <section id="paisajes" className="scroll-mt-20 px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Galería</span>
            <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">
              Paisajes de nuestros <em className="text-sunset">viajeros</em>
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">Toca una foto para verla en grande, desliza para seguir y dale ♥ a la que te robe el sueño.</p>
          </Reveal>

          <div className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4">
            {CATS.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${cat === c ? "bg-ink text-ink-foreground" : "bg-secondary text-secondary-foreground hover:bg-muted"}`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="mt-8 columns-2 gap-3 md:columns-3 md:gap-5">
            {list.map((p, i) => (
              <figure
                key={p.name}
                className="group relative mb-3 cursor-pointer break-inside-avoid overflow-hidden rounded-2xl animate-rise md:mb-5"
                style={{ animationDelay: `${i * 0.06}s` }}
                onClick={() => setOpen(i)}
              >
                <img
                  src={p.img}
                  alt={`${p.name}, ${p.country}`}
                  loading="lazy"
                  className={`w-full object-cover transition duration-700 group-hover:scale-110 ${p.tall ? "aspect-[3/4]" : "aspect-[4/3]"}`}
                />
                <div className="absolute inset-0 bg-fade opacity-90" />
                <button
                  aria-label="Me gusta"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(p.name);
                  }}
                  className="absolute right-2 top-2 rounded-full bg-ink/40 px-3 py-1.5 text-xs font-bold text-ink-foreground backdrop-blur-md"
                >
                  <span key={String(liked[p.name])} className={`inline-block ${liked[p.name] ? "animate-pop text-primary" : ""}`}>
                    {liked[p.name] ? "♥" : "♡"}
                  </span>{" "}
                  {(p.likes + (liked[p.name] ? 1 : 0)).toLocaleString("es")}
                </button>
                <figcaption className="absolute inset-x-0 bottom-0 p-3 md:p-5">
                  <div className="font-display text-lg font-bold leading-tight text-ink-foreground md:text-2xl">{p.name}</div>
                  <div className="text-xs text-ink-foreground/75 md:text-sm">
                    {p.country} · {p.by}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Destinos destacados */}
      <section id="destinos" className="scroll-mt-20 bg-secondary/60 px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Rutas favoritas</span>
              <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">
                Destinos que <em className="text-sunset">repetimos</em>
              </h2>
            </div>
            <p className="max-w-sm text-sm text-muted-foreground">Cuatro rutas que nuestros viajeros no paran de recomendar. Desliza para verlas todas.</p>
          </Reveal>

          <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:px-0">
            {DESTACADOS.map((d, i) => (
              <Reveal key={d.name} delay={i * 100} className="w-[78%] shrink-0 snap-center md:w-auto">
                <article className="group overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-border transition hover:-translate-y-1.5 hover:shadow-glow">
                  <div className="relative overflow-hidden">
                    <img src={d.img} alt={d.name} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-fade opacity-85" />
                    <span className="absolute left-3 top-3 rounded-full bg-ink/45 px-3 py-1 text-xs font-bold text-ink-foreground backdrop-blur-md">★ {d.rating}</span>
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <div className="font-display text-2xl font-extrabold text-ink-foreground">{d.name}</div>
                      <div className="text-xs text-ink-foreground/80">{d.country}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4 text-xs font-semibold">
                    <span className="rounded-full bg-secondary px-3 py-1.5 text-secondary-foreground">{d.days}</span>
                    <span className="rounded-full bg-secondary px-3 py-1.5 text-secondary-foreground">{d.season}</span>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Temporadas */}
      <section id="temporadas" className="scroll-mt-20 px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Cuándo ir</span>
            <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">
              El año, <em className="text-sunset">cuatro veces</em> hermoso
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {TEMPORADAS.map((t, i) => (
              <Reveal key={t.name} delay={i * 90}>
                <article className="group relative overflow-hidden rounded-3xl">
                  <img src={t.img} alt={t.name} loading="lazy" className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-fade" />
                  <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-foreground/70">{t.months}</div>
                    <div className="font-display text-xl font-extrabold text-ink-foreground md:text-2xl">{t.name}</div>
                    <div className="text-xs text-ink-foreground/80">{t.pick}</div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pasos */}
      <section className="border-y border-border bg-ink px-4 py-16 text-ink-foreground md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="font-display text-4xl font-extrabold md:text-6xl">
              De la foto al <em className="text-sunset">boleto</em>
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-12">
            {PASOS.map((s, i) => (
              <Reveal key={s.n} delay={i * 120}>
                <div className="font-display text-6xl font-extrabold text-sunset-bright md:text-7xl">{s.n}</div>
                <h3 className="mt-3 font-display text-2xl font-bold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-foreground/85">{s.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Postales */}
      <section className="overflow-hidden px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Postales</span>
            <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">
              Lo que nos <em className="text-sunset">envían</em>
            </h2>
          </Reveal>
        </div>
        <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-6 md:mx-auto md:max-w-6xl md:justify-center md:overflow-visible">
          {POSTALES.map((p, i) => (
            <Reveal key={p.cap} delay={i * 90} className="w-[70%] shrink-0 snap-center sm:w-[46%] md:w-auto">
              <figure className={`${p.rot} rounded-sm bg-card p-3 pb-8 shadow-soft ring-1 ring-border transition duration-500 hover:rotate-0 hover:scale-[1.04] hover:shadow-glow`}>
                <img src={p.img} alt={p.cap} loading="lazy" className="aspect-square w-full object-cover" />
                <figcaption className="mt-3 px-1 text-center font-display text-sm italic text-muted-foreground">{p.cap}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Voces */}
      <section id="voces" className="scroll-mt-20 bg-secondary/60 px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Voces</span>
            <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">Lo que dicen al volver</h2>
          </Reveal>
          <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 md:grid md:grid-cols-3">
            {VOCES.map(([q, n, img], i) => (
              <Reveal key={n} delay={i * 110} className="w-[85%] shrink-0 snap-center md:w-auto">
                <div className="h-full rounded-3xl bg-ink p-6 text-ink-foreground ring-1 ring-ink/20">
                  <div className="text-primary">★★★★★</div>
                  <p className="mt-4 font-display text-xl italic leading-snug">{q}</p>
                  <div className="mt-6 flex items-center gap-3">
                    <img src={img} alt="" loading="lazy" className="h-11 w-11 rounded-full object-cover" />
                    <div className="font-bold">{n}</div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="px-4 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Antes de irte</span>
            <h2 className="mt-2 font-display text-4xl font-extrabold md:text-6xl">Preguntas de viajeros</h2>
          </Reveal>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={i * 60}>
                <details className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold md:text-xl">
                    {f.q}
                    <span className="shrink-0 text-primary transition-transform duration-300 group-open:rotate-45">＋</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Cierre decorativo */}
      <section className="relative mx-4 overflow-hidden rounded-3xl bg-ink md:mx-10">
        <img src={p10} alt="Globos sobre Capadocia al amanecer" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-ink/45" />
        <div className="absolute inset-0 bg-fade" />
        <div className="relative z-10 px-6 py-20 text-center md:px-16 md:py-28">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-extrabold leading-tight text-ink-foreground drop-warm md:text-6xl">
            Tu próxima foto <em className="text-sunset-bright">aún no está tomada</em>
          </h2>
          <a href="#paisajes" className="mt-8 inline-block rounded-full bg-sunset px-8 py-4 font-bold text-primary-foreground shadow-glow transition hover:scale-105">
            Volver a la galería
          </a>
        </div>
      </section>

      <footer className="mt-16 border-t border-border px-5 py-12 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <VueloSeguroLogo size="md" />
            <p className="mt-2 text-sm text-muted-foreground">Paisajes que se comparten, viajes seguros en vueloaseguro.es.</p>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-muted-foreground">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="transition hover:text-primary">
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-border pt-6 text-center text-xs text-muted-foreground">© 2026 VueloAseguro.es · Todos los derechos reservados</div>
      </footer>

      {/* Lightbox */}
      {open !== null && list[open] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95 backdrop-blur-sm"
          onClick={() => setOpen(null)}
          onTouchStart={(e) => setTouchX(e.touches[0]?.clientX ?? 0)}
          onTouchEnd={(e) => {
            const d = (e.changedTouches[0]?.clientX ?? touchX) - touchX;
            if (Math.abs(d) > 50) {
              e.stopPropagation();
              setOpen((o) => ((o ?? 0) + (d < 0 ? 1 : -1) + list.length) % list.length);
            }
          }}
        >
          <img key={list[open].name} src={list[open].img} alt={list[open].name} className="max-h-[80svh] max-w-[94vw] rounded-2xl object-contain animate-rise" />
          <div className="absolute inset-x-0 bottom-6 text-center text-ink-foreground">
            <div className="font-display text-2xl font-bold">
              {list[open].name}, {list[open].country}
            </div>
            <div className="text-sm opacity-70">
              Foto de {list[open].by} · {open + 1} de {list.length} · desliza para ver más
            </div>
          </div>
          <button aria-label="Cerrar" className="absolute right-4 top-4 h-11 w-11 rounded-full bg-ink-foreground/15 text-xl text-ink-foreground">
            ✕
          </button>
          <button
            aria-label="Anterior"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open - 1 + list.length) % list.length);
            }}
            className="absolute left-3 hidden h-12 w-12 rounded-full bg-ink-foreground/15 text-2xl text-ink-foreground md:block"
          >
            ‹
          </button>
          <button
            aria-label="Siguiente"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open + 1) % list.length);
            }}
            className="absolute right-3 hidden h-12 w-12 rounded-full bg-ink-foreground/15 text-2xl text-ink-foreground md:block"
          >
            ›
          </button>
        </div>
      )}

      {/* Modal para Ingresar Código de Reserva */}
      <BookingCodeModal open={codeModalOpen} onOpenChange={setCodeModalOpen} />
    </main>
  );
}

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Phone } from "lucide-react";

const PHONE = "+34983082785";

/**
 * Ventana del mensaje: del 1 de diciembre al 9 de enero (inclusive).
 * El 10 de enero de 2027 ya no se muestra.
 */
function isFestiveActive(now: Date) {
  const y = now.getFullYear();
  const jan10 = new Date(y, 0, 10);
  const [start, end] =
    now < jan10
      ? [new Date(y - 1, 11, 1), jan10]
      : [new Date(y, 11, 1), new Date(y + 1, 0, 10)];
  return now >= start && now < end;
}

const MARQUEE = [
  "🎄 ¡Felices Fiestas!",
  "✨ Gracias por un año más",
  "🎁 Que lo paseis de maravilla",
  "💜 Con cariño, Peluquería López García",
  "⭐ Nos vemos en 2027",
  "🥂 ¡Chocamos copas!",
  "❄️ Buenas fiestas, Las Delicias",
  "🚫 El 1 de enero de 2027 no abrimos",
];

const FLOATERS = [
  { emoji: "🎄", left: "5%", top: "16%", duration: 5.2 },
  { emoji: "✨", left: "18%", top: "62%", duration: 4.1 },
  { emoji: "🎁", left: "38%", top: "12%", duration: 6.0 },
  { emoji: "❄️", left: "62%", top: "68%", duration: 4.8 },
  { emoji: "🔔", left: "80%", top: "22%", duration: 5.6 },
  { emoji: "💜", left: "92%", top: "58%", duration: 4.4 },
];

const GREETING = ["¡Felices", "Fiestas!"];

export function FestiveBanner() {
  const [show, setShow] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    setShow(isFestiveActive(new Date()));
  }, []);

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.section
          aria-label="Felices Fiestas de Peluquería López García"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative overflow-hidden bg-accent text-accent-foreground"
        >
          {/* trama sutil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                "radial-gradient(currentColor 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />
          {/* destello que cruza la banda */}
          {!reduce && (
            <div
              aria-hidden="true"
              className="festive-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-primary-foreground/25 to-transparent"
            />
          )}

          {/* emojis flotando */}
          {!reduce &&
            FLOATERS.map((f) => (
              <motion.span
                key={f.emoji}
                aria-hidden="true"
                className="pointer-events-none absolute hidden select-none text-xl opacity-70 sm:block sm:text-2xl"
                style={{ left: f.left, top: f.top }}
                animate={{ y: [0, -12, 0], rotate: [0, 8, -6, 0] }}
                transition={{
                  duration: f.duration,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {f.emoji}
              </motion.span>
            ))}

          {/* cinta con mensajes en bucle */}
          <div className="relative overflow-hidden border-b border-primary-foreground/20 py-1.5">
            <div
              className={`flex w-max ${reduce ? "" : "festive-marquee"}`}
              aria-hidden="true"
            >
              {[...MARQUEE, ...MARQUEE].map((msg, i) => (
                <span
                  key={i}
                  className="whitespace-nowrap px-6 text-[0.72rem] uppercase tracking-[0.22em] text-primary-foreground/90"
                >
                  {msg}
                </span>
              ))}
            </div>
          </div>

          {/* mensaje principal */}
          <div className="relative mx-auto max-w-4xl px-4 py-9 text-center lg:py-11">
            <motion.h2
              className="font-display text-3xl leading-none sm:text-5xl"
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.13, delayChildren: 0.15 } },
              }}
            >
              {GREETING.map((word) => (
                <motion.span
                  key={word}
                  className="mr-[0.28em] inline-block last:mr-0"
                  variants={{
                    hidden: { opacity: 0, y: 16, filter: "blur(6px)" },
                    show: {
                      opacity: 1,
                      y: 0,
                      filter: "blur(0px)",
                      transition: { duration: 0.55, ease: "easeOut" },
                    },
                  }}
                >
                  {word}
                </motion.span>
              ))}
            </motion.h2>

            <motion.p
              className="mx-auto mt-4 max-w-xl text-sm text-primary-foreground/85 sm:text-base"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              Gracias por confiar en nosotras un año más. Que estas fiestas os
              salgan redondas y el 2027 os siente de maravilla. 🎄✨
            </motion.p>

            <motion.a
              href={`tel:${PHONE}`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-foreground px-6 py-3 text-sm font-medium tracking-wide text-accent shadow-[var(--shadow-soft)] transition-opacity hover:opacity-90"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.5 }}
            >
              <Phone className="h-4 w-4" /> Pedir cita por teléfono
            </motion.a>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

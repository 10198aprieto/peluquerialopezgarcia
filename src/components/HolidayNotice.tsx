import { useEffect, useState } from "react";
import { CalendarX2 } from "lucide-react";

const PHONE = "+34983082785";

/**
 * Aviso de festivo: el viernes 1 de enero de 2027 no se abre.
 * Se muestra hasta el 1 de enero de 2027 inclusive; a partir del
 * 2 de enero de 2027 desaparece solo.
 */
export function isHolidayActive(now: Date) {
  return now < new Date(2027, 0, 2);
}

/** Dice si el aviso del 1 de enero de 2027 sigue en pie. */
export function useHolidayActive() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(isHolidayActive(new Date()));
  }, []);

  return active;
}

export function HolidayNotice() {
  const show = useHolidayActive();

  if (!show) return null;

  return (
    <div className="mt-6 flex items-start gap-3 rounded-sm border border-accent/30 bg-accent-soft/60 p-4">
      <CalendarX2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <p className="text-sm leading-relaxed">
        <span className="font-medium text-accent">
          El viernes 1 de enero de 2027 no abrimos.
        </span>{" "}
        Si queréis asegurar hueco para esas fechas, llamad al{" "}
        <a
          href={`tel:${PHONE}`}
          className="underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
        >
          983 08 27 85
        </a>
        .
      </p>
    </div>
  );
}

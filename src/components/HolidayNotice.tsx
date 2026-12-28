import { useEffect, useState } from "react";
import { CalendarX2 } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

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
  const [dismissed, setDismissed] = useState(false);

  if (!show) return null;

  return (
    <>
    <Dialog open={show && !dismissed} onOpenChange={(open) => { if (!open) setDismissed(true); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-xl border-accent/30 p-7 text-center motion-reduce:animate-none">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent">
          <CalendarX2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Aviso importante</p>
        <DialogTitle className="text-3xl leading-tight text-accent">El 1 de enero no abrimos</DialogTitle>
        <DialogDescription className="text-base leading-relaxed">
          El viernes 1 de enero de 2027 la peluquería estará cerrada.
          Para pedir cita para otro día, llamad al 983 08 27 85.
        </DialogDescription>
        <a href={`tel:${PHONE}`} className="rounded-md bg-accent px-5 py-3 font-medium text-accent-foreground transition-opacity hover:opacity-90">Llamar para pedir cita</a>
        <DialogClose className="rounded-md border border-accent/30 px-5 py-3 font-medium text-accent transition-colors hover:bg-accent-soft">Entendido, seguir viendo la web</DialogClose>
      </DialogContent>
    </Dialog>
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
    </>
  );
}

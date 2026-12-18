import { CircleCheck, Pencil, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { text: "Escanea desde tu app bancaria", icon: Smartphone },
  { text: "Introduce el importe", icon: Pencil },
  { text: "Confirma el pago", icon: CircleCheck },
] as const;

/** Pasos que ve el cliente, en la pantalla y en la hoja impresa. */
export function CounterPaySteps({ className }: { className?: string }) {
  return (
    <ol className={cn("flex w-full flex-col gap-1.5", className)}>
      {STEPS.map((step) => (
        <li key={step.text} className="flex items-center gap-1.5">
          <span className="flex size-5 shrink-0 items-center justify-center text-primary">
            <step.icon aria-hidden="true" className="size-5 shrink-0" />
          </span>
          <span className="text-base font-semibold leading-6 text-foreground">
            {step.text}
          </span>
        </li>
      ))}
    </ol>
  );
}

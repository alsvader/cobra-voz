import { ArrowUpRight, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import "./counter-print-poster.css";

const SITE_URL = "https://cobra-voz.vercel.app/";

const PRINT_STEPS = [
  ["Escanea el QR", "Desde tu app bancaria."],
  ["Ingresa el importe", "Escribe el total de tu compra."],
  ["Confirma el pago", "Revisa el comercio y el importe."],
] as const;

export function CounterPrintHeader({ merchantName }: { merchantName: string }) {
  return (
    <>
      <header className="counter-print-masthead">
        <Logo className="counter-print-logo" />
        <p className="counter-print-method">
          <Smartphone aria-hidden="true" />
          Pago con CoDi
        </p>
      </header>
      <div className="counter-print-lead">
        <h2>
          Escanea y <span>paga aquí</span>
        </h2>
        <p>{merchantName}</p>
      </div>
    </>
  );
}

export function CounterPrintFooter() {
  return (
    <>
      <ol className="counter-print-instructions">
        {PRINT_STEPS.map(([title, detail], index) => (
          <li key={title}>
            <div className="counter-print-step-title">
              <span aria-hidden="true">{index + 1}</span>
              {title}
            </div>
            <p>{detail}</p>
          </li>
        ))}
      </ol>
      <aside className="counter-print-promotion">
        <div>
          <p className="counter-print-audience">¿Tienes un negocio?</p>
          <h3>Prueba CobraVoz</h3>
          <p>Cobra con tu voz y recibe pagos por QR.</p>
        </div>
        <a href={SITE_URL}>
          cobra-voz.vercel.app
          <ArrowUpRight aria-hidden="true" />
        </a>
      </aside>
    </>
  );
}

import { ArrowUpRight, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import {
  POSTER_SITE,
  POSTER_SITE_URL,
  POSTER_STEPS,
} from "@/modules/counter/poster-copy";
import "./counter-print-poster.css";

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
        {POSTER_STEPS.map(([title, detail], index) => (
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
        <a href={POSTER_SITE_URL}>
          {POSTER_SITE}
          <ArrowUpRight aria-hidden="true" />
        </a>
      </aside>
    </>
  );
}

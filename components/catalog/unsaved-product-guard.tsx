"use client";

import { useEffect } from "react";

function snapshot(form: HTMLFormElement): string {
  return JSON.stringify(
    Array.from(new FormData(form), ([name, value]) => [
      name,
      typeof value === "string" ? value : [value.name, value.size, value.type],
    ]),
  );
}

/** Protege los formularios independientes de la ficha ante navegación y otros guardados. */
export function UnsavedProductGuard() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-product-detail]");
    if (!root) return;
    const initial = new Map<HTMLFormElement, string>();
    function registerForms() {
      for (const form of root!.querySelectorAll<HTMLFormElement>(
        "form[data-unsaved-product]",
      )) {
        if (!initial.has(form)) initial.set(form, snapshot(form));
      }
      for (const form of initial.keys())
        if (!form.isConnected) initial.delete(form);
    }
    registerForms();
    const observer = new MutationObserver(registerForms);
    observer.observe(root, { childList: true, subtree: true });
    let allowedNavigation = false;
    let restoringHistory = false;
    let historyGuard = false;
    let allowTimer: ReturnType<typeof setTimeout> | undefined;

    function hasChanges(except?: HTMLFormElement): boolean {
      return Array.from(initial).some(
        ([form, value]) =>
          form !== except && form.isConnected && snapshot(form) !== value,
      );
    }
    function permitNavigation() {
      allowedNavigation = true;
      clearTimeout(allowTimer);
      allowTimer = setTimeout(() => {
        allowedNavigation = false;
      }, 2000);
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!allowedNavigation && hasChanges()) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function onInput(event: Event) {
      const target = event.target;
      if (
        !(target instanceof Element) ||
        !target.closest("form[data-unsaved-product]")
      )
        return;
      if (!historyGuard && hasChanges()) {
        // La entrada con la misma URL permite cancelar Atrás antes de que
        // el enrutador desmonte la ficha; no cambia el contexto del producto.
        window.history.pushState(null, "", window.location.href);
        historyGuard = true;
      }
    }
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const next = new URL(link.href, window.location.href);
      if (
        next.origin === window.location.origin &&
        next.pathname === window.location.pathname &&
        next.search === window.location.search
      )
        return;
      if (!hasChanges()) return;
      if (
        !window.confirm(
          "Tienes cambios sin guardar en el producto. ¿Quieres salir y descartarlos?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      } else permitNavigation();
    }
    function onSubmit(event: SubmitEvent) {
      const form = event.target;
      if (
        !(form instanceof HTMLFormElement) ||
        !form.closest("[data-product-detail]")
      )
        return;
      if (!hasChanges(form)) return;
      if (
        !window.confirm(
          "Hay cambios sin guardar en otras secciones. Si continúas, se perderán. ¿Quieres continuar?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      } else permitNavigation();
    }
    function onPopState(event: PopStateEvent) {
      if (restoringHistory) {
        restoringHistory = false;
        event.stopImmediatePropagation();
        return;
      }
      if (historyGuard) {
        event.stopImmediatePropagation();
        if (
          hasChanges() &&
          !window.confirm(
            "Tienes cambios sin guardar en el producto. ¿Quieres salir y descartarlos?",
          )
        ) {
          restoringHistory = true;
          window.history.forward();
        } else {
          historyGuard = false;
          permitNavigation();
          window.history.back();
        }
        return;
      }
      if (allowedNavigation || !hasChanges()) return;
      if (
        !window.confirm(
          "Tienes cambios sin guardar en el producto. ¿Quieres salir y descartarlos?",
        )
      ) {
        event.stopImmediatePropagation();
        restoringHistory = true;
        window.history.forward();
      } else permitNavigation();
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("popstate", onPopState, true);
    return () => {
      clearTimeout(allowTimer);
      observer.disconnect();
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("popstate", onPopState, true);
    };
  }, []);
  return null;
}

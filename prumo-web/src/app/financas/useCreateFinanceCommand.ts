"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ApiResult } from "../../lib/api/client";

type MarkerState = "present" | "absent" | "unavailable";
const markerEvent = "prumo-finance-command-marker";
const markerKey = (kind: string, householdId: string) =>
  `prumo-${kind}-unconfirmed:${householdId}`;

function subscribe(callback: () => void) {
  window.addEventListener(markerEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(markerEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function readMarker(kind: string, householdId: string): MarkerState {
  try {
    return sessionStorage.getItem(markerKey(kind, householdId)) === "1"
      ? "present"
      : "absent";
  } catch {
    return "unavailable";
  }
}

function writeMarker(kind: string, householdId: string): boolean {
  try {
    sessionStorage.setItem(markerKey(kind, householdId), "1");
    window.dispatchEvent(new Event(markerEvent));
    return true;
  } catch {
    return false;
  }
}

function clearMarker(kind: string, householdId: string) {
  try {
    sessionStorage.removeItem(markerKey(kind, householdId));
    window.dispatchEvent(new Event(markerEvent));
  } catch {
    /* Keep the marker so another request remains blocked. */
  }
}

export function useCreateFinanceCommand<Input, Output>(
  kind: "category" | "expense",
  householdId: string,
  create: (
    householdId: string,
    key: string,
    input: Input,
  ) => Promise<ApiResult<Output>>,
) {
  const router = useRouter();
  const active = useRef(true);
  const [attempt, setAttempt] = useState<{ key: string; input: Input } | null>(
    null,
  );
  const [uncertain, setUncertain] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [created, setCreated] = useState<Output | null>(null);
  const marker = useSyncExternalStore(
    subscribe,
    () => readMarker(kind, householdId),
    (): MarkerState => "absent",
  );
  const storageUnavailable = marker === "unavailable";
  const reconcileRequired = marker !== "absent" && attempt === null;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function submit(
    input: Input | null,
    onCreated: (output: Output, input: Input) => void,
  ) {
    if (pending || conflict || reconcileRequired || storageUnavailable) return;
    const current =
      uncertain && attempt
        ? attempt
        : input
          ? { key: crypto.randomUUID(), input }
          : null;
    if (!current) {
      setMessage("Confira os campos informados.");
      return;
    }
    if (!writeMarker(kind, householdId)) {
      setMessage(
        "O navegador não permite preservar esta tentativa. Ative o armazenamento da aba.",
      );
      return;
    }
    setAttempt(current);
    setPending(true);
    setCreated(null);
    setMessage(null);
    try {
      const result = await create(householdId, current.key, current.input);
      if (!active.current) return;
      if (result.status === 201 && result.data !== null) {
        setCreated(result.data);
        setAttempt(null);
        setUncertain(false);
        setConflict(false);
        clearMarker(kind, householdId);
        onCreated(result.data, current.input);
        router.refresh();
      } else if (result.status === 401) {
        setAttempt(null);
        setUncertain(false);
        clearMarker(kind, householdId);
        router.push("/entrar");
        router.refresh();
      } else if ([400, 403, 404].includes(result.status)) {
        setAttempt(null);
        setUncertain(false);
        clearMarker(kind, householdId);
        setMessage(
          result.status === 400
            ? "Dados inválidos. Corrija os campos."
            : result.status === 403
              ? "Você não tem permissão para esta operação."
              : "Household ou recurso indisponível. Atualize a página.",
        );
      } else if (result.status === 409) {
        setUncertain(true);
        setConflict(true);
        setMessage(
          "Pedido em conflito. Confira os registros antes de iniciar outra tentativa.",
        );
      } else {
        setUncertain(true);
        setMessage(
          "Resposta incerta. Tente novamente com os mesmos dados ou confira os registros.",
        );
      }
    } catch {
      if (active.current) {
        setUncertain(true);
        setMessage(
          "Resposta incerta. Tente novamente com os mesmos dados ou confira os registros.",
        );
      }
    } finally {
      if (active.current) setPending(false);
    }
  }

  function discard() {
    setAttempt(null);
    setUncertain(false);
    setConflict(false);
    setMessage(
      kind === "category"
        ? "Confira a lista de categorias antes de nova tentativa."
        : "Confira os movimentos da conta e o período relevante antes de nova tentativa.",
    );
    router.refresh();
  }

  function acknowledgeReconciliation() {
    setAttempt(null);
    setUncertain(false);
    setConflict(false);
    clearMarker(kind, householdId);
    setMessage(null);
    window.location.reload();
  }

  return {
    submit,
    discard,
    acknowledgeReconciliation,
    pending,
    uncertain,
    conflict,
    reconcileRequired,
    storageUnavailable,
    created,
    message: storageUnavailable
      ? "Armazenamento da aba indisponível. O envio está bloqueado."
      : reconcileRequired
        ? `Existe uma tentativa anterior de resposta incerta. Confira ${kind === "category" ? "a lista de categorias" : "os movimentos da conta"} antes de iniciar outra.`
        : message,
  };
}

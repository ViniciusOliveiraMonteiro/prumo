"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import type {
  CreateIncomeClient,
  CreateIncomeInput,
  IncomeCreated,
} from "../../lib/api/client";
import { incomeInput } from "../../lib/finance/income-input";

type Attempt = { key: string; input: CreateIncomeInput };
type MarkerState = "present" | "absent" | "unavailable";
const markerKey = (householdId: string) =>
  `prumo-income-unconfirmed:${householdId}`;
const markerEvent = "prumo-income-marker";

function subscribe(callback: () => void) {
  window.addEventListener(markerEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(markerEvent, callback);
    window.removeEventListener("storage", callback);
  };
}
function readMarker(householdId: string): MarkerState {
  try {
    return sessionStorage.getItem(markerKey(householdId)) === "1"
      ? "present"
      : "absent";
  } catch {
    return "unavailable";
  }
}
function writeMarker(householdId: string): boolean {
  try {
    sessionStorage.setItem(markerKey(householdId), "1");
    window.dispatchEvent(new Event(markerEvent));
    return true;
  } catch {
    return false;
  }
}
function clearMarker(householdId: string) {
  try {
    sessionStorage.removeItem(markerKey(householdId));
    window.dispatchEvent(new Event(markerEvent));
  } catch {
    /* Marker remains and blocks a new request. */
  }
}

export function useCreateIncome(
  client: CreateIncomeClient,
  householdId: string,
  initialAccountId: string,
) {
  const router = useRouter();
  const active = useRef(true);
  const [accountId, setAccountId] = useState(initialAccountId);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [created, setCreated] = useState<IncomeCreated | null>(null);
  const marker = useSyncExternalStore(
    subscribe,
    () => readMarker(householdId),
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || conflict || reconcileRequired) return;
    const input = uncertain
      ? attempt?.input
      : incomeInput(accountId, description, amount, effectiveDate);
    if (!input) {
      setMessage("Confira conta, descrição, valor positivo e dia efetivo.");
      return;
    }
    const current =
      uncertain && attempt ? attempt : { key: crypto.randomUUID(), input };
    if (!writeMarker(householdId)) {
      setMessage(
        "O navegador não permite preservar esta tentativa. Ative o armazenamento da aba.",
      );
      return;
    }
    setAttempt(current);
    setPending(true);
    setMessage(null);
    setCreated(null);
    try {
      const result = await client.create(
        householdId,
        current.key,
        current.input,
      );
      if (!active.current) return;
      if (result.status === 201 && result.data) {
        setCreated(result.data);
        setDescription("");
        setAmount("");
        setEffectiveDate("");
        setAttempt(null);
        setUncertain(false);
        setConflict(false);
        clearMarker(householdId);
        setMessage(
          result.data.state === "APPLIED"
            ? "Receita registrada e incluída no saldo do dia efetivo."
            : "Receita registrada como pendente anterior ao marco; saldo e receita ainda não mudaram.",
        );
        const url = new URL(window.location.href);
        url.searchParams.set("household", householdId);
        url.searchParams.set("account", current.input.accountId);
        url.searchParams.delete("cursor");
        router.replace(`${url.pathname}?${url.searchParams.toString()}`);
        router.refresh();
      } else if (result.status === 401) {
        setAttempt(null);
        setUncertain(false);
        clearMarker(householdId);
        router.push("/entrar");
        router.refresh();
      } else if ([400, 403, 404].includes(result.status)) {
        setAttempt(null);
        setUncertain(false);
        clearMarker(householdId);
        setMessage(
          result.status === 400
            ? "Dados inválidos. Corrija os campos."
            : result.status === 403
              ? "Você não tem permissão para registrar receita."
              : "Household ou conta indisponível. Atualize a página.",
        );
      } else if (result.status === 409) {
        setUncertain(true);
        setConflict(true);
        setMessage(
          "Pedido em conflito. Confira os movimentos antes de iniciar outra tentativa.",
        );
      } else {
        setUncertain(true);
        setMessage(
          "Resposta incerta. Tente novamente com os mesmos dados ou confira os movimentos.",
        );
      }
    } catch {
      if (!active.current) return;
      setUncertain(true);
      setMessage(
        "Resposta incerta. Tente novamente com os mesmos dados ou confira os movimentos.",
      );
    } finally {
      if (active.current) setPending(false);
    }
  }

  function discard() {
    setAttempt(null);
    setUncertain(false);
    setConflict(false);
    setMessage(
      "Confira os movimentos da conta e o período relevante antes de nova tentativa.",
    );
    router.refresh();
  }
  function acknowledgeReconciliation() {
    setAttempt(null);
    setUncertain(false);
    setConflict(false);
    clearMarker(householdId);
    setMessage(null);
    window.location.reload();
  }

  return {
    accountId,
    setAccountId,
    description,
    setDescription,
    amount,
    setAmount,
    effectiveDate,
    setEffectiveDate,
    pending,
    uncertain,
    conflict,
    reconcileRequired,
    storageUnavailable,
    created,
    submit,
    discard,
    acknowledgeReconciliation,
    message: storageUnavailable
      ? "Armazenamento da aba indisponível. O envio está bloqueado."
      : reconcileRequired
        ? "Existe uma tentativa anterior de resposta incerta. Use Consultar movimentos e confira a conta antes de iniciar outra."
        : message,
  };
}

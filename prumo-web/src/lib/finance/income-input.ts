import type { CreateIncomeInput } from "../api/client";

const maxCents = BigInt("9007199254740991");

export function incomeInput(
  accountId: string,
  description: string,
  amount: string,
  effectiveDate: string,
): CreateIncomeInput | null {
  const clean = amount.trim();
  if (!/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(clean))
    return null;
  const [whole, fraction = ""] = clean.replaceAll(".", "").split(",");
  const cents =
    BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0") || "0");
  const normalized = description.trim();
  if (
    !accountId ||
    cents < BigInt(1) ||
    cents > maxCents ||
    !normalized ||
    normalized.length > 240 ||
    normalized.includes("\0") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) ||
    effectiveDate.startsWith("0000-")
  )
    return null;
  const day = new Date(`${effectiveDate}T00:00:00.000Z`);
  if (
    Number.isNaN(day.getTime()) ||
    day.toISOString().slice(0, 10) !== effectiveDate
  )
    return null;
  return {
    accountId,
    amountCents: cents.toString(),
    currency: "BRL",
    effectiveDate,
    description: normalized,
  };
}

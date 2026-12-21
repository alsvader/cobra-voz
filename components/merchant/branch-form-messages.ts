import {
  BRANCH_NAME_MESSAGE,
  BRANCH_NAME_TAKEN_MESSAGE,
} from "@/modules/branches/service";

const ERRORS: Record<string, string> = {
  invalid_name: BRANCH_NAME_MESSAGE,
  name_taken: BRANCH_NAME_TAKEN_MESSAGE,
  unavailable: "No pudimos crear la sucursal. Inténtalo de nuevo.",
};

export function branchErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return ERRORS[code] ?? null;
}

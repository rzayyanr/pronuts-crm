import { useCallback, useState } from "react";
import { repo } from "../data/repository";
import type { CrmState } from "../domain/types";

/** Membaca state CRM dari repository dan menyediakan cara menyegarkan. */
export function useCrm() {
  const [state, setState] = useState<CrmState>(() => repo.getState());
  const refresh = useCallback(() => setState(repo.getState()), []);
  return { state, setState, refresh };
}

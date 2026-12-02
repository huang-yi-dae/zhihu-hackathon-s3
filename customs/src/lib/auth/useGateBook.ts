"use client";

import { useSyncExternalStore } from "react";
import {
  getGateBookServerSnapshot,
  getGateBookSnapshot,
  subscribeGateBook,
  type GateBookState,
} from "@/lib/auth/anonymous";

export function useGateBook(): GateBookState {
  return useSyncExternalStore(
    subscribeGateBook,
    getGateBookSnapshot,
    getGateBookServerSnapshot,
  );
}

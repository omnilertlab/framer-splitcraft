// Local useCustomCode hook — built on framer.subscribeToCustomCode.
// There is NO `useCustomCode` export in @framer/plugin (verified against
// the installed v5.1.0 types + PHASE2A audit §2.11). Do not import it.

import { useEffect, useState } from "react"
import { framer, type CustomCode } from "@framer/plugin"

export function useCustomCode(): CustomCode | null {
  const [customCode, setCustomCode] = useState<CustomCode | null>(null)

  useEffect(() => {
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    try {
      framer
        .getCustomCode()
        .then((code) => {
          if (!cancelled) setCustomCode(code)
        })
        .catch(() => {
          // Outside Framer (dev preview): leave null, UI shows "unavailable".
        })
      unsubscribe = framer.subscribeToCustomCode(setCustomCode)
    } catch {
      // Outside Framer the SDK throws on property access — stay null.
    }
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [])

  return customCode
}

// Permission gate that degrades gracefully outside Framer.
// `useIsAllowedTo` from the SDK throws synchronously in the server runtime
// (outside the Framer iframe), which unmounts the whole panel — verified
// in QA 2026-12-06. So we use `subscribeToIsAllowedTo` inside an effect
// (try/catch) instead. Inside Framer the subscription is authoritative;
// outside Framer we default to allowed so dev-preview/QA flows work.
import { useEffect, useState } from "react"
import { framer } from "@framer/plugin"

export function useCanMutate(): boolean {
  const [allowed, setAllowed] = useState(true)

  useEffect(() => {
    try {
      const unsubscribe = framer.subscribeToIsAllowedTo(
        "createCodeFile",
        "setCustomCode",
        "setPluginData",
        "CodeFile.setFileContent",
        setAllowed,
      )
      return unsubscribe
    } catch {
      // Outside Framer: stay allowed (demo mode).
      return undefined
    }
  }, [])

  return allowed
}

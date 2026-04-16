import { useCallback, useEffect, useRef, useState } from 'react'
import { Language, Parser } from 'web-tree-sitter'

export function normalizeRust(text: string): string {
  return text.trim().replace(/;+$/, '')
}

export function useRustValidator() {
  const parserRef = useRef<InstanceType<typeof Parser> | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Parser.init({ locateFile: () => '/tree-sitter.wasm' })
      .then(() => Language.load('/tree-sitter-rust.wasm'))
      .then(lang => {
        const p = new Parser()
        p.setLanguage(lang)
        parserRef.current = p
        setReady(true)
      })
      .catch((err: unknown) => console.error('[RustValidator] init failed', err))
  }, [])

  const validate = useCallback((text: string): boolean => {
    if (!parserRef.current) return false
    const normalized = normalizeRust(text)
    if (!normalized) return false
    try {
      const tree = parserRef.current.parse(normalized)
      return tree !== null && !tree.rootNode.hasError
    } catch {
      return false
    }
  }, [])

  return { validate, ready }
}

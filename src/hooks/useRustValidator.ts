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
      // Wrap in a function body so statements/expressions are valid at parse level.
      // Rust allows inner items (fn, struct, impl, trait) inside fn bodies, so this
      // works for all Rust constructs, not just expressions.
      const tree = parserRef.current.parse(`fn _(){${normalized};}`)
      if (tree === null || tree.rootNode.hasError) return false

      // Reject bare single identifiers: they are syntactically valid Rust but
      // indistinguishable from English labels (e.g. "Start", "End", "Note").
      const block = tree.rootNode.firstNamedChild?.childForFieldName('body')
      const stmts = block?.namedChildren ?? []
      if (
        stmts.length === 1 &&
        stmts[0].type === 'expression_statement' &&
        stmts[0].firstNamedChild?.type === 'identifier'
      ) return false

      return true
    } catch {
      return false
    }
  }, [])

  return { validate, ready }
}

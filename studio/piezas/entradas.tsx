import { useEffect, useState } from 'react'
import { Box, Button, Flex, Select, Text, TextInput } from '@sanity/ui'
import { set, unset, useClient, type ArrayOfPrimitivesInputProps, type StringInputProps } from 'sanity'

function useLista<T>(consulta: string): T[] | null {
  const cliente = useClient({ apiVersion: '2025-02-19' }), [lista, pon] = useState<T[] | null>(null)
  useEffect(() => { let vivo = true; cliente.fetch<T[]>(consulta, {}, { perspective: 'drafts' }).then((r) => vivo && pon(r)).catch(() => vivo && pon([])); return () => { vivo = false } }, [cliente, consulta])
  return lista
}

/** Un botón por local: se toca y queda marcado. Sirve para agotados y para platos de un solo local. */
export function LocalesInput({ value, onChange, readOnly }: ArrayOfPrimitivesInputProps) {
  const locales = useLista<{ id: string; nombre: string }>('*[_type=="local"]|order(orden asc){"id":identificador.current,nombre}'), V = (value ?? []) as string[]
  if (!locales) return <Text size={1} muted>Cargando los locales…</Text>
  const toca = (id: string) => { const n = V.includes(id) ? V.filter((v) => v !== id) : [...V, id]; onChange(n.length ? set(n) : unset()) }
  return <Flex gap={2} wrap="wrap">{locales.filter((l) => l.id).map((l) => <Button key={l.id} type="button" text={l.nombre} aria-pressed={V.includes(l.id)} mode={V.includes(l.id) ? 'default' : 'ghost'} tone={V.includes(l.id) ? 'critical' : 'default'} disabled={readOnly} onClick={() => toca(l.id)} />)}</Flex>
}

/** Desplegable con todos los platos de la carta. */
export function PlatoInput({ value = '', onChange, elementProps }: StringInputProps) {
  const S = useLista<{ nombre: string; platos: { id: string; nombre: string }[] }>('*[_type=="seccion"]|order(orden asc){"nombre":nombre.es,"platos":platos[]{"id":_key,"nombre":nombre.es}}')
  return <Select id={elementProps.id} ref={elementProps.ref as any} onFocus={elementProps.onFocus as any} onBlur={elementProps.onBlur as any} value={value} onChange={(e) => onChange(e.currentTarget.value ? set(e.currentTarget.value) : unset())}>
    <option value="">{S ? 'Elige un plato' : 'Cargando la carta…'}</option>
    {(S ?? []).map((s) => <optgroup key={s.nombre} label={s.nombre}>{(s.platos ?? []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</optgroup>)}
  </Select>
}

/** Color con su muestra y su código. */
export function ColorInput({ value = '', onChange, elementProps }: StringInputProps) {
  const cambia = (v: string) => onChange(v ? set(v.toLowerCase()) : unset())
  return <Flex gap={2} align="center"><input type="color" aria-label="Elegir color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => cambia(e.currentTarget.value)} style={{ width: 44, height: 36, padding: 0, border: 0, background: 'none', cursor: 'pointer' }} /><Box flex={1}><TextInput {...(elementProps as any)} value={value} onChange={(e) => cambia(e.currentTarget.value)} /></Box></Flex>
}

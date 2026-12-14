export type Link = { id: string; a: string; b: string; ohm: number }
export type Network = { p: string; n: string; links: Link[] }
export type Wiring = 'Single' | 'Series' | 'Parallel'
export type Load = { kind: Wiring; r: number; s: number }
export const load = (r: number, s = 100, kind: Wiring = 'Single'): Load => ({ r, s, kind })
export function network({ kind, r, s }: Load): Network {
  const mid = kind === 'Series' ? 'M' : 'N'
  const links = [{ id: 'R1', a: 'P', b: mid, ohm: r }]
  if (kind !== 'Single') links.push({ id: 'R2', a: kind === 'Series' ? 'M' : 'P', b: 'N', ohm: s })
  return { p: 'P', n: 'N', links }
}

// Solve the augmented matrix in place, using partial pivoting.
export function eliminate(rows: number[][]) {
  const n = rows.length
  const scale = Math.max(...rows.map((row) => Math.max(...row.slice(0, n).map(Math.abs))))
  for (let k = 0; k < n; k++) {
    let best = k
    for (let i = k + 1; i < n; i++) if (Math.abs(rows[i][k]) > Math.abs(rows[best][k])) best = i
    ;[rows[k], rows[best]] = [rows[best], rows[k]]
    const d = rows[k][k]
    if (Math.abs(d) <= 1e-12 * scale) throw Error('Singular conductance matrix')
    for (let j = k; j <= n; j++) rows[k][j] /= d
    for (let i = 0; i < n; i++) {
      if (i === k) continue
      const f = rows[i][k]
      for (let j = k; j <= n; j++) rows[i][j] -= f * rows[k][j]
    }
  }
  return rows.map((row) => row[n])
}

export function solve({ p, n, links }: Network, v: number) {
  if (p === n) throw Error('Short circuit')
  if (!p || !n || !Number.isFinite(v) || v < 0 || v > 5 || links.length > 12)
    throw Error('Invalid source or network')
  const ids = new Set<string>()
  for (const { id, a, b, ohm } of links) {
    if (!id || !a || !b || a === b || ids.has(id) || !Number.isFinite(ohm) || ohm < 10 || ohm > 10000)
      throw Error('Invalid resistor')
    ids.add(id)
  }
  const connected = (start: string) => {
    const seen = new Set([start])
    for (const node of seen)
      for (const { a, b } of links) {
        if (a === node) seen.add(b)
        if (b === node) seen.add(a)
      }
    return seen
  }
  const high = connected(p),
    open = !high.has(n)
  const active = new Set([...high, ...connected(n)])
  const floating = [...new Set(links.flatMap((e) => [e.a, e.b]))].filter((id) => !active.has(id))
  const edges = links.filter((e) => active.has(e.a))
  const unknown = [...active].filter((x) => x !== p && x !== n)
  // Solve once with unit excitation. This also defines Req when the actual source is zero.
  const unit = new Map([
    [p, 1],
    [n, 0],
  ])
  const size = unknown.length
  const rows = unknown.map((node, i) => {
    const row = Array<number>(size + 1).fill(0)
    for (const { a, b, ohm } of edges) {
      if (a !== node && b !== node) continue
      const other = a === node ? b : a
      row[i] += 1 / ohm
      if (unit.has(other)) row[size] += unit.get(other)! / ohm
      else row[unknown.indexOf(other)] -= 1 / ohm
    }
    return row
  })
  eliminate(rows).forEach((x, i) => unit.set(unknown[i], x))
  const balance = new Map([...active].map((id) => [id, 0]))
  const branch = edges.map(({ id, a, b, ohm }) => {
    const drop = unit.get(a)! - unit.get(b)!
    const amp = drop / ohm
    balance.set(a, balance.get(a)! + amp)
    balance.set(b, balance.get(b)! - amp)
    return { id, ohm, volts: drop * v, amps: amp * v, watts: drop * amp * v * v }
  })
  const g = open ? 0 : balance.get(p)!
  const watts = g * v * v
  if (
    !Number.isFinite(g) ||
    (!open && g <= 0) ||
    unknown.some((id) => Math.abs(balance.get(id)!) > 1e-12) ||
    Math.abs(branch.reduce((s, e) => s + e.watts, 0) - watts) > 1e-10
  )
    throw Error('Unstable solution')
  return {
    volts: v,
    amps: g * v,
    watts,
    req: open ? Infinity : 1 / g,
    branch,
    open,
    floating,
    nodes: new Map([...unit].map(([id, x]) => [id, x * v])),
  }
}
export const sample = (c: Load, v: number) => solve(network(c), v)
export function fmt(value: number, places = 2) {
  const rounded = Number(value.toFixed(places))
  // A nonzero branch can drop less than 0.005 V in the sandbox.
  return String(rounded === 0 && value !== 0 ? Number(value.toPrecision(2)) : rounded)
}

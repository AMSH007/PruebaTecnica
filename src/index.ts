/**
 * Backend Express + TypeScript (proxy Rick & Morty)
 *
 * Rutas:
 *   GET /api/health                 -> healthcheck
 *   GET /api/character?query=valor  -> busca por ID (número) o por nombre (texto)
 *
 * Notas:
 * - Node 18+ ya trae fetch global.
 * - Usamos TS estricto. Se tipa la respuesta externa con type guards.
 */

import express, { Request, Response } from 'express'
import cors from 'cors'
import 'dotenv/config'

const app = express()
const port = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

/* =========
   Tipos
   ========= */
type RMCharacterAPI = {
  id: number
  name: string
  status: string
  species: string
  image: string
  origin?: { name?: string }
  location?: { name?: string }
}

type RMSearchAPI = {
  results: RMCharacterAPI[]
}

type Card = {
  id: number
  name: string
  status: string
  species: string
  image: string
  origin?: string
  location?: string
}

/* =========
   Helpers
   ========= */

// Type guard: ¿la respuesta es de búsqueda (lista)?
function isSearchResponse(x: unknown): x is RMSearchAPI {
  return typeof x === 'object' && x !== null && Array.isArray((x as any).results)
}

// Mapea un personaje de la API externa a nuestra Card
function toCard(c: RMCharacterAPI): Card {
  return {
    id: c.id,
    name: c.name,
    status: c.status,
    species: c.species,
    image: c.image,
    origin: c.origin?.name,
    location: c.location?.name,
  }
}

/* =========
   Rutas
   ========= */

// Healthcheck
app.get('/api/health', (_req: Request, res: Response) => {
  return res.json({ status: 'ok' })
})

// Búsqueda única: por ID (numérico) o por nombre (texto)
app.get('/api/character', async (req: Request, res: Response) => {
  try {
    const query = (req.query.query as string)?.trim()
    if (!query) return res.status(400).json({ error: 'Debes enviar ?query=' })

    const isId = /^\d+$/.test(query)
    const url = isId
      ? `https://rickandmortyapi.com/api/character/${query}`
      : `https://rickandmortyapi.com/api/character/?name=${encodeURIComponent(query)}`

    const r = await fetch(url)
    if (!r.ok) return res.status(r.status).json({ error: 'No encontrado' })

    // data es unknown bajo TS estricto; luego lo refinamos
    const data: unknown = await r.json()

    if (isSearchResponse(data)) {
      const items = data.results.map(toCard)
      return res.json({ count: items.length, items })
    } else {
      const card = toCard(data as RMCharacterAPI)
      return res.json(card)
    }
  } catch (e) {
    console.error('[/api/character] error:', e)
    return res.status(500).json({ error: 'Error consultando API externa' })
  }
})

app.listen(port, () => {
  console.log(`✅ Backend listo en http://localhost:${port}`)
})
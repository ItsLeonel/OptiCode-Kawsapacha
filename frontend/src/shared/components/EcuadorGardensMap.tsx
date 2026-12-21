import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { gardenApi } from '../api/client'
import { FENCE_OPTIONS } from '../contracts/garden-features'
import { regionForProvince, type GardenRegion } from '../geo/region'
import './ecuador-gardens-map.css'

const sourceUrl = new URL('../../assets/ecuador-provincias.geojson', import.meta.url).href

export const ECUADOR_PROVINCES = [
  'Azuay', 'Bolívar', 'Cañar', 'Carchi', 'Chimborazo', 'Cotopaxi', 'El Oro',
  'Esmeraldas', 'Galápagos', 'Guayas', 'Imbabura', 'Loja', 'Los Ríos', 'Manabí',
  'Morona Santiago', 'Napo', 'Orellana', 'Pastaza', 'Pichincha', 'Santa Elena',
  'Santo Domingo de los Tsáchilas', 'Sucumbíos', 'Tungurahua', 'Zamora Chinchipe',
] as const

const KIND_LABELS: Record<string, string> = {
  ground: 'En tierra',
  pots: 'Macetas',
  vertical: 'Vertical',
  hanging: 'Colgante',
}

const REGION_LABELS: Record<GardenRegion, string> = {
  costa: 'Costa',
  sierra: 'Sierra',
  oriente: 'Amazonía',
  galapagos: 'Galápagos',
}

type GardenMapItem = {
  id: string
  name: string
  kind: string
  areaM2: number
  province: string
  provinceCode: string
  canton: string
  hasCoordinates: boolean
  latitude: number | null
  longitude: number | null
  fences: string[]
  communityName: string
  reviewStatus?: string
  communityStatus: string | null
  plantsCount: number
  speciesNames: string[]
}

type Position = [number, number]
type Feature = { type: string; properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } }
type GeoCollection = { type: string; features: Feature[] }

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
const sameProvince = (a: string, b: string) => normalize(a) === normalize(b)
const isPos = (v: unknown): v is Position => Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number'

function provinceNameOf(props: Record<string, unknown>): string {
  const values = ['provincia', 'PROVINCIA', 'DPA_DESPRO', 'dpa_despro', 'NAME_1', 'name', 'nombre', 'PRO_DESCRI', 'DPA_PROVIN', ...Object.keys(props)]
    .map(k => props[k])
    .filter((v): v is string => typeof v === 'string')
  return ECUADOR_PROVINCES.find(p => values.some(c => sameProvince(c, p) || (normalize(c) === 'santodomingo' && p.startsWith('Santo Domingo')))) ?? ''
}

function polygonsOf(feature: Feature): Position[][][] {
  const c = feature.geometry.coordinates
  if (!Array.isArray(c) || !c.length) return []
  if (Array.isArray(c[0]) && isPos(c[0][0])) return [c as Position[][]]
  if (Array.isArray(c[0]?.[0]) && isPos(c[0][0][0])) return c as Position[][][]
  return []
}

function project(galapagos: boolean) {
  const xRange = galapagos ? [-92.5, -89] : [-81.6, -74.8]
  const yRange = galapagos ? [-1.7, 1.2] : [-5.3, 1.8]
  const box = galapagos ? { x: 18, y: 286, w: 118, h: 112 } : { x: 142, y: 13, w: 408, h: 399 }
  return ([lon, lat]: Position): Position => [
    box.x + ((lon - xRange[0]) / (xRange[1] - xRange[0])) * box.w,
    box.y + ((yRange[1] - lat) / (yRange[1] - yRange[0])) * box.h,
  ]
}

function pathFor(feature: Feature, galapagos: boolean) {
  const fn = project(galapagos)
  return polygonsOf(feature)
    .map(poly => poly.map(ring => ring.map((pt, i) => {
      const [x, y] = fn(pt)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    }).join(' ') + ' Z').join(' '))
    .join(' ')
}

function centerOf(feature: Feature): Position | null {
  const rings = polygonsOf(feature).map(p => p[0]).filter((r): r is Position[] => Array.isArray(r) && r.length >= 3)
  if (!rings.length) return null
  const ring = rings.sort((a, b) => b.length - a.length)[0]
  const xs = ring.map(p => p[0])
  const ys = ring.map(p => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}

function fenceLabel(code: string): string {
  return (FENCE_OPTIONS as Record<string, string>)[code] ?? code
}

/** Mapa nacional interactivo del Ecuador con los huertos medicinales registrados (sin datos personales). */
export default function EcuadorGardensMap() {
  const [features, setFeatures] = useState<Feature[]>([])
  const [geoError, setGeoError] = useState(false)
  const [gardens, setGardens] = useState<GardenMapItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [province, setProvince] = useState('')
  const [region, setRegion] = useState<'' | GardenRegion>('')
  const [kind, setKind] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const loadGardens = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await gardenApi.listForMap({ limit: 300 })
      setGardens(data.gardens ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el mapa de huertos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadGardens()
  }, [loadGardens])

  useEffect(() => {
    const controller = new AbortController()
    fetch(sourceUrl, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error('GeoJSON no disponible')
        return await res.json() as GeoCollection
      })
      .then(data => {
        if (!controller.signal.aborted) {
          setFeatures(data.features.filter(f => f.geometry && provinceNameOf(f.properties) && polygonsOf(f).length > 0))
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setGeoError(true)
      })
    return () => controller.abort()
  }, [])

  const filtered = useMemo(() => {
    return gardens.filter(g => {
      if (province && !sameProvince(g.province, province)) return false
      if (region && regionForProvince(g.province) !== region) return false
      if (kind && g.kind !== kind) return false
      return true
    })
  }, [gardens, province, region, kind])

  const provinceCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const g of filtered) {
      const match = ECUADOR_PROVINCES.find(p => sameProvince(p, g.province)) ?? g.province
      map.set(match, (map.get(match) ?? 0) + 1)
    }
    return map
  }, [filtered])

  const mapShapes = useMemo(() => {
    return features.map(f => {
      const name = provinceNameOf(f.properties)
      return {
        name,
        path: pathFor(f, name === 'Galápagos'),
        center: centerOf(f),
      }
    })
  }, [features])

  const geolocated = filtered.filter(g => g.hasCoordinates && g.latitude !== null && g.longitude !== null)
  const unlocatedByProvince = useMemo(() => {
    const counts = new Map<string, number>()
    for (const g of filtered) {
      if (g.hasCoordinates && g.latitude !== null && g.longitude !== null) continue
      const match = ECUADOR_PROVINCES.find(p => sameProvince(p, g.province))
      if (match) counts.set(match, (counts.get(match) ?? 0) + 1)
    }
    return [...counts.entries()]
  }, [filtered])

  const totalPlants = filtered.reduce((acc, g) => acc + g.plantsCount, 0)
  const provincesWithGardens = provinceCounts.size

  function onKeyActivate(event: KeyboardEvent<SVGGElement | SVGPathElement>, action: () => void) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      action()
    }
  }

  return (
    <section className="egm-shell" aria-label="Mapa del Ecuador con huertos medicinales">
      <div className="egm-toolbar">
        <label className="egm-field">
          Región natural
          <select value={region} onChange={e => { setRegion(e.target.value as '' | GardenRegion); setProvince('') }}>
            <option value="">Todas las regiones</option>
            {(Object.keys(REGION_LABELS) as GardenRegion[]).map(r => (
              <option key={r} value={r}>{REGION_LABELS[r]}</option>
            ))}
          </select>
        </label>
        <label className="egm-field">
          Provincia
          <select value={province} onChange={e => setProvince(e.target.value)}>
            <option value="">Todas las provincias</option>
            {ECUADOR_PROVINCES.filter(p => !region || regionForProvince(p) === region).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="egm-field">
          Modalidad de huerto
          <select value={kind} onChange={e => setKind(e.target.value)}>
            <option value="">Todas las modalidades</option>
            {Object.entries(KIND_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        {(province || region || kind) && (
          <button
            type="button"
            className="egm-reset-btn"
            onClick={() => { setProvince(''); setRegion(''); setKind(''); setSelectedId(null) }}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="egm-summary" aria-label="Indicadores del mapa de huertos">
        <div className="egm-stat"><strong>{filtered.length}</strong><span>Huertos visibles</span></div>
        <div className="egm-stat"><strong>{provincesWithGardens}</strong><span>Provincias con huertos</span></div>
        <div className="egm-stat"><strong>{totalPlants}</strong><span>Plantas registradas</span></div>
      </div>

      {error && (
        <div className="egm-error" role="alert">
          <span>⚠️ {error}</span>
          <button type="button" className="egm-reset-btn" onClick={loadGardens}>Reintentar</button>
        </div>
      )}

      <div className="egm-layout">
        <div className="egm-map-card">
          {geoError ? (
            <p role="status">No se pudo cargar la silueta provincial. Utiliza el selector de provincias y la lista de huertos.</p>
          ) : (
            <svg
              className="egm-svg"
              viewBox="0 0 570 430"
              role="img"
              aria-label="Mapa provincial del Ecuador con marcadores de huertos medicinales registrados"
            >
              <rect x="5" y="282" width="133" height="121" rx="14" fill="#f0efdc" stroke="#c3c3a2" strokeDasharray="4 5" />
              <text x="16" y="300" fill="#5e6144" fontSize="11" fontWeight="700">GALÁPAGOS</text>
              {mapShapes.map(shape => {
                const count = provinceCounts.get(shape.name) ?? 0
                const isSelected = Boolean(province && sameProvince(province, shape.name))
                const fill = isSelected ? '#ce9b46' : count >= 3 ? '#2c6e3b' : count > 0 ? '#6f9d52' : '#d8dfbe'
                return (
                  <path
                    key={shape.name}
                    d={shape.path}
                    fill={fill}
                    stroke="#fff9e8"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    tabIndex={0}
                    role="button"
                    aria-label={`${shape.name}: ${count} ${count === 1 ? 'huerto' : 'huertos'}`}
                    onClick={() => setProvince(isSelected ? '' : shape.name)}
                    onKeyDown={e => onKeyActivate(e, () => setProvince(isSelected ? '' : shape.name))}
                  >
                    <title>{`${shape.name}: ${count} huerto(s)`}</title>
                  </path>
                )
              })}
              {unlocatedByProvince.map(([provName, total]) => {
                const shape = mapShapes.find(s => sameProvince(s.name, provName))
                if (!shape?.center) return null
                const pt = project(provName === 'Galápagos')(shape.center)
                return (
                  <g
                    key={`cluster-${provName}`}
                    transform={`translate(${pt[0]} ${pt[1]})`}
                    className="egm-marker"
                    tabIndex={0}
                    role="button"
                    aria-label={`${total} huertos en ${provName} sin coordenadas exactas`}
                    onClick={() => setProvince(provName)}
                    onKeyDown={e => onKeyActivate(e, () => setProvince(provName))}
                  >
                    <circle r="14" fill="#4f331c" stroke="#fff7df" strokeWidth="2.5" />
                    <text textAnchor="middle" y="4.5" fontSize="11" fontWeight="700" fill="#fff7df">{total}</text>
                    <title>{`${provName}: ${total} huerto(s) sin coordenadas`}</title>
                  </g>
                )
              })}
              {geolocated.map(g => {
                const pt = project(g.province === 'Galápagos' || (g.longitude ?? 0) < -86)([g.longitude as number, g.latitude as number])
                const active = selectedId === g.id
                return (
                  <g
                    key={g.id}
                    transform={`translate(${pt[0]} ${pt[1]})`}
                    className="egm-marker"
                    tabIndex={0}
                    role="button"
                    aria-label={`Huerto ${g.name} en ${g.province}`}
                    onClick={() => setSelectedId(g.id)}
                    onKeyDown={e => onKeyActivate(e, () => setSelectedId(g.id))}
                  >
                    <circle r={active ? 10 : 7.5} fill={active ? '#b7791f' : '#1b4d27'} stroke="#fff9e8" strokeWidth={active ? 3 : 2} />
                    <circle r="2.2" fill="#fffdf4" />
                    <title>{`${g.name} · ${g.communityName} (${g.province})`}</title>
                  </g>
                )
              })}
            </svg>
          )}
          <div className="egm-legend">
            <span><i className="egm-dot" style={{ background: '#1b4d27' }} /> Ubicación aproximada</span>
            <span><i className="egm-dot" style={{ background: '#4f331c' }} /> Agrupación provincial</span>
            <span><i className="egm-dot" style={{ background: '#6f9d52' }} /> Provincia con huertos</span>
          </div>
        </div>

        <div className="egm-list" aria-live="polite">
          {loading ? (
            <p>Cargando huertos registrados…</p>
          ) : filtered.length === 0 ? (
            <div className="egm-empty">
              <strong>No hay huertos que coincidan con el filtro.</strong>
              <p>Prueba otra provincia, región o modalidad de cultivo.</p>
            </div>
          ) : (
            filtered.map(g => (
              <article
                key={g.id}
                className={`egm-garden-card${selectedId === g.id ? ' is-selected' : ''}`}
                onClick={() => setSelectedId(g.id)}
              >
                <h3>🌿 {g.name}</h3>
                <div className="egm-meta">
                  <span>{g.reviewStatus === 'APPROVED' ? '✓ Verificado por el MSP' : 'Pendiente de verificación del MSP'}</span>
                  <span>👥 {g.communityName}</span>
                  <span>📍 {g.province}{g.canton ? `, ${g.canton}` : ''}</span>
                  <span>{KIND_LABELS[g.kind] ?? g.kind} · {g.areaM2} m²</span>
                  <span>🌱 {g.plantsCount} planta(s)</span>
                </div>
                {(g.fences.length > 0 || g.speciesNames.length > 0) && (
                  <div className="egm-chips">
                    {g.fences.map(f => (
                      <span className="egm-chip" key={`f-${f}`}>Cerca: {fenceLabel(f)}</span>
                    ))}
                    {g.speciesNames.map(s => (
                      <span className="egm-chip" key={`s-${s}`}>{s}</span>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>

      <p className="egm-privacy-note">
        <strong>Privacidad territorial:</strong> las coordenadas se muestran aproximadas y los huertos sin GPS se agrupan por provincia. No se exponen correos ni direcciones personales.
      </p>
    </section>
  )
}

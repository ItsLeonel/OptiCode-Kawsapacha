import { useEffect, useState, type FormEvent } from 'react'
import { catalogApi, type CatalogSpecies } from '../../shared/api/client'
import { resolveMediaUrl } from '../../shared/api/transport'
import { management, type Decision, type GardenPage, type ReviewGarden } from './msp-management'
import './msp-management.css'

const labels = { PENDING: 'Pendiente', APPROVED: 'Aprobado', REJECTED: 'Rechazado' }
const kinds: Record<string, string> = { ground: 'En tierra', pots: 'Macetas', vertical: 'Vertical', hanging: 'Colgante' }
const regions = { sierra: 'Sierra', costa: 'Costa', oriente: 'Amazonía', galapagos: 'Galápagos' }
const message = (e: unknown) => e instanceof Error ? e.message : 'No se pudo completar la operación.'

function gardenDetails(value: string | null) {
  try {
    const raw = JSON.parse(value || '{}')
    return Object.values(raw).flat().filter(x => typeof x === 'string').join(' · ')
  } catch { return '' }
}

export function GardenReviews() {
  const [data, setData] = useState<GardenPage>()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [revision, refresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState('')
  const [reason, setReason] = useState('')
  useEffect(() => {
    let current = true
    setData(undefined)
    setError('')
    setSelected('')
    management.list(search, status, page).then(result => {
      if (!current) return
      if (!result.gardens.length && page > 1) setPage(page - 1)
      else setData(result)
    }).catch(e => { if (current) setError(message(e)) })
    return () => { current = false }
  }, [search, status, page, revision])

  async function decide(garden: ReviewGarden, action: Decision) {
    setError('')
    setNotice('')
    if (action === 'REJECTED' && !reason.trim()) {
      setError('Indica un motivo de rechazo para que el responsable pueda corregir la ficha.')
      return
    }
    setBusy(true)
    try {
      await management.review(garden, action, reason.trim())
      setNotice('Huerto «' + garden.name + '» ' + labels[action].toLowerCase() + '. Se notificó al responsable.')
      refresh(v => v + 1)
    } catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }

  return <section className="msp-management" aria-label="Verificación de huertos">
    <h2>Verificación de huertos</h2>
    <p>Revisa cada ficha por separado. Si cambia el terreno, volverá a estar pendiente.</p>
    <div className="mg-tools">
      <input type="search" aria-label="Buscar huertos" placeholder="Huerto, comunidad o provincia" disabled={busy}
        onChange={e => { setSearch(e.target.value); setPage(1) }}/>
      <select aria-label="Estado del huerto" value={status} disabled={busy} onChange={e => { setStatus(e.target.value); setPage(1) }}>
        <option value="">Todos los estados</option>
        {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button disabled={busy} onClick={() => refresh(v => v + 1)}>Actualizar</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {!selected && error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Consultando huertos…</p>}
    {data?.total === 0 && <p>No hay huertos para esta búsqueda.</p>}
    {data?.gardens.map(g => <article key={g.id}>
      <div className="mg-row">
        <div><small>{g.community?.name ?? 'Huerto personal'} · {g.province}</small><h3>{g.name}</h3></div>
        <span className={'mg-state ' + g.reviewStatus}>{labels[g.reviewStatus]}</span>
        <button disabled={busy} aria-expanded={selected === g.id} onClick={() => {
          setReason(''); setError(''); setNotice(''); setSelected(selected === g.id ? '' : g.id)
        }}>{selected === g.id ? 'Cerrar ficha' : 'Revisar ficha'}</button>
      </div>
      {selected === g.id && <div className="mg-review">
        {g.photoUrl && <a href={resolveMediaUrl(g.photoUrl)} target="_blank" rel="noreferrer"><img src={resolveMediaUrl(g.photoUrl)} alt={'Fotografía del huerto ' + g.name}/></a>}
        <p><strong>Registrado por {g.createdBy.name}</strong> · {[g.canton, g.parish, g.reference].filter(Boolean).join(' · ')}</p>
        <p>{kinds[g.kind] || g.kind} · {g.areaM2} m² · {g._count.plants} plantas · {g._count.activities} actividades</p>
        <p>{gardenDetails(g.characteristics)}</p>
        {g.reviewedAt && <p>Última revisión de {g.reviewer ?? 'MSP'} el {new Date(g.reviewedAt).toLocaleString('es-EC')}. {g.reviewReason}</p>}
        <label>Motivo de la decisión (obligatorio para rechazar)
          <textarea rows={3} maxLength={500} value={reason} disabled={busy} onChange={e => setReason(e.target.value)}/>
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="mg-tools">
          <button className="mg-primary" onClick={() => decide(g, 'APPROVED')} disabled={busy || g.reviewStatus === 'APPROVED'}>Aprobar huerto</button>
          <button className="mg-danger" onClick={() => decide(g, 'REJECTED')} disabled={busy || g.reviewStatus === 'REJECTED'}>Rechazar huerto</button>
        </div>
      </div>}
    </article>)}
    {data && data.total > data.limit && <div className="mg-tools">
      <button disabled={busy || page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
      <span>Página {page} de {Math.ceil(data.total / data.limit)}</span>
      <button disabled={busy || page * data.limit >= data.total} onClick={() => setPage(page + 1)}>Siguiente</button>
    </div>}
  </section>
}

const fields = [
  ['name', 'Nombre común', 100], ['latinName', 'Nombre científico', 150],
  ['sourceLabel', 'Fuente de información', 500], ['sourceUrl', 'Enlace de la fuente', 1500],
  ['family', 'Familia', 200], ['altitude', 'Altitud', 150], ['provinces', 'Provincias', 600],
  ['cycleCategory', 'Ciclo de cultivo', 150], ['traditionalClassification', 'Clasificación tradicional', 250],
  ['description', 'Descripción', 2500], ['medicinalProperties', 'Usos tradicionales', 2500],
  ['preparation', 'Preparación', 2500], ['contraindications', 'Precauciones', 2500],
  ['careNotes', 'Cuidados', 2500], ['regionalNote', 'Contexto regional', 1500],
] as const

export function MedicinalCatalog() {
  const [items, setItems] = useState<CatalogSpecies[]>()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<CatalogSpecies | 'new' | null>(null)
  const [removing, setRemoving] = useState<CatalogSpecies>()
  const [revision, refresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const original = editing && editing !== 'new' ? editing : undefined
  const filtered = items?.filter(item => (item.name + ' ' + item.latinName).toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(() => {
    let current = true
    setItems(undefined)
    setError('')
    catalogApi.list().then(result => { if (current) setItems(result) })
      .catch(e => { if (current) setError(message(e)) })
    return () => { current = false }
  }, [revision])

  function close() { setEditing(null); setRemoving(undefined); setError(''); setNotice('') }
  async function change(action: () => Promise<unknown>, confirmation: string) {
    setBusy(true)
    setError('')
    try {
      await action()
      close()
      setNotice(confirmation)
      setQuery('')
      refresh(v => v + 1)
    } catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(fields.map(([name]) => [name, String(form.get(name) ?? '').trim()]))
    const selected = form.getAll('regions')
    if (!selected.length) { setError('Selecciona al menos una región.'); return }
    void change(() => management.save(original?.id, { ...values, regions: selected }), 'Ficha guardada en el catálogo.')
  }

  return <section className="msp-management" aria-label="Gestión de especies">
    <h2>Catálogo medicinal</h2>
    {notice && <p role="status">{notice}</p>}
    {editing ? <form onSubmit={save}>
      <h3>{original ? 'Editar especie' : 'Agregar especie'}</h3>
      <p>Los campos marcados con * son obligatorios. Incluye solo información respaldada por la fuente indicada.</p>
      <fieldset disabled={busy}><legend>Regiones *</legend>
        {Object.entries(regions).map(([region, label]) => <label key={region}>
          <input type="checkbox" name="regions" value={region} defaultChecked={original?.regions.includes(region)}/>{label}
        </label>)}
      </fieldset>
      <div className="mg-fields">{fields.map(([name, label, maxLength], index) =>
        <label key={name}>{label}{index < 3 ? ' *' : ''}
          {maxLength >= 2000
            ? <textarea name={name} disabled={busy} rows={3} maxLength={maxLength} defaultValue={original?.[name]}/>
            : <input name={name} disabled={busy} type={name === 'sourceUrl' ? 'url' : 'text'} required={index < 3} maxLength={maxLength} defaultValue={original?.[name]}/>}
        </label>)}</div>
      {error && <p role="alert">{error}</p>}
      <div className="mg-tools"><button type="submit" className="mg-primary" disabled={busy}>Guardar especie</button>
        <button type="button" onClick={close} disabled={busy}>Cancelar</button></div>
    </form> : removing ? <article>
      <h3>¿Eliminar «{removing.name}» del catálogo?</h3>
      <p>Dejará de estar disponible para nuevas siembras. Las plantas ya registradas y su historial se conservarán.</p>
      {error && <p role="alert">{error}</p>}
      <div className="mg-tools">
        <button className="mg-danger" disabled={busy} onClick={() => change(() => management.remove(removing.id), 'Especie retirada del catálogo.')}>Confirmar eliminación</button>
        <button disabled={busy} onClick={close}>Cancelar</button>
      </div>
    </article> : <>
      <div className="mg-tools">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Nombre común o científico" aria-label="Buscar especie"/>
        <button className="mg-primary" onClick={() => { close(); setEditing('new') }}>Agregar especie</button>
        <button onClick={() => { close(); refresh(v => v + 1) }}>Actualizar</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!items && !error && <p role="status">Consultando especies…</p>}
      {filtered?.length === 0 && <p>No se encontraron especies.</p>}
      {filtered?.map(item => <article key={item.id} className="mg-row">
        <div><h3>{item.name}</h3><em>{item.latinName}</em></div>
        <button onClick={() => { close(); setEditing(item); window.scrollTo(0, 0) }}>Editar</button>
        <button className="mg-danger" onClick={() => { close(); setRemoving(item); window.scrollTo(0, 0) }}>Eliminar</button>
      </article>)}
    </>}
  </section>
}

/** Documentos legales versionados y fuentes verificables de Kawsapacha V2. */

export const LEGAL_VERSIONS = {
  terms: 'v2.0-2026',
  privacy: 'v2.0-2026',
  forumRules: 'c11-v2.0-2026',
} as const

export type LegalDocumentKey = keyof typeof LEGAL_VERSIONS

export interface LegalDocument {
  key: LegalDocumentKey
  version: string
  title: string
  shortLabel: string
  summary: string
  clauses: readonly string[]
}

export const LEGAL_DOCUMENTS: Record<LegalDocumentKey, LegalDocument> = {
  terms: {
    key: 'terms',
    version: LEGAL_VERSIONS.terms,
    title: 'Términos y condiciones de uso',
    shortLabel: 'Términos y condiciones de uso',
    summary:
      'Kawsapacha es una plataforma educativa y comunitaria para acompañar el cultivo y cuidado de huertos medicinales.',
    clauses: [
      'Uso educativo y comunitario: la información sobre plantas medicinales, calendario lunar y saberes tradicionales tiene carácter informativo y de apoyo al aprendizaje; no constituye prescripción médica ni reemplaza la atención de profesionales de salud.',
      'Veracidad de registros: cada persona usuaria se compromete a registrar fotografías, actividades, horas trabajadas y observaciones reales de su huerto, sin suplantar evidencias.',
      'Propiedad y respeto de contenidos: las fotografías y relatos publicados deben ser propios o contar con autorización de las personas participantes.',
      'Cuentas y buen uso: las credenciales de acceso son personales. Está prohibido intentar eludir permisos, manipular puntuaciones o afectar la disponibilidad de la plataforma.',
      'Revisión de registros: las comunidades, actividades y reportes pueden ser revisados por la supervisión de salud del sistema para garantizar su veracidad.',
    ],
  },
  privacy: {
    key: 'privacy',
    version: LEGAL_VERSIONS.privacy,
    title: 'Política de uso de datos personales',
    shortLabel: 'Uso de datos personales',
    summary:
      'En cumplimiento de principios de minimización, finalidad legítima y consentimiento informado, los datos registrados se usan exclusivamente para el funcionamiento de Kawsapacha.',
    clauses: [
      'Datos recolectados: nombre completo, correo electrónico, contraseña cifrada con bcrypt, pertenencia a comunidades, actividades agrícolas, evidencias fotográficas y registros voluntarios de perfil o talentos.',
      'Finalidad: identificar sesiones, coordinar comunidades y huertos, acreditar Semillas de vida/misiones/retos y gestionar notificaciones e historial.',
      'Confidencialidad y no comercialización: Kawsapacha no vende, alquila ni cede datos personales a terceros con fines comerciales.',
      'Privacidad geográfica y de contacto: las coordenadas exactas de huertos y correos de integrantes se restringen a miembros autorizados y supervisores; los mapas públicos muestran únicamente ubicación aproximada o agrupación provincial.',
      'Derechos de la persona usuaria: puedes solicitar la actualización, desactivación o eliminación de tu cuenta y contenido mediante el responsable de comunidad o el administrador técnico.',
    ],
  },
  forumRules: {
    key: 'forumRules',
    version: LEGAL_VERSIONS.forumRules,
    title: 'Reglas de participación en el foro comunitario',
    shortLabel: 'Reglas de participación en el foro',
    summary:
      'Estas normas promueven un diálogo respetuoso, seguro e intercultural en todas las comunidades de Kawsapacha.',
    clauses: [
      'Respeto intercultural: valorar los saberes ancestrales y el diálogo horizontal entre integrantes.',
      'Uso seguro: las conversaciones sobre plantas medicinales son educativas y no sustituyen consulta médica profesional.',
      'Pertinencia: mantener los temas enfocados en el huerto comunitario, cuidados, semillas y organización.',
      'Moderación transparente: el Responsable comunitario modera su comunidad; la supervisión de salud atiende reportes escalados.',
      'Sin spam ni contenido ofensivo: las publicaciones reportadas pueden ser ocultadas dejando registro auditado.',
    ],
  },
}

export interface InformationSource {
  id: string
  category: string
  title: string
  citation: string
  detail: string
  url?: string
}

export const INFORMATION_SOURCES: readonly InformationSource[] = [
  {
    id: 'msp-2017',
    category: 'Lineamientos técnicos y saberes',
    title: 'Lineamientos de huertos medicinales — MSP Ecuador (2017)',
    citation:
      'Ministerio de Salud Pública del Ecuador, Implementación de huertos medicinales en los establecimientos de salud del primer nivel de atención. Lineamientos, 1.ª ed., Quito, Ecuador: Dirección Nacional de Salud Intercultural – MSP, 2017.',
    detail:
      'Fuente base para modalidades de cultivo, tipos de suelo (Tabla 1), fases lunares y labores agrícolas (Anexo 4), clasificación tradicional caliente/fría de siete especies (Anexo 5), cuidados y proceso poscosecha (limpieza, secado a la sombra y empaquetado).',
  },
  {
    id: 'iso-25010-2023',
    category: 'Modelo de calidad de software',
    title: 'ISO/IEC 25010:2023',
    citation:
      'ISO/IEC 25010:2023 — Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model.',
    detail:
      'Referencia internacional empleada en la iteración 2 para evaluar las 9 características y 40 subcaracterísticas de calidad del producto.',
  },
  {
    id: 'dpa-2026',
    category: 'Cartografía y territorio',
    title: 'División Político-Administrativa del Ecuador (DPA 2026) y GeoJSON provincial',
    citation:
      'Catálogo territorial de provincias, cantones y parroquias del Ecuador (frontend/src/shared/geo/dpa-2026.json) y límites provinciales (ecuador-provincias.geojson).',
    detail:
      'Utilizado en el mapa interactivo de selección territorial, el mapa nacional de huertos y la clasificación regional (Costa, Sierra, Amazonía y Galápagos).',
  },
  {
    id: 'lunar-calc',
    category: 'Calendario lunar orientativo',
    title: 'Cálculo astronómico de ciclo sinódico medio',
    citation:
      'Estimación basada en el período sinódico medio (29.53058867 días) en las zonas horarias oficiales America/Guayaquil (UTC-5) y Pacific/Galapagos (UTC-6).',
    detail:
      'Las fases lunares (Yana Killa, Wiñak Killa, Pura Killa y Wañuk Killa) son orientativas y educativas; no constituyen restricciones obligatorias ni efemérides astronómicas oficiales.',
  },
  {
    id: 'catalog-species',
    category: 'Catálogo botánico y licencias fotográficas',
    title: 'Fichas medicinales regionales (30 especies)',
    citation:
      'Referencias bibliográficas y créditos de imagen verificables documentados individualmente en cada ficha del Catálogo de Plantas Medicinales.',
    detail:
      'Las especies sin fotografía verificada se identifican explícitamente con una ilustración referencial.',
  },
]

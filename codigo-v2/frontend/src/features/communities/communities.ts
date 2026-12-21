import type { CommunitySpace } from '../../shared/contracts/community'
export type { Community, CommunityType, CommunityMember, CommunityPayload, CommunitySave, CommunitySpace } from '../../shared/contracts/community'

export const COMMUNITY_SPACES: Record<CommunitySpace, { title: string; description: string; empty: string; pending?: string }> = {
  wisdom: { title: 'Aprender juntos', description: 'Saberes ancestrales, propuestas comunitarias y guías educativas validadas.', empty: 'Aún no hay saberes ni contenido educativo publicados.' },
  experience: { title: 'Experiencias del huerto', description: 'Comparte testimonios y fotografías privadas de cultivo con tu comunidad.', empty: 'Aún no hay experiencias publicadas.' },
  practice: { title: 'Prácticas de cultivo', description: 'Comparte el cuidado de las plantas y los aprendizajes del huerto.', empty: 'Aún no hay prácticas de cultivo publicadas.' },
  conversations: { title: 'Foro comunitario', description: 'Conversa, haz preguntas e intercambia aprendizajes con moderación transparente.', empty: 'Aún no hay conversaciones en el foro.' },
  news: { title: 'Novedades de la comunidad', description: 'Actividad reciente de foro, experiencias, eventos y saberes.', empty: 'Aún no hay novedades publicadas.' },
  communities: { title: 'Nuestras comunidades', description: 'Directorio de comunidades participantes en Kawsapacha.', empty: 'No hay comunidades registradas.' },
  garden: { title: 'Huertos compartidos', description: 'Huertos medicinales autorizados de tu comunidad.', empty: 'Tu comunidad aún no tiene un huerto registrado.' },
  activities: { title: 'Eventos, talleres y mingas', description: 'Encuentros comunitarios locales y actividades oficiales del MSP.', empty: 'Aún no hay actividades programadas.' },
  ranking: { title: 'Ranking de comunidades', description: 'Clasificación nacional y provincial de competencia positiva.', empty: 'Aún no hay comunidades clasificadas.' },
  'gardens-map': { title: 'Mapa del Ecuador con los huertos', description: 'Explora los huertos medicinales registrados por región, provincia, modalidad y cercas.', empty: 'Aún no hay huertos registrados en el mapa.' },
}

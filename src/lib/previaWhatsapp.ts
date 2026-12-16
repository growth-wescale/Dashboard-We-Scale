const local = import.meta.env.VITE_PREVIA_WHATSAPP === 'true' &&
  ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
export const whatsappCampanhasPrevia = import.meta.env.VITE_PREVIA_WHATSAPP_CAMPANHAS === 'true' &&
  ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)
export const disparosAtivos = import.meta.env.VITE_DISPAROS_WHATSAPP_ENABLED === 'true' && !whatsappCampanhasPrevia
export const campanhasApi = disparosAtivos ? '/api/disparos-whatsapp/v1' : '/api/previa-whatsapp-campanhas/v1'
export const whatsappAtivo = disparosAtivos || local || whatsappCampanhasPrevia || import.meta.env.VITE_WHATSAPP_OURO_ENABLED === 'true'
export const whatsappResumo = local ? '/api/previa-whatsapp/v1/resumo' : '/api/whatsapp-ouro/v1/resumo'

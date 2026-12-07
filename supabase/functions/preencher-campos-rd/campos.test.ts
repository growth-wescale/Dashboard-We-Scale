import { describe, it, expect } from 'vitest'
import { corpoDosCampos, camposConferem } from './campos.ts'

const campos = {
  '6a4b9eefa44fd20024133ede': 'SDR manual',
  '6af3226d307c22002371c944': 'Individual',
  '6a8c4f1b06873300248bbff5': 'Não identificado',
}

describe('corpoDosCampos', () => {
  it('monta o PUT só com os campos personalizados, na ordem do plano', () => {
    expect(corpoDosCampos(campos)).toEqual({
      deal: {
        deal_custom_fields: [
          { custom_field_id: '6a4b9eefa44fd20024133ede', value: 'SDR manual' },
          { custom_field_id: '6af3226d307c22002371c944', value: 'Individual' },
          { custom_field_id: '6a8c4f1b06873300248bbff5', value: 'Não identificado' },
        ],
      },
    })
  })
})

describe('camposConferem', () => {
  const get = (valores: Record<string, string>) => ({
    deal_custom_fields: Object.entries(valores).map(([id, value]) => ({ custom_field: { _id: id }, value })),
  })

  it('true quando o GET traz os 3 valores', () => {
    expect(camposConferem(get({ ...campos, outro: 'x' }), campos)).toBe(true)
  })

  it('false se faltar um ou vier diferente', () => {
    const { ['6a8c4f1b06873300248bbff5']: _, ...semFonte } = campos
    expect(camposConferem(get(semFonte), campos)).toBe(false)
    expect(camposConferem(get({ ...campos, '6af3226d307c22002371c944': 'LIVE' }), campos)).toBe(false)
  })

  it('aceita o id do campo em custom_field.id ou custom_field_id', () => {
    const body = { deal_custom_fields: [
      { custom_field: { id: '6a4b9eefa44fd20024133ede' }, value: 'SDR manual' },
      { custom_field_id: '6af3226d307c22002371c944', value: 'Individual' },
      { custom_field: { _id: '6a8c4f1b06873300248bbff5' }, value: 'Não identificado' },
    ] }
    expect(camposConferem(body, campos)).toBe(true)
  })

  it('false para resposta vazia', () => {
    expect(camposConferem(null, campos)).toBe(false)
  })
})

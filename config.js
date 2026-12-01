/*
 * Configuração da Avelle
 *
 * Com os dois campos do Supabase VAZIOS, a loja funciona em "modo demonstração"
 * (dados salvos apenas no navegador).
 *
 * Preenchidos, ela usa o banco de dados online.
 *
 * ATENÇÃO: use somente a chave PUBLICÁVEL (começa com "sb_publishable_").
 * NUNCA coloque aqui a chave secreta ("sb_secret_" ou "service_role").
 */
window.AVELLE_CONFIG = {
  supabaseUrl: '',   // ex.: 'https://abcdefgh.supabase.co'
  supabaseKey: '',   // ex.: 'sb_publishable_...'

  // Regras de frete. No modo online, o valor cobrado é o definido no banco
  // (supabase/01_schema.sql). Se mudar aqui, mude lá também.
  freeShippingFrom: 99,
  shippingFee: 9.9,

  cepLookup: true    // preenche o endereço a partir do CEP (serviço ViaCEP)
};

# Avelle — Moda & Acessórios

> Seu estilo, do seu jeito.

Loja virtual demonstrativa criada para a Feira das Profissões. **Não realiza vendas, cobranças ou entregas.**

## Funcionalidades

- Catálogo com busca, filtros, ordenação e favoritos
- Página do produto com tamanho, cor, guia de medidas e sugestões de combinação
- Sacola com progresso para frete grátis
- Checkout com validação, busca por CEP e cupom
- Conta de cliente, compra como visitante e acompanhamento de pedidos
- Painel com produtos, estoque, pedidos, indicadores e exportação

## Tecnologias

HTML, CSS e JavaScript sem etapa de build; Supabase (PostgreSQL, autenticação e Row Level Security); Cloudflare Workers para hospedagem.

## Como executar

Abra `public/index.html`. Sem configuração, a loja usa o modo demonstração.

Para publicar e conectar o banco, siga o [GUIA.md](GUIA.md).

## Estrutura

```
public/          site publicado
  css/  js/
supabase/        scripts do banco
wrangler.jsonc   configuração de publicação
```

## Segurança

- Preços, estoque, cupons e totais são calculados no banco
- Acesso aos dados controlado por Row Level Security
- Política de segurança de conteúdo (CSP) em `public/_headers`
- Somente a chave publicável do Supabase pode estar no código

Fotografias ilustrativas: Unsplash.

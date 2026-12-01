-- Avelle: dados iniciais. Execute DEPOIS do 01_schema.sql.
-- Pode ser executado de novo: produtos e cupons já existentes não são alterados.

insert into public.products
  (id, name, category, price, old_price, tag, image_url, description, stock, sizes, colors)
values
(1,'Blusa básica canelada','Roupas',29.90,39.90,'Queridinha','https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85','Uma peça versátil para compor looks confortáveis no dia a dia.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(2,'Camisa leve oversized','Roupas',44.90,59.90,'Versátil','https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=85','Modelagem descontraída para combinações modernas e confortáveis.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(3,'Vestido casual','Roupas',59.90,74.90,'Novidade','https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=700&q=85','Um vestido leve para passeios e ocasiões especiais.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(4,'Calça jeans reta','Roupas',69.90,89.90,'Essencial','https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=85','Jeans de estilo atemporal que combina com diferentes propostas.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(5,'Bolsa tiracolo','Acessórios',34.90,44.90,'Favorito','https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85','Bolsa prática para levar o essencial com estilo.',12,'{}'::text[],array['Preto','Areia','Marrom']::text[]),
(6,'Óculos de sol','Acessórios',24.90,34.90,'Estilo','https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=85','Um acessório marcante para completar seu visual.',12,'{}'::text[],array['Preto','Areia','Marrom']::text[]),
(7,'Colar delicado','Acessórios',19.90,27.90,'Delicado','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85','Detalhe delicado para usar sozinho ou em composição.',12,'{}'::text[],array['Dourado','Prateado']::text[]),
(8,'Argolas minimalistas','Acessórios',14.90,19.90,'Clássico','https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=700&q=85','Argolas versáteis para dar um toque final ao look.',12,'{}'::text[],array['Dourado','Prateado']::text[]),
(9,'Saia midi fluida','Roupas',49.90,64.90,'Leveza','https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=700&q=85','Saia midi de caimento leve para composições elegantes e confortáveis.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(10,'Cardigan básico','Roupas',54.90,69.90,'Conforto','https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=85','Camada versátil para completar looks em dias amenos.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(11,'Short jeans','Roupas',39.90,54.90,'Casual','https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=700&q=85','Short jeans casual para combinações descontraídas.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(12,'Regata canelada','Roupas',22.90,29.90,'Essencial','https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=85','Regata prática para usar sozinha ou em sobreposições.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(13,'Bolsa tote','Acessórios',42.90,54.90,'Prática','https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85','Bolsa espaçosa para acompanhar a rotina.',12,'{}'::text[],array['Preto','Areia','Marrom']::text[]),
(14,'Pulseira delicada','Acessórios',16.90,22.90,'Delicada','https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=700&q=85','Pulseira delicada para dar brilho discreto à produção.',12,'{}'::text[],array['Dourado','Prateado']::text[]),
(15,'Lenço estampado','Acessórios',18.90,24.90,'Versátil','https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=700&q=85','Lenço versátil para usar no cabelo, bolsa ou pescoço.',12,'{}'::text[],array['Areia','Marrom','Rosa']::text[]),
(16,'Cinto clássico','Acessórios',21.90,29.90,'Clássico','https://images.unsplash.com/photo-1624222247344-550fb8f6b7f8?auto=format&fit=crop&w=700&q=85','Cinto clássico para finalizar diferentes combinações.',12,'{}'::text[],array['Preto','Marrom']::text[]),
(17,'Baby tee street','Roupas',34.90,44.90,'Trend','https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85','Camiseta de visual urbano para usar com jeans amplo, cargo ou saia.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(18,'Jaqueta college','Roupas',89.90,109.90,'Drop novo','https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=85','Uma terceira peça com presença para looks casuais e streetwear.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(19,'Calça wide leg','Roupas',79.90,99.90,'Mais pedida','https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=85','Modelagem ampla e visual descomplicado para várias combinações.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(20,'Camisa gráfica','Roupas',39.90,49.90,'Urbano','https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=85','Uma peça de atitude para dar personalidade ao look.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(21,'Moletom oversized','Roupas',74.90,89.90,'Conforto','https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=85','Modelagem ampla para um visual confortável e atual.',12,array['P','M','G','GG']::text[],array['Areia','Preto','Off-white','Azul','Verde','Rosa']::text[]),
(22,'Boné urbano','Acessórios',29.90,39.90,'Street','https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=700&q=85','Acessório casual para finalizar produções urbanas.',12,'{}'::text[],array['Preto','Areia','Marrom']::text[]),
(23,'Bolsa shoulder','Acessórios',49.90,59.90,'Trend','https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=700&q=85','Bolsa compacta para acompanhar a rotina com praticidade.',12,'{}'::text[],array['Preto','Areia','Marrom']::text[]),
(24,'Colar corrente','Acessórios',24.90,32.90,'Essencial','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85','Corrente versátil para compor combinações em camadas.',12,'{}'::text[],array['Dourado','Prateado']::text[])
on conflict (id) do nothing;

-- Ajusta o contador de IDs para os próximos cadastros
select setval(pg_get_serial_sequence('public.products', 'id'), (select max(id) from public.products));

insert into public.coupons (code, percent, first_order_only) values
  ('AVELLE10', 10, false),
  ('FEIRA10', 10, false),
  ('PRIMEIRACOMPRA10', 10, true)
on conflict (code) do nothing;

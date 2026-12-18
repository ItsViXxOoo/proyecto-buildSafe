-- BuildSafe · Factor de forma real de los gabinetes
--
-- `largest_motherboard_format_format_name` de SoloTodo es el formato MÁXIMO que
-- admite el gabinete, no el único: un gabinete ATX acepta también Micro-ATX y
-- Mini-ITX. El importador guardaba solo el máximo, así que la regla
-- `form_factor in supported_form_factors` marcaba como incompatibles placas
-- más pequeñas que el gabinete (41 gabinetes ATX rechazaban Micro-ATX, que es
-- el 69 % de las placas del catálogo).
--
-- Se expande cada gabinete al conjunto de formatos que realmente le caben.
-- Misma tabla que `scripts/scrape-solotodo/formato-placas.mjs`, para que las
-- próximas pasadas del scrapeo generen exactamente lo mismo.

update public.components c
set supported_form_factors = case c.supported_form_factors[1]
    when 'E-ATX' then array['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX']
    when 'SSI-CEB' then array['SSI-CEB', 'ATX', 'Micro-ATX', 'Mini-ITX']
    when 'ATX' then array['ATX', 'Micro-ATX', 'Mini-ITX']
    when 'Micro-ATX' then array['Micro-ATX', 'Mini-ITX']
    when 'Mini-ITX' then array['Mini-ITX']
    when 'Mini-STX' then array['Mini-STX']
    when 'DTX' then array['DTX', 'Mini-ITX']
  end
where c.type_id = (select id from public.component_types where slug = 'case')
  and c.is_active
  and c.supported_form_factors is not null
  and array_length(c.supported_form_factors, 1) = 1
  and c.supported_form_factors[1] in (
    'E-ATX', 'SSI-CEB', 'ATX', 'Micro-ATX', 'Mini-ITX', 'Mini-STX', 'DTX'
  );

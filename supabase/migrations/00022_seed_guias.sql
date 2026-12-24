-- BuildSafe - Guías editoriales iniciales.
-- Autor NULL = "Equipo BuildSafe". No se simulan autores ni métricas falsas.

insert into public.publications (author_id, category_id, slug, kind, title, summary, content, is_published)
values
(
  null,
  (select id from public.publication_categories where slug = 'optimizacion'),
  'como-elegir-una-fuente-de-poder-segura',
  'guia',
  'Cómo elegir una fuente de poder segura para tu PC',
  'Potencia real, certificación, protecciones y conectores: lo que conviene revisar antes de comprar una fuente.',
  $json$[
    {"type":"paragraph","text":"La fuente de poder es el componente que alimenta a todo el equipo. Una fuente adecuada no hace que el PC rinda más, pero una fuente insuficiente o de mala calidad puede provocar apagados, inestabilidad y daños difíciles de diagnosticar."},
    {"type":"heading","text":"1. Calcula el consumo con margen"},
    {"type":"paragraph","text":"Suma el consumo aproximado de CPU y GPU, y agrega entre 50 W y 100 W para placa madre, memoria, almacenamiento, ventiladores y periféricos. Elige una fuente que trabaje cómoda, no al límite. Si el consumo estimado es de 450 W, una fuente de 650 W suele ser una decisión más razonable que una de 500 W."},
    {"type":"callout","text":"Los watts de una fuente no son lo único importante: también cuentan la calidad de sus componentes internos, las protecciones y la capacidad de entregar energía de forma estable."},
    {"type":"heading","text":"2. Revisa certificación y protecciones"},
    {"type":"list","items":["Una certificación 80 PLUS (Bronze, Gold o superior) indica eficiencia energética, no por sí sola calidad de construcción.","Busca protecciones como OCP, OVP, UVP, OPP y SCP en la ficha técnica.","Prefiere marcas con garantía clara y reseñas técnicas verificables.","Desconfía de fuentes genéricas que anuncian potencia muy alta a un precio sospechosamente bajo."]},
    {"type":"heading","text":"3. Conectores y formato"},
    {"type":"paragraph","text":"Verifica que la fuente incluya los conectores que necesita tu tarjeta de video y tu placa madre. Para equipos modernos conviene revisar el estándar ATX y los conectores de 12 V que exige la GPU. También confirma que el largo de la fuente y de los cables entren en tu gabinete; una fuente modular facilita el cableado, pero no cambia el espacio físico disponible."},
    {"type":"heading","text":"4. Eficiencia y ruido"},
    {"type":"paragraph","text":"Una fuente Gold o superior suele desperdiciar menos energía en forma de calor. Si buscas un equipo silencioso, revisa el modo de giro del ventilador y las mediciones de ruido de tu modelo concreto, no solo la publicidad de la marca."},
    {"type":"quote","text":"Mejor una fuente de 650 W de calidad comprobada que una de 800 W con protecciones dudosas."},
    {"type":"heading","text":"Cómo lo muestra BuildSafe"},
    {"type":"paragraph","text":"En el catálogo puedes filtrar fuentes por potencia y certificación. Los precios en BuildSafe son referencias estimadas en dólares; confirma siempre el valor y el stock en la tienda antes de comprar. El simulador de rendimiento y el panel de compatibilidad te ayudan a detectar cuellos de botella, pero no reemplazan la ficha técnica de la fuente."}
  ]$json$::jsonb,
  true
),
(
  null,
  (select id from public.publication_categories where slug = 'montaje'),
  'compatibilidad-basica-socket-ram-y-espacio',
  'guia',
  'Compatibilidad básica: socket, RAM y espacio físico',
  'Una lista práctica de los puntos que debes verificar para que las piezas de tu PC encajen y funcionen juntas.',
  $json$[
    {"type":"paragraph","text":"Antes de comprar componentes por separado, conviene revisar cuatro grupos de compatibilidad: procesador y placa madre, memoria RAM, espacio físico y alimentación. BuildSafe comprueba varias de estas reglas automáticamente, pero entender el porqué evita errores."},
    {"type":"heading","text":"Procesador y placa madre"},
    {"type":"paragraph","text":"El socket de la CPU debe coincidir exactamente con el de la placa madre. Dos procesadores pueden compartir socket y aun así requerir una versión de BIOS distinta; revisa la página de soporte de la placa si usas una generación reciente. El chipset también define funciones disponibles, como puertos M.2 adicionales, Wi-Fi integrado o capacidad de overclock."},
    {"type":"heading","text":"Memoria RAM"},
    {"type":"list","items":["El tipo debe coincidir: DDR4 y DDR5 no son intercambiables físicamente y tampoco lo son sus ranuras.","Revisa la cantidad de módulos y los slots disponibles. Dos módulos suelen aprovechar mejor el doble canal que uno solo.","La velocidad máxima depende de la placa y del procesador; una memoria más rápida puede funcionar a una frecuencia menor.","Verifica que la altura de los módulos no choque con el disipador del CPU."]},
    {"type":"heading","text":"Espacio físico"},
    {"type":"paragraph","text":"El largo de la tarjeta de video debe ser menor o igual al máximo admitido por el gabinete. Si usas una GPU muy larga, ten en cuenta también el espacio ocupado por los cables de alimentación y por los discos. Para el cooler del CPU, compara la altura del disipador con la altura máxima del gabinete y confirma que los soportes coincidan con el socket."},
    {"type":"heading","text":"Almacenamiento y alimentación"},
    {"type":"paragraph","text":"Una placa con ranura M.2 acepta unidades de ese formato; revisa si es compatible con PCIe 4.0 o 5.0 y si comparte líneas con otros puertos SATA. Para la fuente, suma el consumo estimado de CPU y GPU y deja margen. En el builder puedes cargar todas las piezas y ejecutar la revisión de compatibilidad antes de guardar el montaje."},
    {"type":"callout","text":"Si una pieza aparece como incompatible, revisa la regla concreta en el panel de compatibilidad: casi siempre indica el atributo que no coincide, como socket, tipo de RAM o largo máximo."}
  ]$json$::jsonb,
  true
),
(
  null,
  (select id from public.publication_categories where slug = 'analisis'),
  'que-mirar-en-una-tarjeta-de-video-antes-de-comprar',
  'analisis',
  'Qué mirar en una tarjeta de video antes de comprar',
  'Memoria, resolución, consumo y benchmarks: criterios para comparar GPU sin dejarse llevar solo por el número del modelo.',
  $json$[
    {"type":"paragraph","text":"La tarjeta de video suele ser la pieza más cara de un PC gaming o de creación. Elegir bien no es solo buscar la GPU más potente: se trata de encontrar la que rinde para tu pantalla, tu procesador y tu fuente de poder."},
    {"type":"heading","text":"Memoria y resolución"},
    {"type":"paragraph","text":"La cantidad de VRAM importa cuando los juegos o programas superan la capacidad disponible. Para 1080p suelen bastar 8 GB en muchos títulos, mientras que 1440p y texturas altas hacen más recomendable partir de 12 GB. Para 4K o cargas de trabajo con modelos grandes conviene mirar 16 GB o más. La VRAM no es lo único: la arquitectura y el ancho de banda también influyen."},
    {"type":"heading","text":"Consumo y conectores"},
    {"type":"list","items":["Revisa el consumo estimado de la GPU para calcular la fuente necesaria.","Confirma los conectores de alimentación que exige el modelo exacto, no solo la familia.","Comprueba el largo de la tarjeta y el número de ranuras que ocupa en tu gabinete.","Una GPU potente con un procesador muy lento o poca RAM puede rendir por debajo de lo esperado."]},
    {"type":"heading","text":"Cómo leer los benchmarks"},
    {"type":"paragraph","text":"Los puntajes de 3DMark Time Spy o Port Royal permiten comparar GPU dentro de un mismo tipo de prueba, pero no son una promesa de FPS en todos los juegos. En BuildSafe el comparador muestra solo los benchmarks disponibles en el catálogo y el simulador usa un modelo orientativo documentado. Si un dato no existe, no se inventa."},
    {"type":"callout","text":"Una GPU superior no garantiza más rendimiento si el procesador, la memoria o la refrigeración limitan el conjunto. Por eso el simulador también señala el posible cuello de botella por áreas."},
    {"type":"heading","text":"Lista de comprobación rápida"},
    {"type":"list","items":["¿La GPU entra en el gabinete y deja espacio para cables?","¿La fuente cubre el consumo con margen y tiene los conectores correctos?","¿La VRAM alcanza para la resolución y los programas que uso?","¿El precio se justifica frente a la siguiente opción disponible en el catálogo?"]}
  ]$json$::jsonb,
  true
)
on conflict (slug) do nothing;

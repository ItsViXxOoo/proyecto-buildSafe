-- Corrige frases del contenido inicial sin reemplazar bloques ni publicaciones de la comunidad.
update public.publications
set content = replace(
  replace(
    replace(
      content::text,
      'Elige una fuente que trabaje cómoda, no al límite.',
      'Elige una fuente con margen de potencia respecto al consumo estimado.'
    ),
    'Los watts de una fuente no son lo único importante:',
    'Además de la potencia de la fuente, medida en vatios,'
  ),
  'El simulador de rendimiento y el panel de compatibilidad te ayudan a detectar cuellos de botella, pero no reemplazan la ficha técnica de la fuente.',
  'El Simulador muestra una evaluación orientativa según las piezas elegidas. Usa el panel de compatibilidad para revisar posibles problemas y confirma las especificaciones en la ficha técnica de la fuente.'
)::jsonb
where author_id is null
  and slug = 'como-elegir-una-fuente-de-poder-segura';

update public.publications
set content = replace(
  replace(
    replace(
      content::text,
      'Revisa la cantidad de módulos y los slots disponibles.',
      'Revisa la cantidad de módulos de memoria y las ranuras disponibles.'
    ),
    'Para el cooler del CPU, compara la altura del disipador',
    'Para comprobar si el disipador del procesador cabe, compara su altura'
  ),
  'En el builder puedes cargar todas las piezas y ejecutar la revisión de compatibilidad antes de guardar el montaje.',
  'En el Modo Avanzado puedes seleccionar todas las piezas y revisar su compatibilidad antes de guardar la configuración.'
)::jsonb
where author_id is null
  and slug = 'compatibilidad-basica-socket-ram-y-espacio';

update public.publications
set title = case
      when title = 'Qué mirar en una tarjeta de video antes de comprar'
        then 'Cómo elegir una tarjeta gráfica'
      else title
    end,
    summary = case
      when summary = 'Memoria, resolución, consumo y benchmarks: criterios para comparar GPU sin dejarse llevar solo por el número del modelo.'
        then 'Compara tarjetas gráficas según su memoria, la resolución de pantalla, el consumo y los resultados de pruebas de rendimiento.'
      else summary
    end,
    content = replace(
      replace(
        replace(
          replace(
            content::text,
            'La tarjeta de video suele ser la pieza más cara de un PC gaming o de creación.',
            'La tarjeta gráfica suele ser la pieza más costosa de una PC para videojuegos o creación de contenido.'
          ),
          'Cómo leer los benchmarks',
          'Cómo interpretar las pruebas de rendimiento'
        ),
        'En BuildSafe el comparador muestra solo los benchmarks disponibles en el catálogo y el simulador usa un modelo orientativo documentado. Si un dato no existe, no se inventa.',
        'El Comparador muestra los resultados de las pruebas disponibles en el catálogo. El Simulador calcula un puntaje orientativo con los datos disponibles.'
      ),
      'Por eso el simulador también señala el posible cuello de botella por áreas.',
      'El Simulador muestra qué pieza obtuvo el puntaje más bajo para que sepas cuál revisar primero.'
    )::jsonb
where author_id is null
  and slug = 'que-mirar-en-una-tarjeta-de-video-antes-de-comprar';

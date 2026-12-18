-- Reasigna `performance_tier` de las 100 CPUs activas por rendimiento real.
--
-- Problema: la asignación anterior venía de cuantiles de precio (20 por tier), no
-- de rendimiento. Eso dejaba a un Threadripper 7995WX de 96 núcleos junto a
-- Celerons de 2 núcleos en el tier 1, y a un Ryzen 5 9600X en el tier 5. El
-- indicador de balance CPU/GPU comparaba esos tiers y producía conclusiones
-- falsas.
--
-- Criterio (5 niveles, 5 = mayor rendimiento sostenido CPU):
--   1. Muy básico      : 2–4 núcleos antiguos / APU de entrada.
--   2. Entrada         : 4–6 núcleos modernos de gama baja, 8 núcleos antiguos.
--   3. Gama media      : 6 núcleos modernos (Zen 3 / Alder–Raptor), 8 núcleos Zen 3.
--   4. Gama alta       : 6–8 núcleos Zen 4/5, 8P+8E Intel, 16 núcleos Zen 3.
--   5. Entusiasta      : X3D de gama alta, 12–16 núcleos Zen 5, 8P+12E+ Intel,
--                        Threadripper Pro.
--
-- El tier de GPU no se toca: su escalera (5050 → 5060 → 5070 → 5070 Ti → 5090)
-- ya era coherente.

UPDATE public.components
SET performance_tier = 1
WHERE is_active
  AND type_id = (SELECT id FROM public.component_types WHERE slug = 'cpu')
  AND name IN (
    'AMD Ryzen 3 3200G [YD3200C5FHBOX]',
    'AMD Ryzen 3 3200G Tray [YD3200C5FHMPK]',
    'AMD Ryzen 3 5300G [100-100000253BOX]',
    'Intel Celeron G6900 [BX80715G6900]',
    'Intel Core i3-7100 [BX80677I37100]'
  );

UPDATE public.components
SET performance_tier = 2
WHERE is_active
  AND type_id = (SELECT id FROM public.component_types WHERE slug = 'cpu')
  AND name IN (
    'AMD Ryzen 5 4500 [100-100000644BOX]',
    'AMD Ryzen 5 5500 [100-100000457BOX]',
    'AMD Ryzen 5 5500 Tray [100-100000457MPK]',
    'AMD Ryzen 5 5600G [100-100000252BOX]',
    'AMD Ryzen 5 5600GT [100-100001488BOX]',
    'AMD Ryzen 5 8500G [100-100000931BOX]',
    'AMD Ryzen 7 5700G [100-100000263BOX]',
    'Intel Core i3-10100F [BX8070110100F]',
    'Intel Core i3-10105 Tray [CM8070104291321]',
    'Intel Core i3-12100 [BX8071512100]',
    'Intel Core i3-12100F [BX8071512100F]',
    'Intel Core i3-14100F [BX8071514100F]',
    'Intel Core i5-10600K [BX8070110600K]',
    'Intel Core i5-11400 [BX8070811400]',
    'Intel Core i7-10700 [BX8070110700]'
  );

UPDATE public.components
SET performance_tier = 3
WHERE is_active
  AND type_id = (SELECT id FROM public.component_types WHERE slug = 'cpu')
  AND name IN (
    'AMD Ryzen 5 5600T [100-100001584BOX]',
    'AMD Ryzen 5 5600X [100-100000065BOX]',
    'AMD Ryzen 5 5600XT [100-100001585BOX]',
    'AMD Ryzen 5 5600XT Tray',
    'AMD Ryzen 5 8400F [100-100001591BOX]',
    'AMD Ryzen 5 8400F Tray [100-100001591MPK]',
    'AMD Ryzen 5 8600G [100-100001237BOX]',
    'AMD Ryzen 5 8600G [100-100001237MPK]',
    'AMD Ryzen 7 5700 [100-100000743SBX]',
    'AMD Ryzen 7 5700X [100-100000926WOF]',
    'AMD Ryzen 7 5700X Tray [100-100000926MPK]',
    'AMD Ryzen 7 5800XT [100-000001582WOF / 100-100001582BOX / 100-100001582WOF]',
    'Intel Core i5-11600K [BX8070811600K]',
    'Intel Core i5-12400 [BX8071512400]',
    'Intel Core i5-12400 Tray [CM8071504555317 / CM8071504650608]',
    'Intel Core i5-12400F [BX8071512400F]',
    'Intel Core i5-12400F Tray [CM8071504555318]',
    'Intel Core i5-12600KF [BX8071512600KF]',
    'Intel Core i5-14400 [BX8071514400]',
    'Intel Core i5-14400F [BX8071514400F]',
    'Intel Core i5-14400F [CM8071504821113]',
    'Intel Core i7-12700 [BX8071512700]',
    'Intel Core i7-12700F [BX8071512700F]',
    'Intel Core Ultra 5 225 [BX80768225]',
    'Intel Core Ultra 5 225F [BX80768225F]'
  );

UPDATE public.components
SET performance_tier = 4
WHERE is_active
  AND type_id = (SELECT id FROM public.component_types WHERE slug = 'cpu')
  AND name IN (
    'AMD Ryzen 5 7400F Tray [100-000001845MPK]',
    'AMD Ryzen 5 7500F Tray [100-000000597MPK]',
    'AMD Ryzen 5 7600 [100-100001015BOX]',
    'AMD Ryzen 5 7600X [100-100000593WOF]',
    'AMD Ryzen 5 7600X Tray [100-100000593MPK]',
    'AMD Ryzen 5 7600X3D [100-000001721]',
    'AMD Ryzen 5 9600 [100-100000718BOX]',
    'AMD Ryzen 5 9600X [100-100001405WOF]',
    'AMD Ryzen 5 9600X Tray [100-100001405MPK]',
    'AMD Ryzen 7 5800X3D [100-100000651WOF]',
    'AMD Ryzen 7 5800X3D 10th Anniversary Edition [100-100000651POF]',
    'AMD Ryzen 7 7700 [100-100000592BOX]',
    'AMD Ryzen 7 7700 Tray [100-100000592MPK]',
    'AMD Ryzen 7 7700X [100-100000591WOF]',
    'AMD Ryzen 7 7700X Tray [100-100000591MPK]',
    'AMD Ryzen 7 8700F [100-100001590BOX]',
    'AMD Ryzen 7 8700F Tray [100-100001590MPK]',
    'AMD Ryzen 7 8700G [100-100001236SBX]',
    'AMD Ryzen 9 5900XT [100-000001581WOF]',
    'AMD Ryzen 9 5950X [100-100000059WOF]',
    'Intel Core i5-13600K [BX8071513600K]',
    'Intel Core i5-14600K [BX8071514600K]',
    'Intel Core i5-14600KF [BX8071514600KF]',
    'Intel Core i7-12700K [BX8071512700K]',
    'Intel Core i7-12700KF [BX8071512700KF]',
    'Intel Core i7-14700 [BX8071514700]',
    'Intel Core i7-14700F [BX8071514700F]',
    'Intel Core i9-12900KF [BX8071512900KF]',
    'Intel Core Ultra 5 245KF [BX80768245KF]',
    'Intel Core Ultra 5 250K Plus [BX80768250K]',
    'Intel Core Ultra 5 250KF Plus [BX80768250KF]',
    'Intel Core Ultra 7 265 [BX80768265]'
  );

UPDATE public.components
SET performance_tier = 5
WHERE is_active
  AND type_id = (SELECT id FROM public.component_types WHERE slug = 'cpu')
  AND name IN (
    'AMD Ryzen 7 7700X3D [100-100002235WOF]',
    'AMD Ryzen 7 7800X3D [100-100000910WOF]',
    'AMD Ryzen 7 9700X [100-100001404WOF]',
    'AMD Ryzen 7 9700X Tray [100-100001404MPK]',
    'AMD Ryzen 7 9800X3D [100-100001084WOF]',
    'AMD Ryzen 7 9800X3D Tray',
    'AMD Ryzen 7 9850X3D [100-100001973WOF]',
    'AMD Ryzen 9 7900X [100-100000589WOF]',
    'AMD Ryzen 9 7950X [100-100000514WOF]',
    'AMD Ryzen 9 9900X [100-100000662WOF]',
    'AMD Ryzen 9 9900X3D [100-100001368WOF]',
    'AMD Ryzen 9 9950X [100-100001277WOF]',
    'AMD Ryzen 9 9950X3D [100-100000719WOF]',
    'AMD Ryzen 9 9950X3D2 [100-100001978WOF]',
    'AMD Ryzen Threadripper Pro 7995WX [100-100000884WOF]',
    'Intel Core i7-14700K [BX8071514700K]',
    'Intel Core i7-14700KF [BX8071514700KF]',
    'Intel Core i9-14900KF [BX8071514900KF]',
    'Intel Core i9-14900KF [CM8071505094018]',
    'Intel Core Ultra 7 265K [BX80768265K]',
    'Intel Core Ultra 7 265KF [BX80768265KF]',
    'Intel Core Ultra 7 270K PLUS [BX80768270K]',
    'Intel Core Ultra 9 285K [BX80768285K]'
  );

-- Verificación posterior (debe devolver 5 / 15 / 25 / 32 / 23):
--
--   SELECT performance_tier, count(*)
--   FROM public.components c
--   JOIN public.component_types t ON t.id = c.type_id
--   WHERE c.is_active AND t.slug = 'cpu'
--   GROUP BY 1 ORDER BY 1;
--
-- Si alguna CPU activa se agrega después, `scripts/audit-tiers.ts` la detecta
-- cuando queda sin tier o cuando rompe la escala.

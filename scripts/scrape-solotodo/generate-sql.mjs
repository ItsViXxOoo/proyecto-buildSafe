import { readFileSync, writeFileSync } from 'fs'
import { formatosQueEntran, normalizarFormato } from './formato-placas.mjs'

const rows = JSON.parse(readFileSync('data/supabase_insert.json', 'utf-8'))
const typeIds = {
  case: '88645805-7bf5-4375-9b52-66b7d2d967a5',
  cooler: 'da850209-13af-4352-870c-36c42f6f5893',
  cpu: 'b3e43ecf-2105-4275-aee1-2dda754862d7',
  gpu: 'e41e19b8-a342-461f-9541-fd8930e03604',
  motherboard: 'd2b77fee-3386-433a-a19e-7fb6ada9fabb',
  psu: 'd30b5262-b9a3-4064-a250-6089e8f683de',
  ram: '3645d297-0f28-4043-9ef2-c6ec2ad114a0',
  storage: '411b5ef9-bb7a-4f23-bc83-5d133bab93ad'
}

const USD_CLP_RATE = 950

const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : null)
const jsonEscape = (obj) => (obj ? JSON.stringify(obj).replace(/'/g, "''") : null)

// SoloTodo devuelve 0 en las medidas que no informa. Las columnas tienen
// CHECK (> 0): un 0 debe guardarse como NULL y no como dato real.
const numPos = (v) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

// Un gabinete acepta su formato mayor y todos los menores; ver formato-placas.mjs.

// Campos compactos a conservar en specs por tipo (el resto es ruido de la API)
const SPEC_KEEP = {
  cpu: ['frequency', 'max_turbo_frequency', 'core_count_value', 'thread_count_value', 'tdp', 'architecture', 'graphics_name', 'turbo', 'cores', 'threads', 'socket_unicode', 'part_number'],
  gpu: ['gpu_name', 'memory_quantity_unicode', 'memory_quantity_value', 'memory_type_name', 'gpu_tdp', 'length', 'bus_unicode', 'tdp', 'gpu', 'vram', 'vram_gb', 'memory_type'],
  motherboard: ['chipset_name', 'chipset_unicode', 'memory_slots_unicode', 'memory_slots_quantity', 'format_unicode', 'memory_slots_mtype_itype_type_name', 'form_factor', 'ram_type', 'socket', 'wifi'],
  ram: ['capacity_total_capacity_value', 'bus_frequency_value', 'latency_cl_value', 'part_number'],
  storage: ['capacity_value', 'type_name', 'bus_unicode'],
  psu: ['power_value', 'certification_unicode', 'is_modular'],
  case: ['max_video_card_length', 'max_cpu_cooler_height', 'largest_motherboard_format_format_name', 'illumination_unicode'],
  cooler: ['height', 'type_name', 'max_noise'],
}

function compactSpecs(specs, type) {
  if (!specs || typeof specs !== 'object') return {}
  const keep = new Set([...(SPEC_KEEP[type] || []), 'socket', 'chipset', 'form_factor', 'ram_type', 'wifi', 'cores', 'threads', 'turbo', 'architecture', 'gpu', 'vram', 'vram_gb', 'memory_type', 'tdp', 'length'])
  const out = {}
  for (const [k, v] of Object.entries(specs)) {
    if (!keep.has(k)) continue
    if (v === null || v === undefined) continue
    if (typeof v === 'object') continue
    out[k] = v
  }
  return out
}

// Deriva columnas planas (compatibilidad + filtros) desde specs de la API,
// con fallback a valores ya presentes y al parseo del nombre
const getTypeSlug = (name) => {
  const n = name.toLowerCase()
  if (n.includes('ryzen') || n.includes('core') || n.includes('celeron') || n.includes('athlon')) return 'cpu'
  if (n.includes('rtx') || n.includes('radeon') || n.includes('geforce') || n.includes('arc')) return 'gpu'
  if (n.includes('ddr') || n.includes('ram') || n.includes('dimm') || n.includes('so-dimm')) return 'ram'
  if (n.includes('b550') || n.includes('b650') || n.includes('z790') || n.includes('h610') || n.includes('a520') || n.includes('x870') || n.includes('b760') || n.includes('b850') || n.includes('b840') || n.includes('z890') || n.includes('x670') || n.includes('a620') || n.includes('b650') || n.includes('trx')) return 'motherboard'
  if (n.includes(' ssd') || n.includes('hdd') || n.includes('tb') || n.includes('gb') && !n.includes('ddr') && !n.includes('ram') && !n.includes('core') && !n.includes('ryzen')) return 'storage'
  if (n.includes('w') && !n.includes('wd') && !n.includes('be') && !n.includes('power')) return 'psu'
  if (n.includes('cooler') || n.includes('cool') || n.includes('fan') || n.includes('aio') || n.includes('liquid') || n.includes('noctua') || n.includes('deepcool') || n.includes('thermalright') || n.includes('be quiet') || n.includes('lian') || n.includes('corsair') && n.includes('h100') || n.includes('h150') || n.includes('aio')) return 'cooler'
  if (n.includes('case') || n.includes('gabinete') || n.includes('chassis') || n.includes('torre') || n.includes('pc') || n.includes('atx') || n.includes('itx') || n.includes('mid')) return 'case'
  if (n.includes('psu') || n.includes('power supply') || n.includes('fuente')) return 'psu'
  return 'cpu'
}

const values = rows.map((r) => {
  const slug = (r.typeSlug && typeIds[r.typeSlug]) ? r.typeSlug : getTypeSlug(r.name);
  const typeId = typeIds[slug];
  const s = r.specs || {};
  const num = (v) => {
    const n = numPos(v);
    return n === undefined ? undefined : Math.round(n);
  };
  const pick = (...vals) => {
    for (const v of vals) {
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return undefined;
  };

  // Derivar columnas planas desde specs de la API, con fallback a lo ya presente
  // (acepta snake_case y camelCase por compatibilidad entre versiones del JSON)
  const g = (snake, camel) => r[snake] ?? r[camel];
  let socket = g('socket', 'socket'), formFactor = g('form_factor', 'formFactor'), ramType = g('ram_type', 'ramType'), chipset = g('chipset', 'chipset');
  let capacityGb = g('capacity_gb', 'capacityGb'), speedMts = g('speed_mts', 'speedMts');
  let gpuLenMm = g('gpu_len_mm', 'gpuLenMm'), psuWatts = g('psu_watts', 'psuWatts'), tdpW = g('tdp_w', 'tdpW'), interfaceCol = r.interface;
  let memorySlots = g('memory_slots', 'memorySlots');
  let maxGpuLenMm, maxCoolerH, coolerH, supFF;
  if (slug === 'cpu') {
    socket = r.socket || s.socket_unicode;
    tdpW = r.tdp_w ?? num(s.tdp);
  } else if (slug === 'gpu') {
    gpuLenMm = r.gpu_len_mm ?? num(s.length);
    tdpW = r.tdp_w ?? num(s.gpu_tdp);
  } else if (slug === 'motherboard') {
    socket = r.socket || s.chipset_northbridge_family_socket_socket_unicode || s.chipset_northbridge_family_socket_unicode;
    chipset = r.chipset || s.chipset_name;
    formFactor = normalizarFormato(r.form_factor || s.format_unicode);
    ramType = r.ram_type || s.memory_slots_mtype_itype_type_unicode || s.memory_slots_mtype_unicode;
    // Ranuras de memoria: el origen las expone como `memory_slots_quantity`.
    memorySlots = r.memory_slots ?? num(s.memory_slots_quantity);
  } else if (slug === 'ram') {
    ramType = r.ram_type || s.bus_bus_bus_type_name;
    speedMts = r.speed_mts ?? num(s.bus_frequency_value);
  } else if (slug === 'storage') {
    const t = s.type_name || '';
    interfaceCol = r.interface || (/nvme/i.test(t) ? 'NVMe' : /sata/i.test(JSON.stringify(s.bus_unicode || '')) ? 'SATA' : (/hdd/i.test(t) ? 'SATA' : t || undefined));
  } else if (slug === 'case') {
    maxGpuLenMm = num(s.max_video_card_length);
    maxCoolerH = num(s.max_cpu_cooler_height);
    // El gabinete acepta su formato mayor y los menores.
    supFF = r.supported_form_factors || formatosQueEntran(s.largest_motherboard_format_format_name);
  } else if (slug === 'cooler') {
    coolerH = num(s.height);
  }

  const compact = compactSpecs({ ...s, socket, form_factor: formFactor, ram_type: ramType, chipset, interface: interfaceCol }, slug);
  const specs = jsonEscape(compact) || "'{}'::jsonb";
  const imageUrl = escapeSql(r.imageUrl ?? r.image_url);
  const currentPriceUSD = r.priceCLP ? Math.round(r.priceCLP / USD_CLP_RATE) : 'NULL';
  const supFFArr = supFF ? `ARRAY[${supFF.map((x) => `'${String(x).replace(/'/g, "''")}'`).join(',')}]` : 'NULL';

  return `('${escapeSql(r.name)}', '${escapeSql(r.brand)}', '${typeId}', 'USD', ${specs}, ${socket ? `'${escapeSql(socket)}'` : 'NULL'}, ${formFactor ? `'${escapeSql(formFactor)}'` : 'NULL'}, ${ramType ? `'${escapeSql(ramType)}'` : 'NULL'}, ${chipset ? `'${escapeSql(chipset)}'` : 'NULL'}, ${capacityGb ?? 'NULL'}, ${speedMts ?? 'NULL'}, ${gpuLenMm ?? 'NULL'}, ${supFFArr}, ${maxGpuLenMm ?? 'NULL'}, ${maxCoolerH ?? 'NULL'}, ${coolerH ?? 'NULL'}, ${psuWatts ?? 'NULL'}, ${tdpW ?? 'NULL'}, ${interfaceCol ? `'${escapeSql(interfaceCol)}'` : 'NULL'}, ${imageUrl ? `'${imageUrl}'` : 'NULL'}, ${currentPriceUSD}, ${memorySlots ?? 'NULL'}, true)`
})

const header = 'INSERT INTO components (name, brand, type_id, price_currency, specs, socket, form_factor, ram_type, chipset, capacity_gb, speed_mts, gpu_len_mm, supported_form_factors, max_gpu_len_mm, max_cooler_height_mm, cooler_height_mm, psu_watts, tdp_w, interface, image_url, current_price, memory_slots, is_active) VALUES'

// COALESCE: si el origen no informa un dato, se conserva el que ya está en la
// base. Así una nueva pasada del scrapeo no borra correcciones manuales.
const onConflict =
  'ON CONFLICT (name, brand) DO UPDATE SET ' +
  [
    'image_url = COALESCE(EXCLUDED.image_url, components.image_url)',
    'current_price = EXCLUDED.current_price',
    'specs = EXCLUDED.specs',
    'socket = COALESCE(EXCLUDED.socket, components.socket)',
    'form_factor = COALESCE(EXCLUDED.form_factor, components.form_factor)',
    'ram_type = COALESCE(EXCLUDED.ram_type, components.ram_type)',
    'chipset = COALESCE(EXCLUDED.chipset, components.chipset)',
    'capacity_gb = COALESCE(EXCLUDED.capacity_gb, components.capacity_gb)',
    'speed_mts = COALESCE(EXCLUDED.speed_mts, components.speed_mts)',
    'gpu_len_mm = COALESCE(EXCLUDED.gpu_len_mm, components.gpu_len_mm)',
    'supported_form_factors = COALESCE(EXCLUDED.supported_form_factors, components.supported_form_factors)',
    'max_gpu_len_mm = COALESCE(EXCLUDED.max_gpu_len_mm, components.max_gpu_len_mm)',
    'max_cooler_height_mm = COALESCE(EXCLUDED.max_cooler_height_mm, components.max_cooler_height_mm)',
    'cooler_height_mm = COALESCE(EXCLUDED.cooler_height_mm, components.cooler_height_mm)',
    'psu_watts = COALESCE(EXCLUDED.psu_watts, components.psu_watts)',
    'tdp_w = COALESCE(EXCLUDED.tdp_w, components.tdp_w)',
    'interface = COALESCE(EXCLUDED.interface, components.interface)',
    'memory_slots = COALESCE(EXCLUDED.memory_slots, components.memory_slots)',
    'is_active = true',
  ].join(', ') +
  ';'
const batchSize = 50
const fs = await import('fs')

for (let i = 0; i < values.length; i += batchSize) {
  const batch = values.slice(i, i + batchSize)
  const batchNum = Math.floor(i / batchSize) + 1
  const batchSql = header + '\n' + batch.join(',\n') + '\n' + onConflict
  fs.writeFileSync(`data/batch_${batchNum}.sql`, batchSql)
}

const fullSql = header + '\n' + values.join(',\n') + '\n' + onConflict
writeFileSync('data/insert_components.sql', fullSql)
console.log('Batches generados:', Math.ceil(values.length / batchSize))

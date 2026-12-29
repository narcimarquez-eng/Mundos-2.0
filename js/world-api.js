// Capa programática global (window.WorldAPI) para generación rápida de mundos mediante JSON semántico,
// retoques incrementales, cámaras automáticas sin obstrucciones, capturas WebGL limpias y diagnóstico espacial.
// 100% compatible con el editor actual, modos Paseo/Vuelo/Órbita, colisionadores y .escenario.json.
import { ASSETS_COLECCION } from './colecciones.js';
import { ALIAS, propsDirectas, corregirValores, ayudaPois, FORMAS_ROCA, esForma, ajustarRoca } from './world-ayuda.js';
import { animalDePoi, ajustarManada, manadaABlueprint, repartirAnimales, nombresAnimales } from './world-fauna.js';
import { assetRegistry } from './asset-registry.js';
import { sondear, reconocer, buscarSitios, pintarCapas, dibujarPlano, PAINT_MATERIALS, PAINT_VEGETATION, PAINT_HEIGHT, SITE_KINDS } from './world-medicion.js';
import { modoTrazo, aplicarTrazo, resolverRelacion, expandirColocacion, conjunto, miembrosConjunto, CONJUNTOS } from './world-composicion.js';
import { revisar } from './world-revision.js';
import { buscarRuta, basesLlanas } from './world-rutas.js';
import { PLAZAS, MURALLAS, CASTILLOS } from './pueblo-defensas.js';
import { ARROYOS } from './pueblo-arroyo.js';
import { IGLESIAS, PASEOS } from './pueblo-plano.js';
import { asentarDefensas, asentarSiCambia, taparTodo } from './pueblo-terreno.js';
import { zonaDeImagen, leerImagen } from './world-imagen.js';

export const WORLD_API_VERSION = '2.6.0';

const DEG = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// --- Biomas reales del motor (con alias semánticos en español e inglés) ---
const BIOME_MAP = {
  temperate: 'templado', templado: 'templado', meadow: 'templado', forest: 'templado', bosque: 'templado', green: 'templado',
  desert: 'desierto', desierto: 'desierto', arid: 'desierto', arido: 'desierto', dunes: 'desierto', canyon: 'desierto',
  tropical: 'tropical', jungle: 'tropical', selva: 'tropical', island: 'tropical', coastal: 'tropical', fantasy: 'tropical', fantasia: 'tropical', pandora: 'tropical',
  snow: 'nevado', snowy: 'nevado', arctic: 'nevado', alpine: 'nevado', alpino: 'nevado', winter: 'nevado', nevado: 'nevado',
  volcanic: 'volcanico', volcano: 'volcanico', basalt: 'volcanico', obsidian: 'volcanico', volcanico: 'volcanico',
  autumn: 'otono', fall: 'otono', otono: 'otono', otonal: 'otono', autumnal: 'otono'
};

// --- Tipos de roca de acantilado disponibles en el motor ---
const ROCK_STYLE_MAP = {
  auto: { wall: 'auto', cliff: 'auto' },
  mixed: { wall: 'mezcla', cliff: 'auto' },
  mezcla: { wall: 'mezcla', cliff: 'auto' },
  granite: { wall: 'granito', cliff: 'granito_anguloso' },
  granito: { wall: 'granito', cliff: 'granito_anguloso' },
  granito_anguloso: { wall: 'granito', cliff: 'granito_anguloso' },
  limestone: { wall: 'gris', cliff: 'caliza_estratificada' },
  caliza: { wall: 'gris', cliff: 'caliza_estratificada' },
  caliza_estratificada: { wall: 'gris', cliff: 'caliza_estratificada' },
  gray: { wall: 'gris', cliff: 'caliza_estratificada' },
  grey: { wall: 'gris', cliff: 'caliza_estratificada' },
  gris: { wall: 'gris', cliff: 'caliza_estratificada' },
  mossy: { wall: 'musgo', cliff: 'granito_anguloso' },
  moss: { wall: 'musgo', cliff: 'granito_anguloso' },
  musgo: { wall: 'musgo', cliff: 'granito_anguloso' },
  stratified: { wall: 'estratos', cliff: 'caliza_estratificada' },
  layered: { wall: 'estratos', cliff: 'caliza_estratificada' },
  estratos: { wall: 'estratos', cliff: 'caliza_estratificada' },
  sandstone: { wall: 'ocre', cliff: 'caliza_estratificada' },
  ochre: { wall: 'ocre', cliff: 'caliza_estratificada' },
  ocre: { wall: 'ocre', cliff: 'caliza_estratificada' },
  slate: { wall: 'oscura', cliff: 'basalto_columnar' },
  pizarra: { wall: 'oscura', cliff: 'basalto_columnar' },
  dark: { wall: 'oscura', cliff: 'basalto_columnar' },
  oscura: { wall: 'oscura', cliff: 'basalto_columnar' },
  basalt: { wall: 'oscura', cliff: 'basalto_columnar' },
  basalto: { wall: 'oscura', cliff: 'basalto_columnar' },
  basalto_columnar: { wall: 'oscura', cliff: 'basalto_columnar' },
  volcanic: { wall: 'oscura', cliff: 'volcanica_obsidiana' },
  obsidian: { wall: 'oscura', cliff: 'volcanica_obsidiana' },
  obsidiana: { wall: 'oscura', cliff: 'volcanica_obsidiana' },
  volcanica_obsidiana: { wall: 'oscura', cliff: 'volcanica_obsidiana' },
  snowy: { wall: 'nevada', cliff: 'granito_anguloso' },
  nevada: { wall: 'nevada', cliff: 'granito_anguloso' },
  generic: { wall: 'roca', cliff: 'auto' },
  roca: { wall: 'roca', cliff: 'auto' },
  none: { wall: 'auto', cliff: 'ninguna' },
  ninguna: { wall: 'auto', cliff: 'ninguna' }
};

// --- Registro extensible de presets locales de skybox/atmósfera (sin APIs externas de imagen) ---
const SKYBOX_PRESETS = {
  dynamic_day: {
    id: 'dynamic_day',
    label: 'Cielo dinámico diurno',
    mode: 'dinamico',
    texture: 'procedural-hdr-clouds',
    fogColor: '#b4c9d8',
    horizonHeight: 0,
    defaultTimeOfDay: 13.5,
    defaultClouds: 0.42,
    defaultFogDensity: 0.22,
    aliases: ['dynamic', 'dinamico', 'default', 'clouds', 'day']
  },
  dynamic_golden: {
    id: 'dynamic_golden',
    label: 'Hora dorada dinámica',
    mode: 'dinamico',
    texture: 'procedural-hdr-clouds',
    fogColor: '#d7b696',
    horizonHeight: 0,
    defaultTimeOfDay: 16.4,
    defaultClouds: 0.46,
    defaultFogDensity: 0.26,
    aliases: ['golden_hour', 'golden', 'atardecer_dinamico']
  },
  dynamic_mist: {
    id: 'dynamic_mist',
    label: 'Cielo brumoso alpino',
    mode: 'dinamico',
    texture: 'procedural-hdr-clouds',
    fogColor: '#9eb4c4',
    horizonHeight: 0,
    defaultTimeOfDay: 10.8,
    defaultClouds: 0.78,
    defaultFogDensity: 0.42,
    aliases: ['mist', 'overcast', 'bruma', 'nublado']
  },
  dynamic_night: {
    id: 'dynamic_night',
    label: 'Cielo estrellado nocturno',
    mode: 'dinamico',
    texture: 'procedural-hdr-stars',
    fogColor: '#121b2d',
    horizonHeight: 0,
    defaultTimeOfDay: 23.0,
    defaultClouds: 0.24,
    defaultFogDensity: 0.20,
    aliases: ['night', 'noche', 'stars']
  },
  pandora_islands: {
    id: 'pandora_islands',
    label: 'Islas flotantes PBR (bruma húmeda)',
    mode: 'islas',
    texture: 'assets/cielos/islas/',
    fogColor: '#9eb8ca',
    horizonHeight: 0,
    defaultTimeOfDay: 15.6,
    defaultClouds: 0.50,
    defaultFogDensity: 0.28,
    aliases: ['floating_islands', 'islands', 'islas', 'pandora', 'avatar', 'fantasy']
  },
  pandora_golden: {
    id: 'pandora_golden',
    label: 'Islas flotantes PBR (sol dorado)',
    mode: 'islas',
    texture: 'assets/cielos/islas/',
    fogColor: '#c8b29b',
    horizonHeight: 0,
    defaultTimeOfDay: 16.6,
    defaultClouds: 0.44,
    defaultFogDensity: 0.26,
    aliases: ['floating_islands_golden', 'islas_doradas']
  },
  photo_day: {
    id: 'photo_day',
    label: 'Panorama 360° día (local)',
    mode: 'foto',
    texture: 'assets/cielos/dia.webp',
    fogColor: '#b1c6d6',
    horizonHeight: 0,
    defaultTimeOfDay: 13.0,
    defaultClouds: 0.35,
    defaultFogDensity: 0.24,
    aliases: ['photo', 'foto', 'panorama', 'hdri', '360']
  },
  photo_sunset: {
    id: 'photo_sunset',
    label: 'Panorama 360° atardecer (local)',
    mode: 'foto',
    texture: 'assets/cielos/atardecer.webp',
    fogColor: '#d4a686',
    horizonHeight: 0,
    defaultTimeOfDay: 17.6,
    defaultClouds: 0.40,
    defaultFogDensity: 0.28,
    aliases: ['foto_atardecer', 'sunset_360']
  },
  photo_night: {
    id: 'photo_night',
    label: 'Panorama 360° noche (local)',
    mode: 'foto',
    texture: 'assets/cielos/noche.webp',
    fogColor: '#101829',
    horizonHeight: 0,
    defaultTimeOfDay: 23.2,
    defaultClouds: 0.20,
    defaultFogDensity: 0.22,
    aliases: ['foto_noche', 'night_360']
  },
  volumetric_clouds: {
    id: 'volumetric_clouds',
    label: 'Nubes volumétricas (AllWeatherJS)',
    mode: 'volumetrico',
    texture: 'allweatherjs-volumetric',
    fogColor: '#b4c9d8',
    horizonHeight: 0,
    defaultTimeOfDay: 15.5,
    defaultClouds: 0.5,
    defaultFogDensity: 0.18,
    aliases: ['volumetric', 'volumetrico', 'allweather', 'realistic_clouds', 'weather_sky']
  },
  procedural_sky: {
    id: 'procedural_sky',
    label: 'Atmósfera clásica Sky',
    mode: 'procedural',
    texture: 'three-sky-shader',
    fogColor: '#bcd1e0',
    horizonHeight: 0,
    defaultTimeOfDay: 14.0,
    defaultClouds: 0.35,
    defaultFogDensity: 0.20,
    aliases: ['procedural', 'classic', 'sky', 'atmosphere']
  }
};

const WEATHER_MAP = {
  clear: 'despejado', sunny: 'despejado', despejado: 'despejado', none: 'despejado',
  rain: 'lluvia', rainy: 'lluvia', lluvia: 'lluvia',
  storm: 'tormenta', thunderstorm: 'tormenta', tormenta: 'tormenta',
  snow: 'nieve', snowy: 'nieve', nieve: 'nieve',
  dust: 'polvo', sand: 'polvo', polvo: 'polvo',
  ash: 'ceniza', volcanic: 'ceniza', ceniza: 'ceniza',
  fireflies: 'luciernagas', pollen: 'luciernagas', luciernagas: 'luciernagas'
};

const TIME_OF_DAY_MAP = {
  midnight: 0.0, night: 23.0, pre_dawn: 5.2, dawn: 6.3, sunrise: 6.8,
  morning: 9.5, late_morning: 11.0, noon: 12.5, midday: 12.5,
  afternoon: 14.5, golden_hour: 16.4, late_afternoon: 16.2,
  sunset: 17.8, dusk: 18.6, twilight: 19.3
};

const PATH_TYPE_MAP = {
  dirt: 'tierra', tierra: 'tierra', trail: 'tierra', earth: 'tierra',
  gravel: 'grava', grava: 'grava',
  asphalt: 'asfalto', road: 'asfalto', asfalto: 'asfalto',
  stone: 'piedra', paved: 'piedra', piedra: 'piedra',
  cobble: 'adoquin', cobblestone: 'adoquin', adoquin: 'adoquin',
  sand: 'arena', beach: 'arena', arena: 'arena',
  mud: 'barro', barro: 'barro',
  snow: 'nieve', nieve: 'nieve',
  river: 'riachuelo', stream: 'riachuelo', creek: 'riachuelo', riachuelo: 'riachuelo'
};

// --- Constructores de POIs mapeados a los tipos reales del editor ---
const POI_SPECS = {
  stone_arch: {
    nativeType: 'arco_roca', levelGround: false, focalWeight: 98,
    defaults: (seed) => ({ vano: 16, alto: 10.5, grosor: 4.5, espesor: 2.6, piedra: 'auto', musgo: true, semilla: seed })
  },
  fountain: {
    nativeType: 'monolito', levelGround: true, baseRadius: 7.5, focalWeight: 100,
    defaults: (seed) => ({ estilo: 'fuente_antigua', tam: 1.25, piedraPolyHaven: 'stone_wall', musgo: 0.65, luz: true, semilla: seed })
  },
  portal: {
    nativeType: 'portal_magico', levelGround: true, baseRadius: 7.0, focalWeight: 96,
    defaults: (seed) => ({ estilo: 'arcano', color: '#46c8ff', ancho: 3.8, alto: 5.6, canal: 'santuario', piedraPolyHaven: 'stone_wall', luz: true, semilla: seed })
  },
  shrine: {
    nativeType: 'ruina', levelGround: true, baseRadius: 10.5, focalWeight: 92,
    defaults: (seed) => ({ estilo: 'templo_ruinas', ancho: 11, alto: 8.5, piedraPolyHaven: 'stone_wall', musgo: 0.8, hiedra: true, escombros: true, semilla: seed })
  },
  waterfall: {
    nativeType: 'cascada', levelGround: false, aquatic: true, focalWeight: 97,
    defaults: (seed) => ({ ancho: 8, alto: 16, caudal: 1.15, poza: true, roca: 'auto', semilla: seed })
  },
  windmill: {
    nativeType: 'molino', levelGround: true, baseRadius: 9.5, focalWeight: 94,
    defaults: (seed) => ({ estilo: 'viento', alto: 13, radioAspas: 5.8, velocidad: 1.0, piedraPolyHaven: 'medieval_blocks_05', tejadoPolyHaven: 'roof_slates_02', semilla: seed })
  },
  lighthouse: {
    nativeType: 'faro', levelGround: true, baseRadius: 6.5, focalWeight: 93,
    defaults: () => ({ alto: 16, franja: 'roja', encendido: true })
  },
  stained_glass: {
    nativeType: 'vidriera', levelGround: true, baseRadius: 5, focalWeight: 86,
    defaults: (seed) => ({ estilo: 'ojival', alto: 7, dibujo: 0, piedra: 'caliza', rota: false, encendido: true, semilla: seed })
  },
  boat: {
    nativeType: 'barca', levelGround: false, aquatic: true, prefer: 'offshore', focalWeight: 48,
    defaults: (seed) => ({ estilo: 'remos', color: 'azul', tam: 1, semilla: seed })
  },
  waterwheel: {
    nativeType: 'molino', levelGround: true, baseRadius: 8.0, focalWeight: 82,
    defaults: (seed) => ({ estilo: 'noria', alto: 8.5, radioAspas: 4.2, velocidad: 1.0, piedraPolyHaven: 'rustic_stone_wall_02', tejadoPolyHaven: 'wood_planks', semilla: seed })
  },
  totem: {
    nativeType: 'monolito', levelGround: true, baseRadius: 5.8, focalWeight: 85,
    defaults: (seed) => ({ estilo: 'obelisco_runico', tam: 1.35, colorRunas: '#4ae6ff', piedraPolyHaven: 'stone_wall', musgo: 0.72, luz: true, semilla: seed })
  },
  monolith: {
    nativeType: 'monolito', levelGround: true, baseRadius: 6.0, focalWeight: 82,
    defaults: (seed) => ({ estilo: 'obelisco_runico', tam: 1.35, colorRunas: '#4ae6ff', piedraPolyHaven: 'stone_wall', musgo: 0.7, luz: true, semilla: seed })
  },
  obelisk: {
    nativeType: 'monolito', levelGround: true, baseRadius: 6.0, focalWeight: 82,
    defaults: (seed) => ({ estilo: 'obelisco_runico', tam: 1.35, colorRunas: '#4ae6ff', piedraPolyHaven: 'stone_wall', musgo: 0.7, luz: true, semilla: seed })
  },
  guardian_statue: {
    nativeType: 'monolito', levelGround: true, baseRadius: 6.0, focalWeight: 84,
    defaults: (seed) => ({ estilo: 'estatua_guardian', tam: 1.4, piedraPolyHaven: 'stone_wall', musgo: 0.65, luz: true, semilla: seed })
  },
  stone_circle: {
    nativeType: 'monolito', levelGround: true, baseRadius: 10.5, focalWeight: 86,
    defaults: (seed) => ({ estilo: 'menhir_circulo', tam: 1.25, piedraPolyHaven: 'rock_wall_04', musgo: 0.8, luz: true, semilla: seed })
  },
  house: {
    nativeType: 'casa_pueblo', levelGround: true, baseRadius: 9.0, focalWeight: 78,
    defaults: (seed) => ({ semilla: seed })
  },
  village_cluster: {
    nativeType: 'pueblo', levelGround: false, isVillage: true, focalWeight: 90,
    defaults: (seed) => ({ radio: 42, estilo: 'medieval', semilla: seed })
  },
  ruin: {
    nativeType: 'ruina', levelGround: true, baseRadius: 9.5, focalWeight: 84,
    defaults: (seed) => ({ estilo: 'arco_roto', ancho: 11, alto: 8.5, piedraPolyHaven: 'medieval_blocks_05', musgo: 0.9, hiedra: true, escombros: true, semilla: seed })
  },
  ruins: {
    nativeType: 'ruina', levelGround: true, baseRadius: 9.5, focalWeight: 84,
    defaults: (seed) => ({ estilo: 'arco_roto', ancho: 11, alto: 8.5, piedraPolyHaven: 'medieval_blocks_05', musgo: 0.9, hiedra: true, escombros: true, semilla: seed })
  },
  watchtower: {
    nativeType: 'ruina', levelGround: true, baseRadius: 8.5, focalWeight: 86,
    defaults: (seed) => ({ estilo: 'torre_vigia', ancho: 10, alto: 10.5, piedraPolyHaven: 'stone_wall', musgo: 0.85, hiedra: true, escombros: true, semilla: seed })
  },
  gate: {
    nativeType: 'puerta_monumental', levelGround: true, baseRadius: 8.5, focalWeight: 91,
    defaults: (seed) => ({ estilo: 'durin', ancho: 6.5, alto: 7.8, grosor: 2.2, modoApertura: 'manual', antorchas: true, semilla: seed })
  },
  campfire: {
    nativeType: 'hoguera', levelGround: true, baseRadius: 5.5, focalWeight: 65,
    defaults: (seed) => ({ estilo: 'campamento', tam: 1.15, caldero: true, asientos: true, humo: true, semilla: seed })
  },
  chest: {
    nativeType: 'cofre_tesoro', levelGround: true, baseRadius: 3.5, focalWeight: 50,
    defaults: (seed) => ({ estilo: 'real', tam: 1.2, botin: 'oro', luz: true, semilla: seed })
  },
  tree: {
    nativeType: 'arbol', levelGround: false, baseRadius: 3.5, focalWeight: 48,
    defaults: (seed) => ({ especie: 'ptt_jacaranda', alto: 0, semilla: seed, variacion: 0.75 })
  },
  forest: {
    nativeType: 'bosque', levelGround: false, isArea: true, focalWeight: 20,
    defaults: (seed) => ({ radio: 34, densidad: 0.62, especie: 'mixto', semilla: seed })
  },
  garden: {
    nativeType: 'plantio', levelGround: false, isArea: true, focalWeight: 40,
    defaults: (seed) => ({ radio: 10, estilo: 'huerto', densidad: 1, semilla: seed })
  },
  flower_meadow: {
    nativeType: 'plantio', levelGround: false, isArea: true, focalWeight: 30,
    defaults: (seed) => ({ radio: 22, estilo: 'pradera_flores', densidad: 1, semilla: seed })
  },
  outcrop: {
    nativeType: 'afloramiento', levelGround: false, baseRadius: 7, focalWeight: 80,
    defaults: (seed) => ({ roca: 'arenisca', forma: 'pared', tam: 2, derrubio: 0.5, semilla: seed })
  },
  structure: {
    nativeType: 'construccion', levelGround: false, baseRadius: 6, focalWeight: 55,
    defaults: (seed) => ({ estructura: 'valla_estacas', largo: 0, acabado: 'fotos', semilla: seed })
  },
  lake: {
    nativeType: 'lago', levelGround: false, isArea: true, aquatic: true, focalWeight: 45,
    defaults: (seed) => ({ radio: 22, profundidad: 4.5, semilla: seed })
  },
  dungeon: {
    nativeType: 'mazmorra', levelGround: true, baseRadius: 7, focalWeight: 90,
    defaults: (seed) => ({ nivel: 10, semilla: seed, salas: 30, pisos: 2, estilo: 'cripta' })
  },
  cave: {
    nativeType: 'cueva', levelGround: false, focalWeight: 88,
    defaults: (seed) => ({ semilla: seed })
  },
  bridge: {
    nativeType: 'puente_colgante', levelGround: false, aquatic: true, focalWeight: 75,
    defaults: (seed) => ({ estilo: 'cuerda', ancho: 3.4, largo: 22, antorchas: true, semilla: seed })
  },
  crystals: {
    nativeType: 'cristal_magico', levelGround: false, focalWeight: 68,
    defaults: (seed) => ({ color: 'mithril', tam: 1.6, cantidad: 9, luz: true, semilla: seed })
  },
  lava_vent: {
    nativeType: 'fumarola_lava', levelGround: false, focalWeight: 70,
    defaults: (seed) => ({ estilo: 'grieta_lava', largo: 12, ancho: 2.8, humo: true, luz: true, semilla: seed })
  },
  wildlife: {
    nativeType: 'fauna', levelGround: false, isFlying: true, focalWeight: 10,
    defaults: (seed) => ({ especie: 'pajaros', cantidad: 14, radio: 28, altura: 18, semilla: seed })
  },
  asset: {
    nativeType: 'asset_cc0', levelGround: false, baseRadius: 2.2, focalWeight: 62,
    defaults: () => ({ source: 'polyhaven', assetId: 'wine_barrel_01', url: '', resolution: '1k', targetHeight: 0, sombras: true, envMapIntensity: 1.0 })
  },
  prop: {
    nativeType: 'asset_cc0', levelGround: false, baseRadius: 2.2, focalWeight: 62,
    defaults: () => ({ source: 'polyhaven', assetId: 'wine_barrel_01', url: '', resolution: '1k', targetHeight: 0, sombras: true, envMapIntensity: 1.0 })
  },
  spawn: {
    nativeType: 'inicio', levelGround: true, baseRadius: 3.5, focalWeight: 15,
    defaults: () => ({ color: '#2ecc71' })
  }
};

// Anclas relativas de zona expresadas como fracción del semieje del mapa (r = tam * 0.5)
// Norte = -Z, Sur = +Z, Este = +X, Oeste = -X
// Mazmorras: nombres en inglés → los de js/mazmorras (también valen los de casa)
const MAZMORRA_EN = {
  estilos: { crypt: 'cripta', mine: 'mina', marble_temple: 'templo', temple: 'templo', prison: 'prision', volcanic: 'volcanica', mossy_ruin: 'ruina_verde' },
  tamanos: { small: 'pequenas', normal: 'normales', large: 'grandes', huge: 'enormes' },
  techos: { low: 'bajos', normal: 'normales', high: 'altos' },
  fuegos: { golden: 'dorado', red: 'rojo', blue: 'azul', green: 'verde', violet: 'violeta' },
  salas: { boss: 'jefe', crypt: 'cripta', columns: 'columnas', chapel: 'capilla', ossuary: 'osario', storeroom: 'almacen', statues: 'estatuas', pit: 'pozo', treasure: 'tesoro', entrance: 'inicio', vestibule: 'vestibulo' },
  materiales: { ashlar: 'sillares', masonry: 'mamposteria', rustic_stone: 'piedra_rustica', medieval_blocks: 'bloques', old_wall: 'muro_viejo', red_brick: 'ladrillo', dark_brick: 'ladrillo_oscuro', marble: 'marmol', checkered_tiles: 'ajedrez', flagstones: 'losas', red_tiles: 'baldosa_roja', cobblestone: 'adoquin', mossy_cobblestone: 'adoquin_musgo', dry_earth: 'tierra', gravel: 'grava', bare_rock: 'roca', mossy_rock: 'roca_musgo', volcanic_rock: 'volcanica', ice: 'hielo', planks: 'tablones' }
};

const ZONE_ANCHORS = {
  center: { fx: 0, fz: 0, prefer: 'flat' },
  central_plain: { fx: 0, fz: 0.04, prefer: 'flat' },
  central_meadow: { fx: 0, fz: 0.04, prefer: 'flat' },
  plaza: { fx: 0, fz: 0, prefer: 'flat' },
  north: { fx: 0, fz: -0.46, prefer: 'high' },
  north_cliff: { fx: 0, fz: -0.44, prefer: 'cliff' },
  north_ridge: { fx: 0, fz: -0.52, prefer: 'high' },
  north_meadow: { fx: 0, fz: -0.32, prefer: 'flat' },
  south: { fx: 0, fz: 0.44, prefer: 'low' },
  south_coast: { fx: 0, fz: 0.46, prefer: 'coast' },
  south_bay: { fx: 0, fz: 0.52, prefer: 'coast' },
  south_meadow: { fx: 0, fz: 0.34, prefer: 'flat' },
  east: { fx: 0.44, fz: 0, prefer: 'flat' },
  east_meadow: { fx: 0.36, fz: 0.06, prefer: 'flat' },
  east_hill: { fx: 0.46, fz: -0.10, prefer: 'high' },
  east_cliff: { fx: 0.48, fz: -0.16, prefer: 'cliff' },
  east_grove: { fx: 0.40, fz: -0.06, prefer: 'flat' },
  west: { fx: -0.44, fz: 0, prefer: 'flat' },
  west_meadow: { fx: -0.36, fz: 0.06, prefer: 'flat' },
  west_grove: { fx: -0.40, fz: -0.06, prefer: 'flat' },
  west_hill: { fx: -0.46, fz: -0.10, prefer: 'high' },
  west_cliff: { fx: -0.48, fz: -0.16, prefer: 'cliff' },
  northeast: { fx: 0.38, fz: -0.38, prefer: 'high' },
  northwest: { fx: -0.38, fz: -0.38, prefer: 'high' },
  southeast: { fx: 0.36, fz: 0.34, prefer: 'flat' },
  southwest: { fx: -0.36, fz: 0.34, prefer: 'flat' }
};

const LEVEL_TYPES_NATIVE = new Set([
  'monolito', 'ruina', 'portal_magico', 'molino', 'puerta_monumental',
  'casa_pueblo', 'hoguera', 'cofre_tesoro', 'inicio', 'faro', 'vidriera'
]);
const AQUATIC_TYPES_NATIVE = new Set(['lago', 'agua', 'puente', 'puente_colgante', 'cascada', 'construccion', 'barca']);
const FLOATING_OK_NATIVE = new Set(['fauna', 'animales', 'camara', 'viento', 'plataforma', 'trampolin', 'anillo']);
const SLOPE_OK_NATIVE = new Set(['cascada', 'cueva', 'arco_roca', 'bosque', 'plantio', 'fauna', 'animales', 'roca', 'arbol', 'camara', 'viento', 'afloramiento', 'construccion', 'barca']);

const UI_HIDE_SELECTORS = [
  '#barra', '#herramientas', '#panel', '#estado', '#modos-transform',
  '#toast', '#ayuda-modo', '#carga', '#joystick', '#botones-altura',
  '#ajustes', '#prueba-hud', '#prueba-tactil', '.comparador-capa',
  '#dlg-ia', '#dlg-cc0'
];

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function round2(n) {
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function normalizeKey(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function parseJsonOrObj(input, label) {
  if (typeof input === 'string') {
    try { return JSON.parse(input); }
    catch (e) { throw new Error(`WorldAPI.${label}: JSON inválido (${e.message})`); }
  }
  if (!input || typeof input !== 'object') {
    throw new Error(`WorldAPI.${label}: se esperaba un objeto o cadena JSON`);
  }
  return input;
}

function resolveBiome(val) {
  if (!val) return null;
  return BIOME_MAP[normalizeKey(val)] || null;
}

function resolveRockStyle(val) {
  if (!val) return null;
  if (typeof val === 'object') {
    const base = val.style ? resolveRockStyle(val.style) : { wall: 'auto', cliff: 'auto' };
    const out = Object.assign({}, base);
    if (val.wall) {
      const m = ROCK_STYLE_MAP[normalizeKey(val.wall)];
      out.wall = m ? m.wall : String(val.wall);
    }
    if (val.cliff) {
      const m = ROCK_STYLE_MAP[normalizeKey(val.cliff)];
      out.cliff = m ? m.cliff : String(val.cliff);
    }
    if (val.density != null) out.density = clamp(Number(val.density), 0, 1);
    if (val.scale != null) out.scale = clamp(Number(val.scale), 0.5, 2.0);
    return out;
  }
  const k = normalizeKey(val);
  return ROCK_STYLE_MAP[k] || { wall: 'auto', cliff: 'auto' };
}

function resolveSkyboxPreset(val) {
  if (!val) return null;
  if (typeof val === 'object') {
    const base = resolveSkyboxPreset(val.id || val.preset || val.mode || 'dynamic_day') || SKYBOX_PRESETS.dynamic_day;
    return Object.assign({}, base, val);
  }
  const k = normalizeKey(val);
  if (SKYBOX_PRESETS[k]) return SKYBOX_PRESETS[k];
  for (const p of Object.values(SKYBOX_PRESETS)) {
    if (Array.isArray(p.aliases) && p.aliases.includes(k)) return p;
  }
  return SKYBOX_PRESETS.dynamic_day;
}

function resolveWeather(val) {
  if (!val) return null;
  return WEATHER_MAP[normalizeKey(val)] || 'despejado';
}

function resolveTimeOfDay(val) {
  if (val == null) return null;
  if (typeof val === 'number' && Number.isFinite(val)) return ((val % 24) + 24) % 24;
  const s = String(val).trim();
  const hhmm = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (hhmm) return clamp(Number(hhmm[1]) + Number(hhmm[2]) / 60, 0, 24);
  const num = Number(s);
  if (Number.isFinite(num)) return ((num % 24) + 24) % 24;
  const mapped = TIME_OF_DAY_MAP[normalizeKey(s)];
  return mapped != null ? mapped : null;
}

function resolvePathType(val) {
  if (!val) return 'tierra';
  return PATH_TYPE_MAP[normalizeKey(val)] || 'tierra';
}

function parseVec3(v) {
  if (!v) return null;
  if (Array.isArray(v) && v.length >= 3) {
    const x = Number(v[0]), y = Number(v[1]), z = Number(v[2]);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) return [x, y, z];
  }
  if (typeof v === 'object') {
    const x = Number(v.x), y = Number(v.y), z = Number(v.z);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) return [x, y, z];
  }
  return null;
}

function parseXZ(v) {
  if (!v) return null;
  if (Array.isArray(v) && v.length >= 2) {
    const x = Number(v[0]), z = Number(v[v.length >= 3 ? 2 : 1]);
    if (Number.isFinite(x) && Number.isFinite(z)) return { x, z };
  }
  if (typeof v === 'object' && v.x != null && v.z != null) {
    const x = Number(v.x), z = Number(v.z);
    if (Number.isFinite(x) && Number.isFinite(z)) return { x, z };
  }
  return null;
}

// Combina campos planos y bloque anidado `atmosphere` con prioridad para lo más específico
function extractAtmosphere(cfg) {
  const flat = cfg && typeof cfg === 'object' ? cfg : {};
  const atm = flat.atmosphere && typeof flat.atmosphere === 'object' ? flat.atmosphere : {};
  const merged = {};
  const keys = [
    'timeOfDay', 'sunAzimuth', 'exposure', 'sunIntensity',
    'ambientLight', 'fogDensity', 'clouds', 'weather', 'weatherIntensity', 'wind', 'color', 'realisticWeather'
  ];
  for (const k of keys) {
    if (atm[k] !== undefined) merged[k] = atm[k];
    else if (flat[k] !== undefined) merged[k] = flat[k];
  }
  return merged;
}

function getSlopeTan(E, esc, x, z) {
  if (typeof E.pendienteEn === 'function') {
    const p = E.pendienteEn(esc, x, z);
    if (Number.isFinite(p)) return p;
  }
  const d = Math.max(1, E.paso(esc));
  const gx = (E.alturaEn(esc, x + d, z) - E.alturaEn(esc, x - d, z)) / (2 * d);
  const gz = (E.alturaEn(esc, x, z + d) - E.alturaEn(esc, x, z - d)) / (2 * d);
  return Math.hypot(gx, gz);
}

function getGradient(E, esc, x, z) {
  const d = Math.max(1.5, E.paso(esc) * 1.2);
  const gx = (E.alturaEn(esc, x + d, z) - E.alturaEn(esc, x - d, z)) / (2 * d);
  const gz = (E.alturaEn(esc, x, z + d) - E.alturaEn(esc, x, z - d)) / (2 * d);
  return { gx, gz, slope: Math.hypot(gx, gz) };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function nextFrame() {
  if (typeof requestAnimationFrame === 'function') {
    return new Promise(resolve => requestAnimationFrame(() => resolve()));
  }
  return sleep(16);
}

// --- Generación de terrenos semánticos ---
// terrain.baseSize: el tamaño que tenía el mapa antes de agrandarlo. Lo que había dentro sale igual (mismas cotas) y la tierra nueva,
// alrededor, sigue el mismo relieve; en los primeros COSER metros se une con el borde de antes.
const COSER = 40;
const baseDe = (cfg, tam) => { const b = Number(cfg && cfg.baseSize); return b >= 128 && b < tam ? b : 0; };
function applyTerrainBase(E, esc, terrainCfg) {
  const t = esc.terreno, b = baseDe(terrainCfg, t.tam);
  relieveBase(E, esc, terrainCfg, b || t.tam);
  if (!b) return;
  const p = t.tam / (t.res - 1), m = t.tam / 2, B = b / 2, nb = Math.round(b / p) + 1;
  const antes = E.crearVacio({ tam: b, res: [65, 129, 257, 385, 513].find(q => q >= nb) || 513, semilla: esc.semilla, bioma: t.bioma });
  relieveBase(E, antes, terrainCfg, b);
  const era = t.alturas.slice(), en = (x, z) => era[Math.round((z + m) / p) * t.res + Math.round((x + m) / p)];
  for (let j = 0; j < t.res; j++) for (let i = 0; i < t.res; i++) {
    const x = -m + i * p, z = -m + j * p, cx = clamp(x, -B, B), cz = clamp(z, -B, B), d = Math.hypot(x - cx, z - cz), k = j * t.res + i;
    if (d < 1e-6) t.alturas[k] = E.alturaEn(antes, x, z);
    else if (d < COSER) { const s = 1 - d / COSER; t.alturas[k] = era[k] + (E.alturaEn(antes, cx, cz) - en(cx, cz)) * s * s * (3 - 2 * s); }
  }
  E.olvidarRango(esc);
}
// terrain.undulation: número (1 = lomas de unos 2 m) o { amount, size, calm: [{ pos, radius }] }
function ondular(E, esc, u, semilla) {
  const o = typeof u === 'object' && u ? u : { amount: u }, fuerza = Number(o.amount ?? (typeof u === 'object' ? 1 : 0));
  if (!(fuerza > 0)) return;
  E.ondularTerreno(esc, { fuerza, tamano: Number(o.size) || undefined, semilla, calma: (Array.isArray(o.calm) ? o.calm : []).map(c => { const q = parseXZ(c.pos || c); return q && { x: q.x, z: q.z, r: Number(c.radius) || 20 }; }).filter(Boolean) });
}
// tam: el lado con el que se calcula el relieve (normalmente, el del mapa)
function relieveBase(E, esc, terrainCfg, tam) {
  const t = esc.terreno;
  const half = tam * 0.5;
  const cfg = terrainCfg && typeof terrainCfg === 'object' ? terrainCfg : {};
  const seed = Number.isFinite(Number(cfg.seed)) ? Math.max(1, Math.floor(Number(cfg.seed))) : 42;
  const rawType = normalizeKey(cfg.preset || cfg.type || 'valley_cliff');
  const reliefScale = clamp(Number(cfg.reliefScale ?? 1.0) || 1.0, 0.3, 2.0);
  const scale = Number.isFinite(Number(cfg.scale)) ? Number(cfg.scale) : Math.max(90, tam * 0.58);
  const baseAmp = clamp(tam * 0.14, 24, 64) * reliefScale;
  const amp = Number.isFinite(Number(cfg.height ?? cfg.amplitude))
    ? clamp(Number(cfg.height ?? cfg.amplitude), 4, 160)
    : clamp(baseAmp, 8, 150);

  const nativeTypes = new Set((E.TIPOS_TERRENO || []).map(x => x[0]));

  if (rawType === 'valley_cliff' || rawType === 'valley' || rawType === 'valle') {
    E.generarTerreno(esc, {
      tipo: 'valle',
      semilla: seed,
      escala: scale,
      amplitud: amp,
      octavas: 5,
      nivelBase: 3.5,
      riscos: 0.42
    });
    const plainR = tam * 0.22;
    const hCenter = Math.max(3.5, E.alturaEn(esc, 0, 0));
    E.allanarArea(esc, 0, tam * 0.04, plainR, hCenter, tam * 0.14);
    // Acantilado escénico al norte y hombros laterales
    const cliffH = amp * (rawType === 'valley_cliff' ? 0.78 : 0.55);
    E.esculpir(esc, { modo: 'meseta', x: 0, z: -half * 0.62, radio: tam * 0.36, objetivo: hCenter, alto: cliffH, fuerza: 0.85, talud: 0.24, irregular: 0.12, semilla: seed });
    E.esculpir(esc, { modo: 'ruido', x: 0, z: -half * 0.58, radio: tam * 0.34, fuerza: Math.min(5.0, cliffH * 0.15) });
    E.esculpir(esc, { modo: 'subir', x: -half * 0.52, z: -half * 0.42, radio: tam * 0.28, fuerza: amp * 0.36 });
    E.esculpir(esc, { modo: 'subir', x: half * 0.52, z: -half * 0.42, radio: tam * 0.28, fuerza: amp * 0.36 });
    t.agua.activa = false;
  } else if (rawType === 'cove' || rawType === 'cliff_cove' || rawType === 'acantilados') {
    E.generarTerreno(esc, {
      tipo: 'colinas',
      semilla: seed,
      escala: scale * 0.9,
      amplitud: amp * 0.65,
      octavas: 5,
      nivelBase: 6,
      riscos: 0.65
    });
    const r = t.res;
    const h = t.alturas;
    const p = E.paso(esc);
    const N = E.crearRuido(seed * 17 + 13);
    for (let j = 0; j < r; j++) {
      const z = -half + j * p;
      const nz = z / half;
      for (let i = 0; i < r; i++) {
        const x = -half + i * p;
        const nx = x / half;
        const k = j * r + i;
        const detail = N.fbm(x / (tam * 0.22), z / (tam * 0.22), 4) * (amp * 0.18);
        const dBay = Math.hypot(nx / 0.62, (nz - 0.68) / 0.55);
        const bay = clamp(1 - dBay, 0, 1);
        const northWall = clamp((-nz - 0.12) / 0.42, 0, 1);
        const sideWall = clamp((Math.abs(nx) - 0.44) / 0.36, 0, 1) * clamp((0.55 - nz) / 0.85, 0, 1);
        const wall = Math.max(northWall * northWall * (3 - 2 * northWall), sideWall * 0.82);
        const coveFloor = 3.2 + detail * 0.35;
        let elev = coveFloor + wall * (amp * 0.95) + detail * (0.4 + wall * 0.8);
        elev -= bay * bay * (amp * 0.48 + 7.5);
        h[k] = elev;
      }
    }
    E.allanarArea(esc, 0, half * 0.08, tam * 0.14, 3.8, tam * 0.10);
    t.agua.activa = true;
    t.agua.nivel = 0;
  } else if (rawType === 'island' || rawType === 'isla') {
    E.generarTerreno(esc, {
      tipo: 'isla',
      semilla: seed,
      escala: scale * 0.9,
      amplitud: amp * 0.95,
      octavas: 5,
      nivelBase: 1.5,
      riscos: 0.48
    });
    const centerH = clamp(E.alturaEn(esc, 0, 0), 5.5, Math.max(8, amp * 0.45));
    E.allanarArea(esc, 0, 0, tam * 0.14, centerH, tam * 0.11);
    t.agua.activa = true;
    t.agua.nivel = 0;
  } else if (rawType === 'archipelago' || rawType === 'archipielago') {
    E.generarTerreno(esc, {
      tipo: 'archipielago',
      semilla: seed,
      escala: scale * 0.85,
      amplitud: amp * 0.95,
      octavas: 5,
      nivelBase: 1.5,
      riscos: 0.45
    });
    const centerH = Math.max(6.5, E.alturaEn(esc, 0, 0));
    E.esculpir(esc, { modo: 'subir', x: 0, z: 0, radio: tam * 0.28, fuerza: Math.max(8, 11 - E.alturaEn(esc, 0, 0)) });
    E.allanarArea(esc, 0, 0, tam * 0.13, Math.max(5.5, Math.min(centerH, 10)), tam * 0.10);
    t.agua.activa = true;
    t.agua.nivel = 0;
  } else if (rawType === 'highlands' || rawType === 'mountains' || rawType === 'montanas') {
    E.generarTerreno(esc, {
      tipo: 'montanas',
      semilla: seed,
      escala: scale,
      amplitud: amp * 1.2,
      octavas: 6,
      nivelBase: 6,
      riscos: 0.72
    });
    const midH = clamp(E.alturaEn(esc, 0, 0), 8, amp * 0.7);
    E.allanarArea(esc, 0, 0, tam * 0.14, midH, tam * 0.14);
    t.agua.activa = false;
  } else if (rawType === 'plains' || rawType === 'llanura' || rawType === 'plano') {
    E.generarTerreno(esc, {
      tipo: 'colinas',
      semilla: seed,
      escala: scale * 1.25,
      amplitud: Math.max(5, amp * 0.28),
      octavas: 4,
      nivelBase: 3.0,
      riscos: 0.08
    });
    const h0 = Math.max(2.8, E.alturaEn(esc, 0, 0));
    E.allanarArea(esc, 0, 0, tam * 0.24, h0, tam * 0.18);
    t.agua.activa = false;
  } else if (nativeTypes.has(rawType)) {
    E.generarTerreno(esc, {
      tipo: rawType,
      semilla: seed,
      escala: scale,
      amplitud: amp,
      octavas: 5,
      nivelBase: rawType === 'isla' ? 1 : 4,
      riscos: 0.45
    });
    if (rawType === 'isla' || rawType === 'archipielago' || rawType === 'acantilados') {
      t.agua.activa = true;
      t.agua.nivel = 0;
    }
  } else {
    E.generarTerreno(esc, {
      tipo: 'colinas',
      semilla: seed,
      escala: scale,
      amplitud: amp,
      octavas: 5,
      nivelBase: 4,
      riscos: 0.35
    });
  }

  E.olvidarRango(esc);
}

// Rampa recta de anchura `width` entre A y B con hombros suavizados; alturas de extremos muestreadas si no se dan.
function applyRamp(E, esc, ax, az, bx, bz, width, hA, hB) {
  const t = esc.terreno, r = t.res, h = t.alturas, p = t.tam / (r - 1), m = t.tam / 2;
  const ha = Number.isFinite(hA) ? hA : E.alturaEn(esc, ax, az);
  const hb = Number.isFinite(hB) ? hB : E.alturaEn(esc, bx, bz);
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  if (L2 < 1) return;
  const shoulder = width * 0.9;
  const reach = width * 0.5 + shoulder;
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach + m) / p)), i1 = Math.min(r - 1, Math.ceil((Math.max(ax, bx) + reach + m) / p));
  const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach + m) / p)), j1 = Math.min(r - 1, Math.ceil((Math.max(az, bz) + reach + m) / p));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -m + i * p, z = -m + j * p;
    const u = ((x - ax) * dx + (z - az) * dz) / L2;
    if (u < -0.08 || u > 1.08) continue;
    const uc = clamp(u, 0, 1);
    const d = Math.hypot(x - (ax + dx * uc), z - (az + dz * uc));
    if (d > reach) continue;
    let w = d <= width * 0.5 ? 1 : 1 - (d - width * 0.5) / shoulder;
    w = w * w * (3 - 2 * w);
    if (u < 0) w *= 1 + u / 0.08; else if (u > 1) w *= 1 - (u - 1) / 0.08;
    const k = j * r + i;
    h[k] = h[k] + ((ha + (hb - ha) * uc) - h[k]) * clamp(w, 0, 1);
  }
}

function applyTerrainZones(E, esc, zones, avisos, nivelAgua) {
  if (!Array.isArray(zones) || !zones.length) return;
  const tam = esc.terreno.tam;
  const half = tam * 0.5;

  for (const raw of zones) {
    if (!raw) continue;
    const zCfg = typeof raw === 'string' ? { zone: raw } : raw;
    if (modoTrazo(zCfg)) { // crestas, valles, costas y mapas de alturas (js/world-composicion.js)
      const aviso = aplicarTrazo(E, esc, zCfg, Number.isFinite(nivelAgua) ? nivelAgua : (esc.terreno.agua.nivel || 0));
      if (aviso && avisos) avisos.push(aviso);
      E.olvidarRango(esc);
      continue;
    }
    const zoneKey = normalizeKey(zCfg.zone || zCfg.area || zCfg.id || '');
    const anchor = ZONE_ANCHORS[zoneKey] || null;

    let x = 0, z = 0;
    const explicit = parseXZ(zCfg.pos || (zCfg.x != null && zCfg.z != null ? { x: zCfg.x, z: zCfg.z } : null));
    if (explicit) {
      x = zCfg.normalized ? explicit.x * half : explicit.x;
      z = zCfg.normalized ? explicit.z * half : explicit.z;
    } else if (anchor) {
      x = anchor.fx * half;
      z = anchor.fz * half;
    }

    let radius = Number(zCfg.radius);
    if (!Number.isFinite(radius) || radius <= 0) radius = tam * 0.22;
    else if (radius <= 1.2) radius = radius * half;
    radius = clamp(radius, 8, tam * 0.65);

    let mode = normalizeKey(zCfg.mode || zCfg.type || '');
    if (!mode) {
      if (zoneKey.includes('cliff') || zoneKey.includes('ridge') || zoneKey.includes('hill')) mode = 'cliff';
      else if (zoneKey.includes('plain') || zoneKey.includes('meadow') || zoneKey === 'center' || zoneKey === 'plaza') mode = 'flatten';
      else if (zoneKey.includes('bay') || zoneKey.includes('coast') || zoneKey.includes('basin') || zoneKey.includes('canyon')) mode = 'lower';
      else if (Number(zCfg.delta) < 0) mode = 'lower';
      else mode = 'raise';
    }

    const delta = Number.isFinite(Number(zCfg.delta ?? zCfg.height)) ? Number(zCfg.delta ?? zCfg.height) : 18;
    const currentH = E.alturaEn(esc, x, z);

    // Talud natural configurable (fracción del radio). Evita los bordes verticales tipo «tarta».
    const talud = Number.isFinite(Number(zCfg.talud ?? zCfg.slopeWidth)) ? clamp(Number(zCfg.talud ?? zCfg.slopeWidth), 0.05, 0.6) : null;
    const irregular = Number.isFinite(Number(zCfg.irregular)) ? clamp(Number(zCfg.irregular), 0, 0.25) : 0.1;
    const semZona = Math.floor(Math.abs(x * 13.1 + z * 7.7)) + 3;

    if (mode === 'ramp' || mode === 'rampa') {
      // Rampa transitable entre (x,z) y (toX,toZ): interpola la altura de los extremos con pendiente constante
      const to = parseXZ(zCfg.to || (zCfg.toX != null && zCfg.toZ != null ? { x: zCfg.toX, z: zCfg.toZ } : null));
      if (to) {
        const tx = zCfg.normalized ? to.x * half : to.x, tz = zCfg.normalized ? to.z * half : to.z;
        const width = clamp(Number(zCfg.width) || 10, 3, 60);
        applyRamp(E, esc, x, z, tx, tz, width, Number(zCfg.fromHeight), Number(zCfg.toHeight));
      }
      continue;
    }

    if (mode === 'flatten' || mode === 'plain' || mode === 'meadow' || mode === 'aplanar' || mode === 'nivel') {
      const target = Number.isFinite(Number(zCfg.targetHeight ?? zCfg.elevation))
        ? Number(zCfg.targetHeight ?? zCfg.elevation)
        : Math.max(esc.terreno.agua.activa ? esc.terreno.agua.nivel + 2.5 : -Infinity, currentH);
      E.allanarArea(esc, x, z, radius * 0.72, target, radius * 0.42);
    } else if (mode === 'plateau' || mode === 'meseta' || mode === 'cliff') {
      const alto = Math.abs(delta || 20);
      if (mode === 'cliff') {
        E.esculpir(esc, { modo: 'meseta', x, z, radio: radius, objetivo: currentH, alto, fuerza: 0.85, talud: talud ?? 0.18, irregular, semilla: semZona });
        E.esculpir(esc, { modo: 'ruido', x, z, radio: radius * 0.9, fuerza: Math.min(4.5, alto * 0.16) });
      } else {
        E.esculpir(esc, { modo: 'meseta', x, z, radio: radius, objetivo: currentH, alto, fuerza: 0.9, talud: talud ?? 0.32, irregular, semilla: semZona });
      }
    } else if (mode === 'lower' || mode === 'basin' || mode === 'bay' || mode === 'bajar') {
      E.esculpir(esc, { modo: 'bajar', x, z, radio: radius, fuerza: Math.abs(delta || 14) });
    } else if (mode === 'canyon' || mode === 'canon') {
      E.esculpir(esc, { modo: 'canon', x, z, radio: radius, objetivo: currentH, alto: Math.abs(delta || 16), fuerza: 0.9 });
    } else if (mode === 'smooth' || mode === 'suavizar') {
      E.esculpir(esc, { modo: 'suavizar', x, z, radio: radius, fuerza: clamp(Number(zCfg.strength) || 0.8, 0.1, 1) });
    } else if (mode === 'terrace' || mode === 'terrazas') {
      E.esculpir(esc, { modo: 'terrazas', x, z, radio: radius, escalon: Number(zCfg.step) || 6, fuerza: 0.8 });
    } else {
      E.esculpir(esc, { modo: 'subir', x, z, radio: radius, fuerza: Math.abs(delta || 16) });
    }
  }
  E.olvidarRango(esc);
}

// --- Resolución inteligente de posición para POIs ---
function estimatePoiRadius(E, nativeType, props, scale) {
  const dummy = { tipo: nativeType, props: props || {}, escala: scale || 1 };
  const r = typeof E.radioElemento === 'function' ? E.radioElemento(dummy) : 6;
  return Math.max(3, Number.isFinite(r) ? r : 6);
}

function searchBestZoneSpot(E, esc, anchorX, anchorZ, searchR, prefer, isAquatic, margin, rng) {
  const half = esc.terreno.tam * 0.5 - margin;
  const waterActive = !!(esc.terreno.agua && esc.terreno.agua.activa);
  const waterLvl = waterActive ? esc.terreno.agua.nivel : -1e6;

  let best = { x: clamp(anchorX, -half, half), z: clamp(anchorZ, -half, half), score: -Infinity };
  const samples = prefer === 'cliff' ? 44 : 28;

  for (let s = 0; s < samples; s++) {
    const frac = s === 0 ? 0 : Math.sqrt(s / samples);
    const ang = s * 2.3999632 + (rng ? rng() * 0.25 : 0);
    const cx = clamp(anchorX + Math.cos(ang) * searchR * frac, -half, half);
    const cz = clamp(anchorZ + Math.sin(ang) * searchR * frac, -half, half);
    const h = E.alturaEn(esc, cx, cz);
    const slope = getSlopeTan(E, esc, cx, cz);
    const dry = !waterActive || h >= waterLvl + (prefer === 'coast' ? 0.6 : 1.5);

    let score = -frac * 8;
    if (!isAquatic && !dry) score -= 220 + (waterLvl + 1.5 - h) * 20;

    if (prefer === 'cliff') {
      const grad = getGradient(E, esc, cx, cz);
      const toCenterLen = Math.hypot(-cx, -cz) || 1;
      const downhillToCenter = (-grad.gx * (-cx / toCenterLen) + -grad.gz * (-cz / toCenterLen));
      score += h * 1.4 + Math.min(slope, 2.0) * 28 + downhillToCenter * 18;
    } else if (prefer === 'high') {
      score += h * 1.15 - Math.max(0, slope - 0.55) * 30;
    } else if (prefer === 'offshore' && waterActive) { // en el mar, con unos 4 m de fondo
      score += 24 - Math.abs(h - (waterLvl - 4)) * 5.5 - slope * 10;
    } else if (prefer === 'coast') {
      const distWater = Math.abs(h - (waterActive ? waterLvl + 2.2 : 3.0));
      score += 24 - distWater * 5.5 - slope * 18;
    } else if (prefer === 'low') {
      score += -h * 0.5 - slope * 22;
    } else {
      score += -slope * 42 - Math.abs(h - 6) * 0.25;
    }

    if (score > best.score) best = { x: cx, z: cz, score };
  }
  return best;
}

function deconflictPosition(E, esc, x, z, radius, placedSolids, isArea, isAquatic, margin) {
  const half = esc.terreno.tam * 0.5 - margin;
  const waterActive = !!(esc.terreno.agua && esc.terreno.agua.activa);
  const waterLvl = waterActive ? esc.terreno.agua.nivel : -1e6;

  const isValid = (cx, cz) => {
    if (Math.abs(cx) > half || Math.abs(cz) > half) return false;
    if (!isAquatic && waterActive && E.alturaEn(esc, cx, cz) < waterLvl + 0.8) return false;
    if (isArea) return true;
    for (const o of placedSolids) {
      // Garantiza al menos 3.5 m libres entre bordes además de los radios propios
      const minDist = Math.max(5.5, radius + o.radius + 3.5);
      if (Math.hypot(cx - o.x, cz - o.z) < minDist) return false;
    }
    return true;
  };

  const bx = clamp(x, -half, half);
  const bz = clamp(z, -half, half);
  if (isValid(bx, bz)) return { x: bx, z: bz, nudged: false };

  for (let step = 1; step <= 72; step++) {
    const dist = 4 + step * 2.8;
    const ang = step * 2.3999632;
    const cx = clamp(x + Math.cos(ang) * dist, -half, half);
    const cz = clamp(z + Math.sin(ang) * dist, -half, half);
    if (isValid(cx, cz)) return { x: cx, z: cz, nudged: true };
  }
  return { x: bx, z: bz, nudged: false };
}

// Una clave que no existe se ignora, pero se dice: si no, la IA cree que la ha aplicado
const CLAVES_ATM = ['timeOfDay', 'sunAzimuth', 'exposure', 'sunIntensity', 'ambientLight', 'fogDensity', 'clouds', 'weather', 'weatherIntensity', 'wind', 'color', 'realisticWeather'];
const CLAVES_RAIZ = new Set([...CLAVES_ATM, 'name', 'size', 'res', 'seed', 'biome', 'skyboxPreset', 'skyboxStyle', 'water', 'waterActive', 'waterLevel', 'rockStyle', 'atmosphere', 'terrain', 'terrainZones', 'pois', 'addPois', 'updatePois', 'removePois',
  'paths', 'addPaths', 'updatePaths', 'replacePaths', 'place', 'sets', 'grassDensity', 'grassHeight', 'wildPlants', 'groundDetail', 'shrubs', 'wildlife', 'mapEdge', 'edgeTrees', 'paint', 'cameras', 'version', 'description']);
function clavesDesconocidas(bp) {
  const l = Object.keys(bp).filter(k => k[0] !== '_' && k[0] !== '$' && !CLAVES_RAIZ.has(k)), a = bp.atmosphere && typeof bp.atmosphere === 'object' ? Object.keys(bp.atmosphere).filter(k => !CLAVES_ATM.includes(k)).map(k => 'atmosphere.' + k) : [];
  return l.concat(a).map(k => `"${k}" no existe en el Blueprint y se ha ignorado (ver getBlueprintSchema).`);
}

function resolvePoiSpec(E, rawType, poi) {
  const key = normalizeKey(rawType);
  // Animales: la especie decide si es una manada (`animales`) o fauna ambiental (`fauna`)
  const nativo = E.TIPOS && E.TIPOS[rawType], animal = E.ANIMALES && !(nativo && rawType !== 'animales' && rawType !== 'fauna') ? animalDePoi(E, Object.assign({}, poi, { type: rawType }), !!POI_SPECS[key] && key !== 'wildlife') : null;
  if (animal) {
    if (animal.error) return { error: animal.error };
    return { semanticType: 'wildlife', nativeType: animal.tipo, levelGround: false, isArea: animal.tipo === 'animales', isFlying: animal.tipo === 'fauna', focalWeight: 10, especie: animal.especie, defaults: seed => Object.assign({}, animal.props, { semilla: seed }) };
  }
  if (POI_SPECS[key]) return Object.assign({ semanticType: key }, POI_SPECS[key], key !== 'outcrop' ? null : esForma(poi, 'farallon') ? { aquatic: true, prefer: 'offshore' } : esForma(poi, 'calzada') ? { aquatic: true, prefer: 'coast' } : null); // van en el mar o en su orilla
  if (E.TIPOS && E.TIPOS[rawType]) {
    const def = E.TIPOS[rawType];
    return {
      semanticType: key,
      nativeType: rawType,
      levelGround: LEVEL_TYPES_NATIVE.has(rawType),
      isArea: def.forma === 'area',
      isVillage: rawType === 'pueblo',
      aquatic: AQUATIC_TYPES_NATIVE.has(rawType),
      isFlying: FLOATING_OK_NATIVE.has(rawType),
      focalWeight: def.forma === 'area' ? 30 : 70,
      defaults: () => ({})
    };
  }
  return null;
}

// Props de un village_cluster en el Blueprint → cfg del pueblo
const PUEBLO_EN = {
  style: { andalusian: 'andaluz', fantasy: 'l2_fantasy', medieval: 'european', rural: 'frontier', commercial: 'trade' },
  layout: { organic: 'villa', living: 'villa', blocks: 'manzanas', rows: 'adosadas', classic: 'clasico' },
  form: { hamlet: 'aldea', main_street: 'calle_mayor', rings: 'anillos', hillside: 'ladera', fortress: 'fortaleza' },
  houses: { varied: 'variada', half_timbered: 'casa_entramado', log_cabin: 'cabana', wooden: 'madera', stone: 'original', mixed: 'mixta', models: 'glb' },
  paving: { style: 'atlas', cobblestone: 't01', square_tiles: 't02', gravel: 't03', rocky: 't04', mossy: 't05', rustic: 't06', dusty: 't07', ancient: 't08', flagstone: 't09', broken: 't10' },
  houseVariety: { high: 'alta', free: 'libre', aligned: 'alineada' },
  plaza: { round: 'redonda', arcaded: 'soportales', triangular: 'triangular', stepped: 'escalones' },
  wallStyle: { classic: 'clasica', auto: 'auto', ashlar: 'sillares', rubble: 'mamposteria', rammed_earth: 'tapial', palisade: 'empalizada', marble: 'marmol', cyclopean: 'ciclopea', brick: 'ladrillo' },
  castle: { none: 'ninguno', tower: 'torre', castle: 'castillo' },
  stream: { none: 'ninguno', brook: 'arroyo', canal: 'canal' },
  church: { classic: 'clasica', auto: 'auto', romanesque: 'romanica', gothic: 'gotica', domed: 'cupula', hermitage: 'espadana', stave: 'madera' },
  avenue: { none: 'ninguno', trees: 'alameda', hedges: 'setos', flowers: 'flores' }
};
// Lo que se admite en cada opción cerrada: otro valor se ignora y queda el de por defecto
export const PUEBLO_VALE = { layout: ['villa', 'manzanas', 'adosadas', 'clasico'], form: ['auto', 'aldea', 'calle_mayor', 'radial', 'anillos', 'ladera', 'fortaleza'], houses: Object.values(PUEBLO_EN.houses).concat('andaluza'), paving: Object.values(PUEBLO_EN.paving).concat('auto'), houseVariety: Object.values(PUEBLO_EN.houseVariety), plaza: PLAZAS, wallStyle: MURALLAS, castle: CASTILLOS, stream: ARROYOS, church: IGLESIAS, avenue: PASEOS };
export const PUEBLO_RANGO = { houseDensity: [0, 100], treeDensity: [0, 100], maxFloors: [1, 3], roadWidth: [5, 10], buildings: [0, 10], curve: [0, 14], turn: [-360, 360] };
export const PUEBLO_CLAVES = {
  style: 'style', size: 'size', seed: 'seed', layout: 'trazado', form: 'forma', houses: 'casas', walls: 'hasWalls', gardens: 'hasGardens', lamps: 'hasLamps',
  people: 'vida', festive: 'fiesta', houseDensity: 'houseDensity', treeDensity: 'treeDensity', maxFloors: 'maxFloors', roadWidth: 'roadWidth',
  fences: 'hasFences', furniture: 'hasProps', stalls: 'puestos', magic: 'hasMagic', buildings: 'specialCount', curve: 'curve', paving: 'streetTexture', houseVariety: 'casaVar', turn: 'rotation',
  plaza: 'plaza', wallStyle: 'muralla', moat: 'foso', castle: 'castillo', stream: 'arroyo', church: 'iglesia', avenue: 'paseo', richSides: 'costados'
};
function cfgDePueblo(props) {
  const cfg = Object.assign({}, props.cfg);
  for (const [k, n] of Object.entries(PUEBLO_CLAVES)) {
    if (props[k] == null) continue;
    let v = PUEBLO_EN[k] && PUEBLO_EN[k][props[k]] || props[k];
    if (PUEBLO_VALE[k] && !PUEBLO_VALE[k].includes(v)) continue;
    if (PUEBLO_RANGO[k]) { v = Number(v); if (!Number.isFinite(v)) continue; v = clamp(v, ...PUEBLO_RANGO[k]); if (k === 'maxFloors' || k === 'buildings') v = Math.round(v); }
    cfg[n] = n === 'size' ? clamp(Math.round(Number(v)) || 3, 2, 5) : v;
  }
  if (cfg.style === 'andaluz' && !cfg.casas) cfg.casas = 'andaluza';
  return Object.keys(cfg).length ? cfg : null;
}

let _ENucleo = null; // núcleo del escenario (catálogos como CONSTRUCCIONES), fijado por crearWorldAPI
function translatePoiProps(semanticType, userProps, baseProps) {
  const out = Object.assign({}, baseProps);
  if (!userProps || typeof userProps !== 'object') return out;
  if (semanticType === 'village_cluster' || semanticType === 'pueblo') {
    const cfg = cfgDePueblo(userProps);
    userProps = Object.assign({}, userProps);
    for (const k in PUEBLO_CLAVES) delete userProps[k];
    if (cfg) userProps.cfg = Object.assign({}, baseProps && baseProps.cfg, cfg); // en un patch, lo que no se nombra se queda como estaba
  }
  for (const [k, v] of Object.entries(userProps)) {
    const mapped = ALIAS[k] || k;
    out[mapped] = v;
  }
  // Normaliza propiedades para props CC0 (type: "asset" / nativeType: "asset_cc0")
  if (semanticType === 'asset' || semanticType === 'prop' || semanticType === 'asset_cc0') {
    if (userProps.polyHavenId && !userProps.assetId) {
      out.assetId = String(userProps.polyHavenId).trim();
      out.source = 'polyhaven';
    } else if (out.polyHavenId && !out.assetId) {
      out.assetId = String(out.polyHavenId).trim();
    }
    const reg = out.assetId ? assetRegistry.getAsset(out.assetId) : null;
    if (reg) {
      if (!userProps.source) out.source = reg.source;
      if (!out.url && reg.url) out.url = reg.url;
      if (!out.resolution && reg.resolution) out.resolution = reg.resolution;
      if ((userProps.targetHeight == null || Number(userProps.targetHeight) <= 0) && reg.targetHeight > 0 && (!out.targetHeight || Number(out.targetHeight) <= 0)) {
        out.targetHeight = reg.targetHeight;
      }
      if (reg.polyHavenId && out.source === 'polyhaven') out.assetId = reg.polyHavenId;
    } else if (userProps.url && !userProps.source && !userProps.polyHavenId) {
      out.source = 'local';
      if (!userProps.assetId) out.assetId = String(userProps.url).trim();
    } else if (userProps.polyHavenId) {
      out.source = 'polyhaven';
      out.assetId = String(userProps.polyHavenId).trim();
    }
    if (!out.source) out.source = 'polyhaven';
    if (!out.resolution) out.resolution = '1k';
    if (out.targetHeight != null) out.targetHeight = Math.max(0, Number(out.targetHeight) || 0);
  }
  // Bosques: el Blueprint usa density 0–1 (fracción) pero el motor espera «árboles cada 1000 m²» (0.2–40).
  // Valores <= 1.5 se interpretan como fracción y se traducen a 2–14 árboles/1000 m²; valores mayores, literales.
  if (semanticType === 'forest' && out.densidad != null && Number.isFinite(Number(out.densidad))) {
    const dv = Number(out.densidad);
    out.densidad = dv <= 1.5 ? round2(2 + clamp(dv, 0, 1) * 12) : clamp(dv, 0.2, 40);
  }
  // Normaliza estilos semánticos de arco/cascada/tótem/fuente
  if (semanticType === 'fountain' && !out.estilo) out.estilo = 'fuente_antigua';
  if (semanticType === 'stone_arch' && typeof out.estilo === 'string') {
    const st = normalizeKey(out.estilo);
    if (st === 'mossy' || st === 'musgo') { out.musgo = true; out.piedra = 'musgo'; }
    else if (st === 'tall' || st === 'monumental') { out.vano = Math.max(out.vano || 16, 22); out.alto = Math.max(out.alto || 10.5, 15); }
    else if (st === 'ruined' || st === 'slate' || st === 'dark') { out.piedra = 'oscura'; }
    else if (st === 'sandstone' || st === 'desert') { out.piedra = 'ocre'; out.musgo = false; }
  }
  if (semanticType === 'waterfall' && typeof out.estilo === 'string') {
    const st = normalizeKey(out.estilo);
    if (st === 'tall' || st === 'epic' || st === 'grand') { out.alto = Math.max(out.alto || 16, 24); out.ancho = Math.max(out.ancho || 8, 11); out.caudal = 1.4; }
    else if (st === 'gentle' || st === 'cascade') { out.ancho = 6; out.caudal = 0.85; }
    else if (st === 'wide' || st === 'curtain') { out.ancho = 14; out.caudal = 1.3; }
  }
  // Afloramientos GeoloJS: roca y forma en inglés (style = roca, form = forma)
  if (semanticType === 'outcrop' || semanticType === 'afloramiento') {
    const rocas = { basalt: 'basalto', basalto: 'basalto', sandstone: 'arenisca', limestone: 'caliza', granite: 'granito', gohrisch: 'gohrisch', arenisca: 'arenisca', caliza: 'caliza', granito: 'granito' };
    const formas = FORMAS_ROCA;
    for (const k of ['estilo', 'roca', 'rock']) if (typeof out[k] === 'string' && rocas[normalizeKey(out[k])]) { out.roca = rocas[normalizeKey(out[k])]; if (k !== 'roca') delete out[k]; }
    for (const k of ['form', 'forma']) if (typeof out[k] === 'string' && formas[normalizeKey(out[k])]) { out.forma = formas[normalizeKey(out[k])]; if (k !== 'forma') delete out[k]; }
    if (out.escombros != null) { out.derrubio = Number(out.escombros); delete out.escombros; }
    if (out.sink != null) { out.hundir = Number(out.sink); delete out.sink; }
  }
  // Mazmorras: rooms, floors, seed, plan → salas, pisos, semilla, plano (js/mazmorras/)
  if (semanticType === 'dungeon' || semanticType === 'mazmorra') {
    for (const [en, es] of [['rooms', 'salas'], ['floors', 'pisos'], ['seed', 'semilla'], ['level', 'nivel'], ['plan', 'plano']]) if (out[en] != null) { out[es] = en === 'plan' ? out[en] : Number(out[en]); delete out[en]; }
    for (const [en, es] of [['roomSize', 'tamano'], ['ceilingHeight', 'techos'], ['cathedrals', 'catedrales'], ['cathedral', 'catedrales'], ['style', 'estilo'], ['wall', 'paredSala'], ['floor', 'sueloSala'], ['ceiling', 'techoSala'], ['corridorWall', 'paredPasillo'], ['corridorFloor', 'sueloPasillo'], ['corridorCeiling', 'techoPasillo'], ['fire', 'fuego']]) if (out[en] != null) { out[es] = out[en]; delete out[en]; }
    if (out.roomTypes && typeof out.roomTypes === 'object') { // medidas de una clase de sala: { boss: { width, length, height, weight } }
      out.medidas = {}; for (const [k, m] of Object.entries(out.roomTypes)) { const q = {}; for (const [a, b] of [['width', 'w'], ['length', 'd'], ['height', 'alto'], ['weight', 'peso']]) if (m && m[a] != null) q[b] = m[a]; out.medidas[MAZMORRA_EN.salas[normalizeKey(k)] || normalizeKey(k)] = q; } delete out.roomTypes;
    }
    const L = (_ENucleo && _ENucleo.MAZMORRA) || (typeof window !== 'undefined' && window.Escenario && window.Escenario.MAZMORRA) || null;
    const elegir = (k, lista, en, otro) => { if (out[k] == null || out[k] === '' || typeof out[k] === 'number') return; const v = normalizeKey(String(out[k])), id = en[v] || v; out[k] = !L || L[lista].some(o => o[0] === id) ? id : otro; };
    elegir('estilo', 'estilos', MAZMORRA_EN.estilos, 'cripta'); elegir('tamano', 'tamanos', MAZMORRA_EN.tamanos, 'normales'); elegir('techos', 'techos', MAZMORRA_EN.techos, 'normales'); elegir('fuego', 'fuegos', MAZMORRA_EN.fuegos, '');
    for (const k of ['paredSala', 'sueloSala', 'techoSala', 'paredPasillo', 'sueloPasillo', 'techoPasillo']) elegir(k, 'materiales', MAZMORRA_EN.materiales, '');
    if (out.catedrales != null) out.catedrales = out.catedrales === true ? 1 : Math.max(0, Math.min(3, Math.round(Number(out.catedrales) || 0)));
  }
  // Construcciones KonstruktJS: kind (id de KonstruktJS o del catálogo) → estructura; curve → curva; finish → acabado
  if (semanticType === 'structure' || semanticType === 'construccion') {
    const C = (_ENucleo && _ENucleo.CONSTRUCCIONES) || (typeof window !== 'undefined' && window.Escenario && window.Escenario.CONSTRUCCIONES) || null;
    for (const k of ['kind', 'structure', 'estilo', 'estructura']) {
      if (typeof out[k] !== 'string') continue;
      const id = C ? C.porKind(out[k]) : out[k];
      if (id) { out.estructura = id; if (k !== 'estructura') delete out[k]; break; }
    }
    if (out.curve != null) { out.curva = Number(out.curve); delete out.curve; }
    if (out.finish != null) { const f = normalizeKey(out.finish); out.acabado = (f === 'procedural' || f === 'konstrukt') ? 'procedural' : 'fotos'; delete out.finish; }
  }
  // Plantíos WeedsJS: estilos en inglés → estilos del editor
  if ((semanticType === 'garden' || semanticType === 'flower_meadow' || semanticType === 'plantio') && typeof out.estilo === 'string') {
    const st = normalizeKey(out.estilo);
    const mapa = {
      vegetable: 'huerto', vegetables: 'huerto', kitchen: 'huerto', huerto: 'huerto',
      cottage: 'jardin', flowers: 'jardin', flower_bed: 'jardin', jardin: 'jardin',
      wildflowers: 'pradera_flores', meadow: 'pradera_flores', pradera_flores: 'pradera_flores',
      sunflowers: 'girasoles', sunflower: 'girasoles', girasoles: 'girasoles',
      ferns: 'helechal', fern: 'helechal', helechal: 'helechal',
      spring_wood: 'sotobosque_primavera', woodland: 'sotobosque_primavera', sotobosque_primavera: 'sotobosque_primavera',
      wetland: 'humedal', marsh: 'humedal', reeds: 'humedal', humedal: 'humedal',
      roadside: 'borde_camino', verge: 'borde_camino', borde_camino: 'borde_camino'
    };
    if (mapa[st]) out.estilo = mapa[st];
  }
  if (semanticType === 'totem' && typeof out.estilo === 'string') {
    const st = normalizeKey(out.estilo);
    if (st === 'guardian' || st === 'statue') out.estilo = 'estatua_guardian';
    else if (st === 'circle' || st === 'druid' || st === 'menhir') out.estilo = 'menhir_circulo';
    else if (st === 'obelisk' || st === 'runic') out.estilo = 'obelisco_runico';
  }
  return out;
}

// Parsea `near:<poi_id>` tanto en `poi.zone`, `poi.pos`, `poi.position` o `poi.near`
function parseNearSpec(poi) {
  if (poi.near && typeof poi.near === 'string') {
    return poi.near.replace(/^near:/i, '').trim();
  }
  for (const field of [poi.zone, poi.pos, poi.position]) {
    if (typeof field === 'string' && /^near:/i.test(field.trim())) {
      return field.trim().slice(5).trim();
    }
  }
  return null;
}

// Asienta un lago: nivela un anillo a la cota baja de su orilla (percentil 25) con transición amplia y
// después usa excavarLago del núcleo (vaso, orilla de arena y reborde que contiene el agua).
// Con props.respetaParedes (keepCliffs) lo que sube más de 2–5 m sobre la orilla se queda como estaba: el agua llega al
// pie de la pared (una cascada) sin comérsela.
function settleLakeBasin(E, esc, el) {
  const R = Number(el.props && el.props.radio) || 22;
  const samples = [];
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2;
    samples.push(E.alturaEn(esc, el.x + Math.cos(a) * R * 1.1, el.z + Math.sin(a) * R * 1.1));
  }
  samples.sort((a, b) => a - b);
  const target = samples[Math.floor(samples.length * 0.25)];
  const spread = samples[samples.length - 1] - samples[0];
  const antes = el.props && el.props.respetaParedes ? esc.terreno.alturas.slice() : null;
  if (spread > 0.6) {
    E.allanarArea(esc, el.x, el.z, R * 1.3, target, Math.max(10, R * 0.8 + spread * 1.6));
  }
  if (typeof E.excavarLago === 'function') E.excavarLago(esc, el, true);
  if (antes) {
    const h = esc.terreno.alturas;
    for (let k = 0; k < h.length; k++) {
      if (h[k] === antes[k]) continue;
      const f = clamp((antes[k] - target - 2) / 3, 0, 1);
      if (f > 0) h[k] += (antes[k] - h[k]) * f * f * (3 - 2 * f);
    }
  }
  if (typeof E.pintarVegetacion === 'function') {
    E.pintarVegetacion(esc, { x: el.x, z: el.z, radio: R * 1.15, tipo: 'nada' });
  }
  if (typeof E.olvidarRango === 'function') E.olvidarRango(esc);
}

const MAX_SLOPE_TAN = Math.tan(35 * DEG);
const CAVE_MIN_SLOPE_TAN = Math.tan(30 * DEG);

// Busca la posición válida más cercana según el tipo: las cuevas necesitan pared (pendiente >= 30°),
// el resto de POIs no exentos no pueden quedar en pendientes > 35°. Devuelve { x, z, moved, dist, reason }.
function fixPoiSlope(E, esc, nativeType, x, z, radius, placedSolids, margin, explicit, allowSteep) {
  const out = { x, z, moved: false, dist: 0, reason: '' };
  if (allowSteep || FLOATING_OK_NATIVE.has(nativeType) || AQUATIC_TYPES_NATIVE.has(nativeType)) return out;
  const half = esc.terreno.tam * 0.5 - margin;
  const isCave = nativeType === 'cueva';
  if (!isCave && SLOPE_OK_NATIVE.has(nativeType)) return out;
  // Pendiente media del entorno de la base (más fiable que un punto)
  const slopeAround = (cx, cz, r) => {
    let s = getSlopeTan(E, esc, cx, cz), n = 1;
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      s += getSlopeTan(E, esc, cx + Math.cos(a) * r, cz + Math.sin(a) * r); n++;
    }
    return s / n;
  };
  const rProbe = Math.max(2, Math.min(radius * 0.6, 8));
  const ok = (cx, cz) => isCave ? getSlopeTan(E, esc, cx, cz) >= CAVE_MIN_SLOPE_TAN : slopeAround(cx, cz, rProbe) <= MAX_SLOPE_TAN;
  if (ok(x, z)) return out;
  const free = (cx, cz) => {
    if (Math.abs(cx) > half || Math.abs(cz) > half) return false;
    for (const o of placedSolids) if (Math.hypot(cx - o.x, cz - o.z) < Math.max(5, radius + o.radius + 2)) return false;
    return true;
  };
  const maxDist = isCave ? 70 : (explicit ? 26 : 48);
  for (let step = 1; step <= 140; step++) {
    const dist = step * (maxDist / 140);
    const ang = step * 2.3999632;
    const cx = x + Math.cos(ang) * dist, cz = z + Math.sin(ang) * dist;
    if (free(cx, cz) && ok(cx, cz)) {
      return { x: cx, z: cz, moved: true, dist, reason: isCave ? 'cueva encajada en la pared de roca más cercana' : 'pendiente > 35° bajo la base' };
    }
  }
  out.reason = isCave ? 'no hay pared de roca cerca; la cueva queda expuesta en terreno suave' : 'sin hueco con pendiente <= 35° cerca; se nivela la base';
  return out;
}

// Desciende por la línea de máxima pendiente hasta el pie de la pared (pendiente < ~14°). Cascadas y cuevas se
// construyen desde el pie y buscan la roca hacia su -Z local, así no quedan colgadas en mitad del acantilado
// ni con las bóvedas expuestas sobre la cima. Devuelve null si alrededor no hay una pared real (> 6 m de desnivel).
function snapToCliffFoot(E, esc, x, z) {
  const half = esc.terreno.tam * 0.5 - 4;
  let cx = x, cz = z;
  // Si estamos en terreno suave, buscar primero la pared más cercana subiendo (máx. 40 m)
  if (getSlopeTan(E, esc, cx, cz) < 0.45) {
    let best = null;
    for (let step = 1; step <= 80 && !best; step++) {
      const dist = step * 0.5;
      for (let a = 0; a < 16; a++) {
        const ang = a / 16 * Math.PI * 2;
        const px = x + Math.cos(ang) * dist, pz = z + Math.sin(ang) * dist;
        if (getSlopeTan(E, esc, px, pz) >= 0.9) { best = { x: px, z: pz }; break; }
      }
    }
    if (!best) return null;
    cx = best.x; cz = best.z;
  }
  const h0 = E.alturaEn(esc, cx, cz);
  for (let i = 0; i < 120; i++) {
    const g = getGradient(E, esc, cx, cz);
    if (g.slope < 0.25) break;
    const gl = Math.hypot(g.gx, g.gz) || 1;
    cx = clamp(cx - g.gx / gl * 0.75, -half, half);
    cz = clamp(cz - g.gz / gl * 0.75, -half, half);
  }
  // ¿hay pared detrás? (desnivel real subiendo unos metros)
  const g = getGradient(E, esc, cx + 0.01, cz + 0.01);
  let up = { gx: g.gx, gz: g.gz };
  let ul = Math.hypot(up.gx, up.gz);
  if (ul < 1e-4) {
    const g2 = getGradient(E, esc, (cx + x) * 0.5, (cz + z) * 0.5);
    up = { gx: g2.gx, gz: g2.gz }; ul = Math.hypot(up.gx, up.gz) || 1;
  }
  const behindH = E.alturaEn(esc, cx + up.gx / ul * 14, cz + up.gz / ul * 14);
  const footH = E.alturaEn(esc, cx, cz);
  if (behindH - footH < 6 && h0 - footH < 6) return null;
  // Dos metros hacia fuera del pie para que la poza o la boca no se metan en la roca
  return { x: cx - up.gx / ul * 2, z: cz - up.gz / ul * 2, rotY: Math.atan2(-up.gx / ul, -up.gz / ul) * RAD2DEG, wall: behindH - footH };
}

// Dónde va un POI: pos exacta, near:<id> o zona; con exact: true no se aparta de nada
function resolvePoiPosition(E, esc, poi, spec, radius, idx, placedById, placedSolids, rng, margin) {
  const tam = esc.terreno.tam;
  const half = tam * 0.5;
  // 1) Resolver coordenada inicial: explícita {x,z}/[x,z], near:<id>, o zone
  let x = 0, z = 0;
  const prefersCliff = spec.nativeType === 'cascada' || spec.nativeType === 'cueva';
  let prefer = prefersCliff ? 'cliff' : 'flat';
  let searchR = tam * 0.12;
  let hasExplicitCoords = false;

  const nearTarget = parseNearSpec(poi);
  const explicit = parseXZ(
    (typeof poi.pos === 'object' ? poi.pos : null) ||
    (typeof poi.position === 'object' ? poi.position : null) ||
    (poi.x != null && poi.z != null ? { x: poi.x, z: poi.z } : null)
  );

  if (explicit) {
    x = poi.normalized ? explicit.x * half : explicit.x;
    z = poi.normalized ? explicit.z * half : explicit.z;
    hasExplicitCoords = true;
  } else if (nearTarget) {
    const ref = placedById.get(normalizeKey(nearTarget));
    if (ref) {
      const dist = Number.isFinite(Number(poi.distance)) ? Number(poi.distance) : (radius + ref.radius + 14);
      const angDeg = Number.isFinite(Number(poi.angle)) ? Number(poi.angle) : (idx * 72 + 28);
      x = ref.el.x + Math.cos(angDeg * DEG) * dist;
      z = ref.el.z + Math.sin(angDeg * DEG) * dist;
      searchR = Math.max(8, dist * 0.25);
    }
  } else {
    const zStr = typeof poi.zone === 'string' ? poi.zone : (typeof poi.pos === 'string' ? poi.pos : (typeof poi.position === 'string' ? poi.position : ''));
    const zKey = normalizeKey(zStr || (spec.nativeType === 'cascada' ? 'north_cliff' : 'center'));
    const anchor = ZONE_ANCHORS[zKey] || ZONE_ANCHORS.center;
    x = anchor.fx * half;
    z = anchor.fz * half;
    prefer = prefersCliff ? 'cliff' : spec.prefer || anchor.prefer;
    searchR = prefersCliff ? tam * 0.24 : tam * 0.16;
  }

  // 2) Refinar según el relieve local cuando se pidió por zona o cercanía
  if (!hasExplicitCoords) {
    const spot = searchBestZoneSpot(E, esc, x, z, searchR, prefer, !!spec.aquatic, margin, rng);
    x = spot.x;
    z = spot.z;
  }

  if (poi.exact === true && hasExplicitCoords) {
    const lim = half - 2;
    return { x: clamp(x, -lim, lim), z: clamp(z, -lim, lim), explicit: true, moved: 0 };
  }

  // 3) Evitar solapamientos graves entre POIs sólidos
  const resolved = deconflictPosition(E, esc, x, z, radius, placedSolids, !!spec.isArea, !!spec.aquatic, margin);
  return { x: resolved.x, z: resolved.z, explicit: hasExplicitCoords, moved: hasExplicitCoords ? Math.hypot(resolved.x - x, resolved.z - z) : 0 };
}

// Objeto ya colocado, por id, nombre o tipo: { x, z, rotY, radius }
const buscadorPor = placedById => ref => {
  const r = ref == null || typeof ref === 'object' ? null : placedById.get(normalizeKey(String(ref).replace(/^near:/i, '')));
  return r ? { x: r.el.x, z: r.el.z, rotY: r.el.rotY || 0, radius: r.radius } : null;
};

// type: 'set' → sus miembros como POIs sueltos y la explanada que los sostiene
function expandSet(E, esc, poi, idx, placedById, placedSolids, rng, sets) {
  const def = Array.isArray(poi.members) ? conjunto('_', { _: { radius: poi.radius, members: poi.members } }) : conjunto(poi.kind || poi.style, sets);
  if (!def) return { pois: [], avisos: [`Conjunto "${poi.kind || poi.id || '?'}" desconocido (${Object.keys(CONJUNTOS).join(', ')}, uno de sets o members).`] };
  const escala = clamp(Number(poi.scale) || 1, 0.6, 2.5), R = def.radius * escala, avisos = [];
  const id = String(poi.id || `${normalizeKey(poi.kind || 'set')}_${idx + 1}`);
  const sitio = Object.assign({}, poi); delete sitio.scale;
  const p = resolvePoiPosition(E, esc, sitio, { nativeType: 'casa_pueblo', aquatic: R === 0 }, Math.max(4, R * 0.7), idx, placedById, placedSolids, rng, Math.max(10, R * 0.7));
  if (p.moved > 0.5) avisos.push(`Conjunto "${id}" movido ${p.moved.toFixed(1)} m de su pos: chocaba con otro objeto, el agua o el borde (exact: true lo deja donde pides).`);
  const x = round2(p.x), z = round2(p.z), rot = Number(poi.rotation ?? poi.rotY) || 0;
  const zona = R > 0 && poi.levelGround !== false ? explanada(E, esc, x, z, R) : null;
  return { pois: miembrosConjunto(def, id, x, z, rot, escala), zona, avisos };
}

// flatten aplana del todo hasta 0,72 × radius y se funde con el terreno en 0,42 × radius más
function explanada(E, esc, x, z, R) {
  const ag = esc.terreno.agua;
  return { mode: 'flatten', pos: { x, z }, radius: round2(R / 0.72), targetHeight: round2(Math.max(E.alturaEn(esc, x, z), ag && ag.activa ? ag.nivel + 1.2 : -Infinity)) };
}

const esConjunto = poi => !!poi && typeof poi === 'object' && normalizeKey(poi.type) === 'set';

// Entrada de `place` → POIs, con los caminos y objetos que ya hay
function expandPlace(E, esc, item, indice, placedById, placedSolids) {
  return expandirColocacion(E, esc, item, {
    indice, solidos: placedSolids, buscar: buscadorPor(placedById),
    camino: ref => (esc.caminos || []).find(c => normalizeKey(c.nombre) === normalizeKey(ref) || c.id === ref) || null,
    radio: poi => {
      const spec = resolvePoiSpec(E, poi.type, poi);
      if (!spec || spec.error) return 2;
      if (spec.nativeType === 'construccion') return 1; // tramos: van pegados unos a otros
      const directos = Object.assign({}, poi.props);
      for (const k of ['radius', 'width', 'height', 'style', 'kind', 'length', 'species', 'assetId', 'targetHeight']) if (poi[k] != null) directos[k] = poi[k];
      const r = E.radioElemento({ tipo: spec.nativeType, props: translatePoiProps(spec.semanticType, directos, spec.defaults ? spec.defaults(1) : {}), escala: Number(poi.scale) || 1 });
      return Number.isFinite(r) ? r : 2;
    }
  });
}

// Una fortaleza sola no aparta lo que se ponga en su patio, ni al revés: el plano le deja sitio
const esFortaleza = cfg => !!cfg && (cfg.trazado || 'villa') === 'villa' && cfg.forma === 'fortaleza'; // al leer un Blueprint aún puede faltar el trazado
const fuertesEn = (esc, x, z) => esc.elementos.filter(e => e.tipo === 'pueblo' && esFortaleza(e.props.cfg) && Math.hypot(e.x - x, e.z - z) < 28 + 7 * (e.props.cfg.size || 3)).map(e => e.id);
function placeSinglePoi(E, esc, rawPoi, idx, placedById, todosSolidos, rng) {
  const poi = typeof rawPoi === 'string' ? { type: rawPoi } : Object.assign({}, rawPoi);
  const spec = resolvePoiSpec(E, poi.type, poi);
  if (spec && spec.error) return { warning: `POI "${poi.id || poi.type}" omitido: ${spec.error}` };
  if (!spec) {
    return { warning: `Tipo de POI desconocido "${poi.type}", omitido.` };
  }

  const tam = esc.terreno.tam;
  const half = tam * 0.5;
  const margin = Math.max(10, tam * 0.06);
  const seed = Number.isFinite(Number(poi.seed)) ? Number(poi.seed) : (101 + idx * 37);

  const baseProps = spec.defaults ? spec.defaults(seed) : {};
  const directUserProps = Object.assign({}, poi.props && typeof poi.props === 'object' ? poi.props : {});
  for (const directKey of [
    'radius', 'width', 'height', 'style', 'form', 'kind', 'length', 'curve', 'finish', 'realistic', 'waterDepth', 'keepCliffs', 'color', 'channel', 'species', 'density', 'span',
    'assetId', 'polyHavenId', 'source', 'url', 'resolution', 'targetHeight', 'envMapIntensity', 'shadows'
  ]) {
    if (poi[directKey] != null) directUserProps[directKey] = poi[directKey];
  }
  if (!spec.especie) for (const k of propsDirectas(E, spec.nativeType, Object.keys(PUEBLO_CLAVES))) if (poi[k] != null && directUserProps[k] == null) directUserProps[k] = poi[k];
  if (spec.especie) for (const k of ['count', 'temper', 'size', 'hunt']) if (poi[k] != null) directUserProps[k] = poi[k];
  const mergedProps = translatePoiProps(spec.semanticType, directUserProps, baseProps);
  if (spec.especie) { mergedProps.especie = spec.especie; if (spec.nativeType === 'animales') ajustarManada(mergedProps); }

  const avisosValor = spec.especie ? [] : corregirValores(E, spec.nativeType, mergedProps, baseProps, `POI "${poi.id || poi.type}"`);
  if (spec.nativeType === 'afloramiento') avisosValor.push(...ajustarRoca(E, mergedProps, directUserProps, `POI "${poi.id || poi.type}"`));

  const scale = Number.isFinite(Number(poi.scale)) ? clamp(Number(poi.scale), 0.25, 4) : 1;
  const radius = estimatePoiRadius(E, spec.nativeType, mergedProps, scale);

  let placedSolids = todosSolidos, enFuerte = false;
  if (esFortaleza(mergedProps.cfg)) placedSolids = todosSolidos.filter(o => esc.elementos.some(e => e.id === o.id && e.tipo === 'pueblo')), enFuerte = true; // (se llana su cerro)
  else if (!spec.isVillage) {
    const q = resolvePoiPosition(E, esc, Object.assign({}, poi, { exact: true }), spec, radius, idx, placedById, [], () => 0.5, margin), f = q.explicit ? fuertesEn(esc, q.x, q.z) : [];
    if (f.length) { enFuerte = true; placedSolids = todosSolidos.filter(o => !f.includes(o.id)); }
  }

  // 1–3) Coordenada inicial, ajuste al relieve y separación de otros objetos
  const pos = resolvePoiPosition(E, esc, poi, spec, radius, idx, placedById, placedSolids, rng, margin);
  let x = pos.x, z = pos.z;
  const hasExplicitCoords = pos.explicit;

  // 3b) Pendiente válida: cuevas encajadas en una pared de roca; el resto fuera de pendientes > 35°
  const notes = [...avisosValor];
  if (pos.moved > 0.5) notes.push(`POI "${poi.id || spec.semanticType}" movido ${pos.moved.toFixed(1)} m de su pos: chocaba con otro objeto, el agua o el borde (exact: true lo deja donde pides).`);
  const fixed = fixPoiSlope(E, esc, spec.nativeType, x, z, radius, placedSolids, margin, hasExplicitCoords, poi.allowSteep === true || poi.exact === true || enFuerte);
  if (fixed.moved) {
    notes.push(`POI "${poi.id || spec.semanticType}" recolocado ${fixed.dist.toFixed(1)} m: ${fixed.reason}.`);
    x = fixed.x; z = fixed.z;
  } else if (fixed.reason) {
    notes.push(`POI "${poi.id || spec.semanticType}": ${fixed.reason}.`);
  }

  // 3c) Cascadas y cuevas al pie de la pared de roca, orientadas hacia fuera
  let footRotY = null;
  if ((spec.nativeType === 'cascada' || spec.nativeType === 'cueva') && poi.snapToCliff !== false) {
    const foot = snapToCliffFoot(E, esc, x, z);
    if (foot) {
      const d = Math.hypot(foot.x - x, foot.z - z);
      if (d > 1.5) notes.push(`POI "${poi.id || spec.semanticType}" llevado ${d.toFixed(1)} m al pie del acantilado (pared de ${foot.wall.toFixed(0)} m).`);
      x = foot.x; z = foot.z; footRotY = foot.rotY;
    } else if (spec.nativeType === 'cueva') {
      notes.push(`POI "${poi.id || 'cueva'}": no hay acantilado cerca; la cueva queda expuesta en terreno suave.`);
    }
  }

  // 4) Nivelación suave del terreno bajo edificios/fuentes/portales/monumentos
  const shouldLevel = poi.levelGround != null ? !!poi.levelGround : !!spec.levelGround;
  if (shouldLevel && !spec.isVillage && !spec.isArea) {
    const baseR = Number.isFinite(Number(poi.levelRadius))
      ? Number(poi.levelRadius)
      : Math.max(spec.baseRadius || 6, radius * 1.15);
    const targetH = E.alturaEn(esc, x, z);
    const waterActive = !!(esc.terreno.agua && esc.terreno.agua.activa);
    const safeH = waterActive ? Math.max(targetH, esc.terreno.agua.nivel + 1.2) : targetH;
    E.allanarArea(esc, x, z, baseR, safeH, Math.max(5.5, baseR * 0.65));
    // Despejar hierba justo debajo de la base del edificio/fuente/portal
    if (typeof E.pintarVegetacion === 'function') {
      E.pintarVegetacion(esc, { x, z, radio: Math.max(3, baseR * 0.72), tipo: 'nada' });
    }
  }

  // 5) Crear el elemento nativo en esc.elementos con snapping exacto al suelo (el.y = 0)
  const bpId = String(poi.id || poi.name || (spec.semanticType + (placedById.has(spec.semanticType) ? '_' + (idx + 1) : '')));
  mergedProps._bpId = bpId;
  mergedProps._bpType = spec.semanticType;
  // Configuración semántica original (sin colocación) para que getCurrentBlueprint() sea recargable sin pérdidas
  const cfgKeep = {};
  for (const k of Object.keys(poi)) {
    if (['id', 'type', 'zone', 'near', 'distance', 'angle', 'pos', 'position', 'x', 'z', 'normalized', 'scale', 'rotation', 'rotY'].includes(k)) continue;
    cfgKeep[k] = poi[k];
  }
  if (Object.keys(cfgKeep).length) mergedProps._bpCfg = deepClone(cfgKeep);
  if (poi.name) mergedProps.nombre = String(poi.name);

  const el = E.crearElemento(esc, spec.nativeType, round2(x), round2(z), mergedProps);
  if (poi.name) el.nombre = String(poi.name);
  el.y = Number.isFinite(Number(poi.yOffset)) ? Number(poi.yOffset) : 0;
  el.escala = scale;

  // 6) Orientación natural
  if (Number.isFinite(Number(poi.rotation ?? poi.rotY))) {
    el.rotY = Number(poi.rotation ?? poi.rotY);
  } else if (footRotY != null) {
    el.rotY = round2(footRotY);
  } else if (spec.nativeType === 'cascada') {
    const g = getGradient(E, esc, el.x, el.z);
    if (g.slope > 0.04) el.rotY = round2(Math.atan2(-g.gx, -g.gz) * RAD2DEG);
    else el.rotY = round2(Math.atan2(-el.x, -el.z) * RAD2DEG);
  } else if (Math.hypot(el.x, el.z) > 6 && !spec.isArea) {
    el.rotY = round2(Math.atan2(-el.x, -el.z) * RAD2DEG);
  }

  if (spec.isVillage && typeof E.prepararPueblo === 'function') {
    // la villa asienta el terreno en todo el pueblo, no solo en la plaza
    if (el.props.cfg && el.props.cfg.trazado === 'villa' && poi.radius == null && !(poi.props && (poi.props.radius || poi.props.radio))) el.props.radio = E.radioPueblo(el.props.cfg.size, el.props.cfg);
    E.prepararPueblo(esc, el);
  }

  // Lagos: asentar el vaso en una terraza horizontal (evita que una ladera corte el agua) y excavarlo con orilla suave
  if (spec.nativeType === 'lago' && poi.carveBasin !== false) {
    settleLakeBasin(E, esc, el);
  }

  const record = { el, spec, bpId, radius, notes };
  placedById.set(normalizeKey(bpId), record);
  if (!placedById.has(spec.semanticType)) placedById.set(spec.semanticType, record);
  if (poi.name) placedById.set(normalizeKey(poi.name), record);
  if (!spec.isArea && !spec.isFlying) {
    todosSolidos.push({ id: el.id, bpId, x: el.x, z: el.z, radius });
  }
  return record;
}

// --- Generación automática de caminos entre POIs con borde orgánico y despeje de vegetación ---
function resolvePathEndpoint(E, esc, ref, placedById) {
  if (!ref) return null;
  const xz = parseXZ(ref);
  if (xz) return { x: xz.x, z: xz.z, radius: 0, el: null };
  const key = normalizeKey(ref);
  const found = placedById.get(key);
  if (found) return { x: found.el.x, z: found.el.z, radius: found.radius, el: found.el, spec: found.spec };
  for (const el of esc.elementos || []) {
    const p = el.props || {};
    if (normalizeKey(el.id) === key || normalizeKey(p._bpId) === key ||
        normalizeKey(p._bpType) === key || normalizeKey(el.tipo) === key ||
        normalizeKey(el.nombre) === key) {
      return { x: el.x, z: el.z, radius: E.radioElemento(el), el };
    }
  }
  const anchor = ZONE_ANCHORS[key];
  if (anchor) {
    const half = esc.terreno.tam * 0.5;
    return { x: anchor.fx * half, z: anchor.fz * half, radius: 0, el: null };
  }
  return null;
}

function clearVegetationAlongPath(E, esc, cam) {
  if (!cam || cam.tipo === 'riachuelo' || typeof E.pintarVegetacion !== 'function') return;
  const samples = typeof E.muestrearCamino === 'function' ? E.muestrearCamino(cam, Math.max(1.8, cam.ancho * 0.45)) : (cam.puntos || []);
  const clearR = Math.max(2.0, cam.ancho * 0.58);
  const edgeR = Math.max(clearR + 1.2, cam.ancho * 0.78);
  const t = esc.terreno, p = E.paso(esc), enArena = q => esc.terreno.bioma === 'desierto' || t.materiales[Math.round((q.z + t.tam / 2) / p) * t.res + Math.round((q.x + t.tam / 2) / p)] === 5;
  for (let i = 0; i < samples.length; i++) {
    const pt = samples[i];
    E.pintarVegetacion(esc, { x: pt.x, z: pt.z, radio: clearR, tipo: 'nada' });
    // Borde orgánico sutil de tierra pisada alrededor de caminos empedrados o de tierra (en la arena, no: queda la arena)
    if (typeof E.pintar === 'function' && i % 2 === 0 && (cam.tipo === 'tierra' || cam.tipo === 'adoquin' || cam.tipo === 'piedra') && !enArena(pt)) {
      E.pintar(esc, { x: pt.x, z: pt.z, radio: edgeR, material: 3 });
    }
  }
}

function buildPathBetween(E, esc, pathCfg, placedById, idx, rng, notes) {
  if (!pathCfg || typeof pathCfg !== 'object') return null;
  const tipo = resolvePathType(pathCfg.style || pathCfg.type);
  const ancho = clamp(Number(pathCfg.width) || (tipo === 'riachuelo' ? 5.5 : 4.2), 1.5, 24);
  const half = esc.terreno.tam * 0.5 - 6;

  let puntos = null;
  let refA = null, refB = null;
  const refDe = ref => { const q = ref ? resolvePathEndpoint(E, esc, ref, placedById) : null; return q && q.el ? String((q.el.props && q.el.props._bpId) || q.el.id) : null; };
  const conPuntos = Array.isArray(pathCfg.points) && pathCfg.points.length >= 2, suaveRuta = normalizeKey(pathCfg.route) === 'gentle' && tipo !== 'riachuelo';
  const bases = basesLlanas(E, esc, LEVEL_TYPES_NATIVE);
  if (conPuntos) {
    refA = refDe(pathCfg.from); refB = refDe(pathCfg.to);
    if (pathCfg.from && pathCfg.to && rng) rng(); // el mismo azar que si no llevara points: los demás caminos no cambian
    puntos = pathCfg.points
      .map(parseXZ)
      .filter(Boolean)
      .map(p => ({ x: clamp(p.x, -half, half), z: clamp(p.z, -half, half) }));
  } else {
    const a = resolvePathEndpoint(E, esc, pathCfg.from, placedById);
    const b = resolvePathEndpoint(E, esc, pathCfg.to, placedById);
    if (!a || !b) return null;
    // Un camino a una villa se traza hasta el borde de sus calles, no hasta la plaza: dentro mandan ellas
    const enBorde = (q, otro) => {
      if (!q.el || q.el.tipo !== 'pueblo' || !q.el.props.cfg || q.el.props.cfg.trazado !== 'villa' || E.dentroTerrenoPueblo(q.el, otro.x, otro.z)) return;
      const s = E.puntoSalidaPueblo(q.el, E.anguloLocalPueblo(q.el, otro.x, otro.z)); q.x += (s.x - q.x) * 0.985; q.z += (s.z - q.z) * 0.985;
    };
    const centroA = { x: a.x, z: a.z }; enBorde(a, b); enBorde(b, centroA);
    refA = a.el ? String((a.el.props && a.el.props._bpId) || a.el.id) : null;
    refB = b.el ? String((b.el.props && b.el.props._bpId) || b.el.id) : null;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2) return null;

    const ux = dx / dist, uz = dz / dist;
    const px = -uz, pz = ux;

    const offsetA = (a.el && a.el.tipo !== 'arco_roca' && a.el.tipo !== 'inicio' && a.el.tipo !== 'pueblo') ? Math.min(a.radius * 0.85 + 1.5, dist * 0.28) : 0;
    const offsetB = (b.el && b.el.tipo !== 'arco_roca' && b.el.tipo !== 'inicio' && b.el.tipo !== 'pueblo') ? Math.min(b.radius * 0.85 + 1.5, dist * 0.28) : 0;

    const sx = a.x + ux * offsetA, sz = a.z + uz * offsetA;
    const ex = b.x - ux * offsetB, ez = b.z - uz * offsetB;
    const curveAmp = pathCfg.curve != null
      ? Number(pathCfg.curve)
      : Math.min(14, dist * 0.11) * ((idx % 2 === 0 ? 1 : -1) * (0.7 + (rng ? rng() * 0.5 : 0.25)));

    const segs = dist > 60 ? 4 : 3;
    puntos = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const sway = Math.sin(t * Math.PI) * curveAmp;
      puntos.push({
        x: round2(clamp(sx + (ex - sx) * t + px * sway, -half, half)),
        z: round2(clamp(sz + (ez - sz) * t + pz * sway, -half, half))
      });
    }
  }

  if (!puntos || puntos.length < 2) return null;

  // route: 'gentle' → busca por dónde subir sin cuestas, rodeando agua y objetos (los points dados son lugares de paso)
  let rutaHecha = null;
  if (suaveRuta) {
    const paradas = conPuntos ? puntos : [puntos[0], puntos[puntos.length - 1]];
    rutaHecha = buscarRuta(E, esc, paradas, { ancho, tipo, bases, maxSlope: pathCfg.maxSlope, ajustar: pathCfg.adjustTerrain !== false });
    if (rutaHecha) puntos = rutaHecha.points;
    if (notes && !rutaHecha) notes.push(`Camino "${pathCfg.name || pathCfg.id || idx + 1}": no hay ruta por tierra entre sus extremos (falta un puente o están rodeados de agua); se traza directo.`);
    else if (notes && !rutaHecha.ok) notes.push(`Camino "${pathCfg.name || pathCfg.id || idx + 1}": la ruta más suave que hay sube ${rutaHecha.maxSlope}°.`);
  }

  // Sin duplicados: un camino nuevo entre los mismos POIs (en cualquier sentido) sustituye al anterior
  if (refA && refB) {
    for (let i = esc.caminos.length - 1; i >= 0; i--) {
      const c = esc.caminos[i];
      if (!c || !c._bpFrom || !c._bpTo) continue;
      const same = (c._bpFrom === refA && c._bpTo === refB) || (c._bpFrom === refB && c._bpTo === refA);
      if (same && c.tipo === tipo) esc.caminos.splice(i, 1);
    }
  }

  const cam = E.crearCamino(esc, {
    nombre: pathCfg.name || (pathCfg.from && pathCfg.to ? `${pathCfg.from} → ${pathCfg.to}` : `Camino ${idx + 1}`),
    tipo,
    ancho,
    cerrado: !!pathCfg.closed,
    realista: tipo === 'riachuelo' && !!(pathCfg.realistic ?? pathCfg.realista),
    fusion: pathCfg.blend ?? pathCfg.fusion,
    puntos
  });

  if (refA && refB) { cam._bpFrom = refA; cam._bpTo = refB; }
  if (conPuntos || rutaHecha) cam._bpPuntos = true; // al guardar, sus puntos mandan sobre from/to

  if (pathCfg.adjustTerrain !== false && typeof E.ajustarTerrenoACamino === 'function') {
    E.ajustarTerrenoACamino(esc, cam, { margen: Math.max(4, ancho * 0.9), bases });
  }
  clearVegetationAlongPath(E, esc, cam);
  return cam;
}

// --- Aplicar bioma, rocas, skyboxPreset y atmósfera al Escenario ---
// water.ocean del Blueprint → terreno.agua.oceano: true | { viento (m/s), direccion (°), picado, marDeFondo } | null (agua clásica)
function translateOcean(v) {
  if (v == null || v === false) return null;
  if (v === true) return true;
  if (typeof v !== 'object') return null;
  if (v.enabled === false || v.active === false) return null;
  const out = {};
  const num = (...ks) => { for (const k of ks) if (v[k] != null && Number.isFinite(Number(v[k]))) return Number(v[k]); return null; };
  const viento = num('windSpeed', 'wind', 'viento');
  const dir = num('windDirection', 'direction', 'direccion');
  const picado = num('choppiness', 'chop', 'picado');
  const fondo = num('swell', 'marDeFondo');
  if (viento != null) out.viento = clamp(viento, 0.5, 30);
  if (dir != null) out.direccion = ((dir % 360) + 360) % 360;
  if (picado != null) out.picado = clamp(picado, 0, 1.5);
  if (fondo != null) out.marDeFondo = clamp(fondo, 0, 1.5);
  return Object.keys(out).length ? out : true;
}

// Cómo termina el mapa (terreno.bordes)
const MAP_EDGES = { mountains: 'montanas', hills: 'colinas', open: 'infinito', cut: 'cortado' };

function applyEnvironmentToScenario(esc, cfg, isInitialLoad) {
  const amb = esc.ambiente;
  const t = esc.terreno;
  const atm = extractAtmosphere(cfg);

  const biome = resolveBiome(cfg.biome);
  if (biome) t.bioma = biome;

  if (cfg.rockStyle != null) {
    const rock = resolveRockStyle(cfg.rockStyle);
    if (rock) {
      t.rocaPared = rock.wall;
      t.acantilado = Object.assign({}, t.acantilado || { tipo: 'auto', densidad: 0.55, escala: 1.0 }, {
        tipo: rock.cliff,
        ...(rock.density != null ? { densidad: rock.density } : {}),
        ...(rock.scale != null ? { escala: rock.scale } : {})
      });
    }
  }

  // Resolver skyboxPreset (o alias skyboxStyle) y aplicar sus valores recomendados si el usuario no los sobrescribe
  const rawSky = cfg.skyboxPreset ?? cfg.skyboxStyle;
  let skyPreset = null;
  if (rawSky != null) {
    skyPreset = resolveSkyboxPreset(rawSky);
    if (skyPreset) {
      amb.cielo = skyPreset.mode;
      amb.skyboxPreset = skyPreset.id;
      if (atm.timeOfDay == null && isInitialLoad && skyPreset.defaultTimeOfDay != null) {
        amb.hora = skyPreset.defaultTimeOfDay;
      }
      if (atm.clouds == null && isInitialLoad && skyPreset.defaultClouds != null) {
        amb.nubes = skyPreset.defaultClouds;
      }
      if (atm.fogDensity == null && isInitialLoad && skyPreset.defaultFogDensity != null) {
        amb.niebla = skyPreset.defaultFogDensity;
      }
    }
  }

  const hora = resolveTimeOfDay(atm.timeOfDay);
  if (hora != null) amb.hora = hora;
  if (Number.isFinite(Number(atm.sunAzimuth))) {
    amb.acimutSol = ((Number(atm.sunAzimuth) % 360) + 360) % 360;
  }
  if (Number.isFinite(Number(atm.fogDensity))) amb.niebla = clamp(Number(atm.fogDensity), 0, 1);
  if (Number.isFinite(Number(atm.exposure))) amb.exposicion = clamp(Number(atm.exposure), 0.25, 2.2);
  if (atm.color != null && Number.isFinite(Number(atm.color))) amb.color = clamp(Number(atm.color), 0, 1.5);
  if (Number.isFinite(Number(atm.ambientLight))) amb.intensidadAmbiente = clamp(Number(atm.ambientLight), 0, 2.5);
  if (Number.isFinite(Number(atm.sunIntensity))) amb.intensidadSol = clamp(Number(atm.sunIntensity), 0, 2.5);
  if (Number.isFinite(Number(atm.clouds))) amb.nubes = clamp(Number(atm.clouds), 0, 1);

  if (atm.weather != null) amb.clima = resolveWeather(atm.weather);
  if (Number.isFinite(Number(atm.weatherIntensity))) amb.climaIntensidad = clamp(Number(atm.weatherIntensity), 0, 1);
  if (Number.isFinite(Number(atm.wind))) amb.viento = clamp(Number(atm.wind), 0, 1);
  if (atm.realisticWeather != null) amb.climaRealista = !!atm.realisticWeather;

  if (cfg.grassHeight != null) {
    const k = (typeof cfg.grassHeight === 'string' ? PAINT_HEIGHT[normalizeKey(cfg.grassHeight)] : null) || Number(cfg.grassHeight);
    if (k === 1) delete t.hierbaAlto; else if (k > 0) t.hierbaAlto = clamp(k, 0.2, 3);
  }
  if (cfg.grassDensity != null && Number.isFinite(Number(cfg.grassDensity))) {
    t.hierbaAuto = clamp(Number(cfg.grassDensity), 0, 1);
  }

  if (cfg.wildPlants != null) {
    const k = cfg.wildPlants === false ? 0 : cfg.wildPlants === true ? 0.6 : Number(cfg.wildPlants);
    if (Number.isFinite(k)) t.plantasSilvestres = clamp(k, 0, 1);
  }
  if (cfg.groundDetail != null) {
    const k = cfg.groundDetail === false ? 0 : cfg.groundDetail === true ? 0.5 : Number(cfg.groundDetail);
    if (Number.isFinite(k)) t.detalleSuelo = clamp(k, 0, 1);
  }
  if (cfg.shrubs != null) {
    const k = cfg.shrubs === false ? 0 : cfg.shrubs === true ? 0.5 : Number(cfg.shrubs);
    if (Number.isFinite(k)) t.arbustos = clamp(k, 0, 1);
  }

  if (cfg.mapEdge != null) {
    const b = MAP_EDGES[normalizeKey(cfg.mapEdge)] || Object.values(MAP_EDGES).find(v => v === cfg.mapEdge);
    if (b) t.bordes = b;
  }

  if (cfg.edgeTrees != null) {
    const k = cfg.edgeTrees === false ? 0 : cfg.edgeTrees === true ? 0.6 : Number(cfg.edgeTrees);
    if (Number.isFinite(k)) t.arbolesBorde = clamp(k, 0, 1);
  }

  if (cfg.water != null && typeof cfg.water === 'object') {
    if (cfg.water.active != null) t.agua.activa = !!cfg.water.active;
    if (Number.isFinite(Number(cfg.water.level))) t.agua.nivel = Number(cfg.water.level);
    if (cfg.water.color) t.agua.color = String(cfg.water.color);
    if (cfg.water.ocean !== undefined) {
      const oc = translateOcean(cfg.water.ocean);
      if (oc) t.agua.oceano = oc; else delete t.agua.oceano;
    }
  }
  if (cfg.waterActive != null) t.agua.activa = !!cfg.waterActive;
  if (Number.isFinite(Number(cfg.waterLevel))) {
    t.agua.nivel = Number(cfg.waterLevel);
    if (cfg.waterActive == null) t.agua.activa = true;
  }

  return { atm, skyPreset };
}

// Sincroniza el color recomendado de FogExp2 y altura de horizonte del skyboxPreset sobre la escena 3D activa
function applySkyboxPresetHorizonSync(escena, skyPreset, THREE) {
  if (!escena || !skyPreset) return;
  const dia = escena._dia == null ? 1 : escena._dia;

  // Altura de horizonte configurable del domo de cielo activo
  const hY = Number.isFinite(Number(skyPreset.horizonHeight)) ? Number(skyPreset.horizonHeight) : 0;
  for (const domo of [escena.cieloDinamico, escena.cieloFoto, escena.cieloIslas]) {
    if (domo && domo.malla && domo.malla.position) {
      domo.malla.position.y = hY;
    }
  }

  // Sincronización del color de FogExp2 con el horizonte recomendado del preset (respetando el ciclo día/noche)
  if (skyPreset.fogColor && escena._colorNiebla && typeof escena._colorNiebla.set === 'function') {
    if (THREE && THREE.Color) {
      const targetCol = new THREE.Color(skyPreset.fogColor);
      if (dia < 0.95) targetCol.lerp(new THREE.Color('#0d1526'), (1 - dia) * 0.72);
      escena._colorNiebla.lerp(targetCol, 0.72);
    } else if (typeof escena._colorNiebla.set === 'function') {
      escena._colorNiebla.set(skyPreset.fogColor);
    }
    if (escena.scene && escena.scene.fog && escena.scene.fog.color && typeof escena.scene.fog.color.copy === 'function') {
      escena.scene.fog.color.copy(escena._colorNiebla);
    }
    if (escena.scene && escena.scene.background && typeof escena.scene.background.copy === 'function') {
      escena.scene.background.copy(escena._colorNiebla);
    }
    if (escena.cieloDinamico && typeof escena.cieloDinamico.ajustar === 'function') {
      escena.cieloDinamico.ajustar({ horizonte: escena._colorNiebla, niebla: escena._niebla });
    }
    if (escena.cieloIslas && typeof escena.cieloIslas.ajustar === 'function') {
      escena.cieloIslas.ajustar({ horizonte: escena._colorNiebla, niebla: escena._niebla });
    }
    if (typeof escena._actualizarBrumaCalida === 'function') {
      escena._actualizarBrumaCalida();
    }
  }
}

// --- Selección del POI focal y cálculo de cámara sin obstrucciones ---
function pickFocalPoi(E, esc) {
  const els = (esc && esc.elementos) || [];
  let best = null;
  let bestScore = -Infinity;
  for (const el of els) {
    const bpType = el.props && el.props._bpType;
    const spec = bpType ? POI_SPECS[bpType] : null;
    const def = E.TIPOS && E.TIPOS[el.tipo];
    if (def && def.forma === 'area' && el.tipo !== 'pueblo') continue;
    if (el.tipo === 'inicio' || el.tipo === 'camara' || el.tipo === 'fauna') continue;

    let score = spec ? spec.focalWeight : (el.tipo === 'monolito' ? 95 : el.tipo === 'arco_roca' ? 98 : 70);
    const distCenter = Math.hypot(el.x, el.z) / Math.max(1, esc.terreno.tam * 0.5);
    score -= distCenter * 12;
    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

let _losCamera = null;
function setLineOfSightCamera(cam) { _losCamera = cam || null; }

// Comprueba si el segmento de visión (cx,cy,cz) → (fx,fy,fz) está libre de troncos, rocas o POIs intermedios
function evaluateLineOfSightPenalty(E, esc, escena, THREE, focal, cx, cy, cz, fx, fy, fz) {
  let penalty = 0;
  const dx = fx - cx, dy = fy - cy, dz = fz - cz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1) return 100;

  // 1) Comprobar perfil del terreno a lo largo del rayo (5 muestras intermedias)
  for (let s = 1; s <= 5; s++) {
    const t = s / 6;
    const sx = cx + dx * t;
    const sy = cy + dy * t;
    const sz = cz + dz * t;
    const gh = E.alturaEn(esc, sx, sz);
    if (gh > sy - 0.8) penalty += (gh - sy + 1.2) * 18;
  }

  // 2) Comprobar cilindros de otros POIs (evita que un edificio o árbol tape la lente)
  const ux = dx / dist, uz = dz / dist;
  for (const el of esc.elementos || []) {
    if (el === focal) continue;
    if (el.tipo === 'inicio' || el.tipo === 'fauna' || el.tipo === 'animales' || el.tipo === 'camara') continue;
    const r = el.tipo === 'bosque' ? Math.min(el.props.radio || 20, 26) : E.radioElemento(el);
    const rx = el.x - cx, rz = el.z - cz;
    const proj = rx * ux + rz * uz;
    if (proj <= 0.5 || proj >= dist - 2.0) continue;
    const perp = Math.abs(rx * uz - rz * ux);
    if (perp < r + 2.2) {
      penalty += el.tipo === 'bosque' ? 28 : 55;
    }
    // También penaliza si la lente está prácticamente dentro de otro objeto/bosque
    if (Math.hypot(rx, rz) < r + 2.5) penalty += 45;
  }

  // 3) Raycast real en Three.js contra elementos, bloques de acantilado y vegetación cercana si están disponibles
  if (THREE && THREE.Raycaster && THREE.Vector3 && escena) {
    try {
      const origin = new THREE.Vector3(cx, cy, cz);
      const dir = new THREE.Vector3(dx / dist, dy / dist, dz / dist);
      const ray = new THREE.Raycaster(origin, dir, 0.4, Math.max(1, dist - 3.5));
      // Los Sprites (etiquetas, partículas) exigen cámara en el raycast; sin ella Three.js llena la consola de errores
      if (_losCamera) ray.camera = _losCamera;
      const targets = [];
      if (escena.bloquesAcantilado && escena.bloquesAcantilado.visible) targets.push(escena.bloquesAcantilado);
      if (escena.gElementos && escena.gElementos.children) {
        const focalId = focal ? focal.id : null;
        for (const child of escena.gElementos.children) {
          if (child.visible && child.userData && child.userData.elId !== focalId) targets.push(child);
        }
      }
      if (escena.vegetacion && escena.vegetacion.grupo && escena.vegetacion.grupo.visible) {
        targets.push(escena.vegetacion.grupo);
      }
      if (targets.length) {
        const hits = ray.intersectObjects(targets, true);
        if (hits.length) {
          const nearest = hits[0].distance;
          penalty += nearest < 6 ? 120 : 65;
        }
      }
    } catch (_) {
      // Fallback silencioso a chequeo geométrico ya calculado
    }
  }

  return penalty;
}

function setBlueprintCameras(esc, cams, merge) {
  if (!esc || !cams || typeof cams !== 'object') return;
  const prev = merge && esc._bpCameras ? esc._bpCameras : {};
  const next = Object.assign({}, prev);
  for (const [k, v] of Object.entries(cams)) {
    const key = normalizeKey(k);
    if (v === null || v === false) delete next[key];
    else if (v && typeof v === 'object') next[key] = deepClone(v);
  }
  // No enumerable: no se mezcla con el .escenario.json exportado (solo vive en el Blueprint)
  Object.defineProperty(esc, '_bpCameras', { value: next, writable: true, configurable: true, enumerable: false });
}

function computeCameraPreset(E, esc, escena, THREE, presetName) {
  const key = normalizeKey(presetName);
  const tam = esc.terreno.tam;
  const waterActive = !!(esc.terreno.agua && esc.terreno.agua.activa);
  const waterLvl = waterActive ? esc.terreno.agua.nivel : -1e6;
  const safeGround = (x, z) => Math.max(E.alturaEn(esc, x, z), waterActive ? waterLvl + 0.5 : -1e6);
  // Cámaras fijadas por el Blueprint (`cameras: { hero: { pos, lookAt } }`) tienen prioridad sobre las automáticas
  const ov = esc._bpCameras && esc._bpCameras[key];
  if (ov) {
    const pos = parseVec3(ov.pos || ov.position);
    const lookAt = parseVec3(ov.lookAt || ov.target);
    if (pos && lookAt) {
      if (ov.relativeToGround) {
        pos[1] += E.alturaEn(esc, pos[0], pos[2]);
        lookAt[1] += E.alturaEn(esc, lookAt[0], lookAt[2]);
      }
      const out = { preset: key, pos: pos.map(round2), lookAt: lookAt.map(round2) };
      if (Number.isFinite(Number(ov.fov))) out.fov = clamp(Number(ov.fov), 25, 110);
      return out;
    }
  }
  const focal = pickFocalPoi(E, esc);

  if (key === 'hero') {
    const fx = focal ? focal.x : 0;
    const fz = focal ? focal.z : 0;
    const fGround = safeGround(fx, fz);
    const fRad = focal ? Math.max(5, E.radioElemento(focal)) : 10;
    const lookY = fGround + (focal ? Math.min(7.5, Math.max(2.4, fRad * 0.42)) : 3.8);
    const dist = clamp(fRad * 2.2 + 10, 15, Math.min(64, tam * 0.32));
    const half = tam * 0.5 - 6;

    const baseAng = (focal && focal.tipo === 'cascada') ? ((focal.rotY || 0) * DEG) : (32 * DEG);
    const candidateAngles = (focal && focal.tipo === 'cascada')
      ? [baseAng, baseAng + 0.25, baseAng - 0.25, baseAng + 0.45, baseAng - 0.45]
      : Array.from({ length: 12 }, (_, i) => (22 + i * 30) * DEG);

    let bestChoice = null;
    let bestScore = -Infinity;

    // Plano cinematográfico bajo (2.2 m) preferido; si queda tapado se prueban alturas y distancias mayores
    const lifts = [2.2, 5.5, 11];
    const distMul = [1, 1.45];
    for (const dm of distMul) for (const lift of lifts) for (const ang of candidateAngles) {
      const cx = clamp(fx + Math.sin(ang) * dist * dm, -half, half);
      const cz = clamp(fz + Math.cos(ang) * dist * dm, -half, half);
      const gh = E.alturaEn(esc, cx, cz);
      const camGround = Math.max(gh, waterActive ? waterLvl + 0.6 : -1e6);
      const cy = camGround + lift;

      const losPenalty = evaluateLineOfSightPenalty(E, esc, escena, THREE, focal, cx, cy, cz, fx, lookY, fz);
      const waterPenalty = (waterActive && gh < waterLvl) ? 35 : 0;
      const heightDiffPenalty = Math.abs(gh - fGround) * 0.45;
      const score = 100 - losPenalty - waterPenalty - heightDiffPenalty - (lift - 2.2) * 1.2 - (dm - 1) * 8;

      if (score > bestScore) {
        bestScore = score;
        bestChoice = { cx, cy, cz };
      }
    }

    const chosen = bestChoice || { cx: fx + 18, cy: safeGround(fx + 18, fz + 18) + 2.2, cz: fz + 18 };
    return {
      preset: 'hero',
      pos: [round2(chosen.cx), round2(chosen.cy), round2(chosen.cz)],
      lookAt: [round2(fx), round2(lookY), round2(fz)]
    };
  }

  if (key === 'aerial' || key === 'overview' || key === 'top') {
    const pts = [];
    for (const el of esc.elementos || []) {
      const def = E.TIPOS && E.TIPOS[el.tipo];
      if (def && def.forma === 'area' && el.tipo !== 'pueblo') continue;
      if (el.tipo === 'fauna') continue;
      pts.push({ x: el.x, z: el.z, r: E.radioElemento(el) });
    }
    let minX = -tam * 0.22, maxX = tam * 0.22, minZ = -tam * 0.22, maxZ = tam * 0.22;
    if (pts.length) {
      minX = Infinity; maxX = -Infinity; minZ = Infinity; maxZ = -Infinity;
      for (const p of pts) {
        minX = Math.min(minX, p.x - p.r);
        maxX = Math.max(maxX, p.x + p.r);
        minZ = Math.min(minZ, p.z - p.r);
        maxZ = Math.max(maxZ, p.z + p.r);
      }
    }
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const span = clamp(Math.max(maxX - minX, maxZ - minZ, tam * 0.30), 48, tam * 0.92);
    const groundC = safeGround(cx, cz);
    const horiz = span * 0.82;
    const elev = horiz; // 45 grados exactos
    const ang = 34 * DEG;
    const px = cx + Math.sin(ang) * horiz;
    const pz = cz + Math.cos(ang) * horiz;
    const py = Math.max(groundC + elev, safeGround(px, pz) + 18);

    return {
      preset: 'aerial',
      pos: [round2(px), round2(py), round2(pz)],
      lookAt: [round2(cx), round2(groundC + 4), round2(cz)]
    };
  }

  if (key === 'walk_start' || key === 'walk' || key === 'eye_level') {
    const roads = (esc.caminos || []).filter(c => c.tipo !== 'riachuelo' && c.puntos && c.puntos.length >= 2);
    // Preferente: a pie desde el punto de inicio, mirando a lo largo del camino que sale de él (o al POI focal)
    const spawnEl = (esc.elementos || []).find(e => e.tipo === 'inicio');
    if (spawnEl) {
      const g0 = safeGround(spawnEl.x, spawnEl.z);
      let tx = focal ? focal.x : 0, tz = focal ? focal.z : 0;
      for (const r of roads) {
        const a = r.puntos[0], b = r.puntos[r.puntos.length - 1];
        const fromA = Math.hypot(a.x - spawnEl.x, a.z - spawnEl.z) < 14;
        const fromB = Math.hypot(b.x - spawnEl.x, b.z - spawnEl.z) < 14;
        if (!fromA && !fromB) continue;
        const far = fromA ? b : a;
        const d = Math.hypot(far.x - spawnEl.x, far.z - spawnEl.z) || 1;
        const look = Math.min(d, 60);
        tx = spawnEl.x + (far.x - spawnEl.x) / d * look;
        tz = spawnEl.z + (far.z - spawnEl.z) / d * look;
        break;
      }
      const g1 = safeGround(tx, tz);
      return {
        preset: 'walk_start',
        pos: [round2(spawnEl.x), round2(g0 + 1.7), round2(spawnEl.z)],
        lookAt: [round2(tx), round2(Math.max(g1, g0) + 2.4), round2(tz)]
      };
    }
    if (roads.length) {
      let bestRoad = roads[0];
      let bestLen = 0;
      for (const r of roads) {
        const l = typeof E.largoCamino === 'function' ? E.largoCamino(r) : 0;
        if (l > bestLen) { bestLen = l; bestRoad = r; }
      }
      const samples = typeof E.muestrearCamino === 'function' ? E.muestrearCamino(bestRoad, 2.5) : bestRoad.puntos;
      if (samples && samples.length >= 2) {
        const iStart = Math.min(samples.length - 2, Math.max(0, Math.floor(samples.length * 0.14)));
        const iLook = Math.min(samples.length - 1, Math.max(iStart + 1, Math.floor(samples.length * 0.56)));
        const p0 = samples[iStart];
        const p1 = samples[iLook];
        const g0 = safeGround(p0.x, p0.z);
        const g1 = safeGround(p1.x, p1.z);
        return {
          preset: 'walk_start',
          pos: [round2(p0.x), round2(g0 + 1.7), round2(p0.z)],
          lookAt: [round2(p1.x), round2(g1 + 2.1), round2(p1.z)]
        };
      }
    }

    const spawn = (esc.elementos || []).find(e => e.tipo === 'inicio');
    if (spawn) {
      const tx = focal ? focal.x : 0;
      const tz = focal ? focal.z : -20;
      const g0 = safeGround(spawn.x, spawn.z);
      const g1 = safeGround(tx, tz);
      return {
        preset: 'walk_start',
        pos: [round2(spawn.x), round2(g0 + 1.7), round2(spawn.z)],
        lookAt: [round2(tx), round2(g1 + 2.5), round2(tz)]
      };
    }

    const fx = focal ? focal.x : 0;
    const fz = focal ? focal.z : 0;
    const dist = focal ? clamp(E.radioElemento(focal) + 14, 14, 34) : 20;
    const px = fx + dist * 0.35;
    const pz = fz + dist * 0.93;
    const g0 = safeGround(px, pz);
    const g1 = safeGround(fx, fz);
    return {
      preset: 'walk_start',
      pos: [round2(px), round2(g0 + 1.7), round2(pz)],
      lookAt: [round2(fx), round2(g1 + 2.6), round2(fz)]
    };
  }

  throw new Error(`WorldAPI.setCamera: preset desconocido "${presetName}". Usa "hero", "aerial", "walk_start" o { pos: [x,y,z], lookAt: [x,y,z] }.`);
}

// Comprueba si el centro del mapa recibe luz solar directa (elevación solar + bloqueo topográfico)
function checkDirectSunlightOnCenter(E, esc, escena) {
  const amb = esc.ambiente || {};
  const hora = amb.hora == null ? 13 : Number(amb.hora);
  const t = (hora - 6) / 12;
  const elevDeg = Math.sin(t * Math.PI) * 70;
  const sunInt = amb.intensidadSol == null ? 1.0 : Number(amb.intensidadSol);

  if (sunInt <= 0.08) {
    return { lit: false, reason: 'La intensidad solar (sunIntensity) está prácticamente apagada.' };
  }
  if (elevDeg < 4) {
    return { lit: false, reason: `El sol está bajo el horizonte o muy bajo (${round2(elevDeg)}°, hora ${round2(hora)}h).` };
  }

  // Vector hacia el sol: usar dirSol vivo si existe o calcularlo desde hora y acimutSol
  let sx, sy, sz;
  if (escena && escena.dirSol && Number.isFinite(escena.dirSol.x)) {
    const l = Math.hypot(escena.dirSol.x, escena.dirSol.y, escena.dirSol.z) || 1;
    sx = escena.dirSol.x / l;
    sy = escena.dirSol.y / l;
    sz = escena.dirSol.z / l;
  } else {
    const azimDeg = 30 + (t - 0.5) * 160 + (Number(amb.acimutSol) || 0);
    const phi = (90 - elevDeg) * DEG;
    const theta = azimDeg * DEG;
    sx = Math.sin(phi) * Math.sin(theta);
    sy = Math.cos(phi);
    sz = Math.sin(phi) * Math.cos(theta);
  }

  if (sy <= 0.06) {
    return { lit: false, reason: `Ángulo solar demasiado rasante sobre el centro (${round2(Math.asin(clamp(sy, -1, 1)) * RAD2DEG)}°).` };
  }

  const horizLen = Math.hypot(sx, sz);
  if (horizLen < 0.01) return { lit: true };
  const ux = sx / horizLen;
  const uz = sz / horizLen;
  const tanElev = sy / horizLen;
  const half = esc.terreno.tam * 0.5 - 4;
  const hCenter = E.alturaEn(esc, 0, 0) + 1.2;

  for (let d = 12; d <= half; d += 12) {
    const px = ux * d;
    const pz = uz * d;
    if (Math.abs(px) > half || Math.abs(pz) > half) break;
    const rayY = hCenter + d * tanElev;
    const terrainY = E.alturaEn(esc, px, pz);
    if (terrainY > rayY + 1.5) {
      return {
        lit: false,
        reason: `El relieve a ${d} m hacia el sol proyecta sombra directa sobre el centro del mapa (prueba ajustar sunAzimuth o timeOfDay).`
      };
    }
  }
  return { lit: true };
}

// --- Esquema JSON autodescriptivo para agentes IA ---
const TIPOS_BP = [
  'stone_arch', 'fountain', 'portal', 'shrine', 'waterfall', 'windmill', 'waterwheel', 'lighthouse', 'boat', 'stained_glass', 'totem', 'house', 'village_cluster', 'ruin', 'watchtower', 'gate', 'guardian_statue',
  'stone_circle', 'campfire', 'chest', 'tree', 'forest', 'garden', 'flower_meadow', 'outcrop', 'structure', 'lake', 'cave', 'dungeon', 'bridge', 'crystals', 'lava_vent', 'wildlife', 'asset', 'set', 'spawn'
];
const NATIVOS_JUEGO = new Set(['trampolin', 'geiser', 'tirolina', 'potenciador', 'checkpoint', 'meta', 'moneda', 'gema', 'peligro', 'cartel', 'luz', 'antorcha', 'roca', 'rocas', 'riscos', 'trigger', 'zona', 'enemigo']);
const ARBOLES_EN = { liquidambar: 'sweetgum, otoñal', pinsapo: 'fir', pino_pinonero: 'stone pine', palmera_datilera: 'date palm', cerezo: 'cherry blossom', almendro: 'almond', roble_real: 'oak', abedul_real: 'birch', sauce_lloron: 'weeping willow', arce_rojo: 'red maple', olivo: 'olive', cipres: 'cypress', pino_acantilado: 'cliff pine', pino_mediterraneo: 'pine' };
function arbolesParaIA(E) {
  const l = ((E && E.ESPECIES) || []).map(e => e[0]).filter(k => !/^(roble|pino|abeto|abedul|palmera)$|sencill/.test(k)); // sin los sencillos: hay uno bueno de cada
  return 'para species en tree y forest (mixto = los propios del bioma): ' + l.map(k => ARBOLES_EN[k] ? `${k} (${ARBOLES_EN[k]})` : k).join(' | ');
}

export function getBlueprintSchema(E) {
  const nativeBiomes = E && E.BIOMAS ? Object.keys(E.BIOMAS) : ['templado', 'desierto', 'tropical', 'nevado', 'volcanico', 'otono'];
  const nativeRocks = E && E.ROCAS_PARED ? E.ROCAS_PARED.map(r => r[0]) : ['auto', 'mezcla', 'granito', 'gris', 'musgo', 'estratos', 'ocre', 'oscura', 'nevada', 'roca'];
  const nativeCliffs = E && E.FORMACIONES_ACANTILADO ? E.FORMACIONES_ACANTILADO.map(f => f[0]) : ['auto', 'caliza_estratificada', 'granito_anguloso', 'basalto_columnar', 'volcanica_obsidiana', 'ninguna'];

  const skyboxPresets = Object.values(SKYBOX_PRESETS).map(p => ({
    id: p.id,
    label: p.label,
    mode: p.mode,
    texture: p.texture,
    fogColor: p.fogColor,
    horizonHeight: p.horizonHeight,
    defaultTimeOfDay: p.defaultTimeOfDay,
    defaultFogDensity: p.defaultFogDensity
  }));

  return {
    version: WORLD_API_VERSION,
    description: 'Esquema semántico compacto de window.WorldAPI para generar, parchear, fotografiar y auditar escenarios 3D editables (.escenario.json).',
    coordinates: 'Metros con el origen en el centro del mapa: x crece al este, z crece al sur (norte = z negativa), de -size/2 a size/2. rotation en grados: 0 mira al sur (+z), 90 al este (+x), 180 al norte, 270 al oeste.',
    preciseWorkflow: [
      '1. Relieve: loadBlueprint con size, res, terrain (zones con pos en metros) y water, sin pois.',
      '2. Medir: surveyTerrain() y captureMap(); findSites() y probe() para elegir coordenadas reales.',
      '3. Por fases con patch: water y lagos, luego paths, luego lugares principales con pos exacta, luego detalle pequeño y paint.',
      '4. Revisar cada fase: getSceneReport() y captureViews(["map", "hero", "walk_start"]); corregir por id.'
    ],
    methods: {
      'WorldAPI.getBlueprintSchema()': 'Devuelve este esquema autodescriptivo y un blueprint de ejemplo mínimo.',
      'WorldAPI.loadBlueprint(blueprintJson)': 'Valida y genera un mundo completo editable. Devuelve { ok, report } o { ok: false, error }.',
      'WorldAPI.patch(partialJson)': 'Modifica atmósfera, skyboxPreset, rockStyle, bioma, water, vegetación y POIs sin regenerar el mundo: updatePois: [{ id, …solo lo que cambia }], addPois: [{ id, type, … }], removePois: [id]. Lo que no nombras se queda igual. paths sustituye TODOS los caminos; addPaths añade. terrainZones retoca el relieve ya hecho (mismas zonas que terrain.zones; objetos y caminos se recolocan). place repite objetos por relaciones. paint pinta suelo y vegetación. Devuelve { ok, report }.',
      'WorldAPI.surveyTerrain({ cells, center, size })': 'Mapa de alturas en texto con agua, laderas y paredes (cells 4..64, defecto 16; center y size amplían una zona). Úsalo antes de colocar nada.',
      'WorldAPI.probe(punto | [puntos] | { from, to, step })': 'Mide altura, pendiente, agua, material y vegetación en puntos exactos, o el perfil entre dos puntos (desnivel, pendiente máxima, si cruza agua).',
      'WorldAPI.findRoute({ from, to, via, width, maxSlope })': 'Busca un camino sin cuestas entre dos puntos o POIs, rodeando agua, paredes y objetos. Devuelve { points, length, maxSlope, ok, bridges } sin tocar el mundo, o null si no se llega por tierra. Para trazarlo directamente: paths[].route "gentle". Para cambiar un camino ya hecho: patch({ updatePaths: [{ id, route: "gentle" }] }) o con points.',
      'WorldAPI.findSites({ kind, near, within, count, radius, maxSlope, minHeight, length })': `Busca sitios libres. kind: ${SITE_KINDS.join(' | ')}. flat = explanada de radius m; cliff = pie de una pared de minHeight m con su rotation (realisticWaterfall: true si admite cascada realista); shore = orilla; summit = cima; river = points de un cauce de length m con pendiente suave (admite rápidos realistas).`,
      'WorldAPI.captureMap({ center, size, grid, width })': 'Plano cenital con cuadrícula en metros, curvas de nivel, agua, caminos y objetos con su id: { dataUrl, legend, … }. También vale el preset "map" en captureViews.',
      'WorldAPI.loadHeightImage(src, { min, max, cells, invert, smooth, pos, size, soft, apply })': 'Async. Convierte una imagen de alturas (blanco = max, negro = min, en metros; ruta del sitio, data URL, archivo o canvas) en una zona heightmap: { zone, … }. Pon zone en terrain.zones de loadBlueprint, o usa apply: true para aplicarla al mundo actual. cells = detalle (8..257, defecto 129). Las partes transparentes no tocan el terreno.',
      'WorldAPI.getCurrentBlueprint()': 'Devuelve una copia del último Blueprint aplicado en memoria.',
      'WorldAPI.getAssetCatalog(filter)': 'Devuelve el catálogo CC0 registrado (Poly Haven curado + modelos locales .glb/.gltf).',
      'WorldAPI.registerAsset(id, config)': 'Registra un modelo local (assets/models/… o URL) o un asset de Poly Haven reutilizable en blueprints.',
      'WorldAPI.searchPolyHaven(type, opts)': 'Async. Consulta en directo la API CC0 de Poly Haven (models | textures | hdris).',
      'WorldAPI.setCamera(presetOrConfig)': 'Posiciona la cámara en "hero", "aerial", "walk_start" o { pos: [x,y,z], lookAt: [x,y,z] }.',
      'WorldAPI.captureViews(presets, options)': 'Async. Oculta UI, fuerza render WebGL/EffectComposer y devuelve [{ preset, dataUrl }].',
      'WorldAPI.getSceneReport()': 'Devuelve informe compacto con POIs, pendientes, draw calls, triángulos, vegetación, FPS medios y warnings. Cada warning trae code, message, at [x, z] y, si se puede arreglar solo, fix: un parche listo para WorldAPI.patch(w.fix). captureMap los marca con números rojos. Avisa de caminos empinados o cortados por el agua, objetos en el paso, bases en el aire, puentes que no cruzan nada o quedan cortos, cascadas sin pared, ríos cuesta arriba, salidas bloqueadas y cámaras enterradas.',
      'WorldAPI.registerSkyboxPreset(id, cfg)': 'Registra un preset local adicional de skybox/niebla/horizonte en el registro interno.'
    },
    properties: {
      name: { type: 'string', default: 'Mundo Blueprint' },
      size: { type: 'number', range: [128, 2048], default: 320, description: 'Tamaño del mapa en metros.' },
      res: { type: 'enum', values: [65, 129, 257, 385, 513], default: 257, description: 'Puntos por lado de la rejilla de alturas y pintura. Detalle = size / (res − 1): 320 m con 257 → 1,25 m; con 513 → 0,6 m (más preciso y más pesado).' },
      biome: {
        type: 'enum',
        nativeValues: nativeBiomes,
        aliases: ['temperate', 'forest', 'bosque', 'arid', 'arido', 'desert', 'alpine', 'alpino', 'snow', 'fantasy', 'fantasia', 'pandora', 'tropical', 'volcanic', 'autumn'],
        default: 'templado'
      },
      skyboxPreset: {
        type: 'enum',
        values: Object.keys(SKYBOX_PRESETS),
        registry: skyboxPresets,
        default: 'dynamic_day',
        note: 'Extensible con WorldAPI.registerSkyboxPreset(id, { mode, texture, fogColor, horizonHeight }).'
      },
      water: {
        type: 'object',
        description: 'Agua general (mar / nivel). Se aplica después del preset de terreno.',
        properties: {
          active: { type: 'boolean' },
          level: { type: 'number', description: 'Nivel del agua en metros.' },
          color: { type: 'string', description: 'Color del agua (#rrggbb).' },
          ocean: {
            type: 'boolean|object', default: false,
            description: 'Mar oceánico con oleaje FFT (Ultra Water): true, o { windSpeed: 0.5–30 m/s (por defecto sale de atmosphere.wind), windDirection: grados, choppiness: 0–1.5, swell: 0–1.5 }. Las olas se amansan en lo somero y hacen espuma en las crestas y la orilla. Solo visual: la física usa el nivel plano. Sin WebGL2 + EXT_color_buffer_float, agua clásica.'
          }
        }
      },
      rockStyle: {
        type: 'enum | object',
        values: ['auto', 'granite', 'limestone', 'mossy', 'stratified', 'sandstone', 'slate', 'basalt', 'volcanic', 'obsidian', 'snowy', 'mixed', 'none'],
        nativeWallRocks: nativeRocks,
        nativeCliffFormations: nativeCliffs,
        default: 'auto'
      },
      atmosphere: {
        type: 'object',
        description: 'También se admiten sus campos directamente en la raíz por compatibilidad.',
        fields: {
          timeOfDay: { type: 'number (0..24) | string', default: 15.8 },
          sunAzimuth: { type: 'number (0..360)', default: 28 },
          exposure: { type: 'number (0.25..2.2)', default: 1.0 },
          sunIntensity: { type: 'number (0..2.5)', default: 1.0 },
          ambientLight: { type: 'number (0..2.5)', default: 1.0, note: 'light that fills the shadows: 1 = clear shadows, 0.5-0.7 = dramatic, above 1 = washed out' },
          fogDensity: { type: 'number (0..1)', default: 0.25 },
          color: { type: 'number (0..1.5)', default: 1.0, description: 'Color del mundo entero: 0 = blanco y negro, 0.5 = apagado y triste, 1 = normal, 1.3 = vivo, de cuento.' },
          clouds: { type: 'number (0..1)', default: 0.42 },
          weather: { type: 'enum', values: ['clear', 'rain', 'storm', 'snow', 'dust', 'ash', 'fireflies'], default: 'clear' },
          weatherIntensity: { type: 'number (0..1)', description: 'Intensidad de la lluvia, nieve, polvo…' },
          wind: { type: 'number (0..1)', description: 'Viento: mueve la vegetación, la lluvia y las olas del mar.' },
          realisticWeather: { type: 'boolean', default: false, description: 'Lluvia, nieve y rayos de AllWeatherJS (gotas que chocan con el suelo, no caen bajo techo, trueno con retraso). Combínalo con skyboxPreset "volumetric_clouds" para nubes 3D que siguen al clima.' }
        }
      },
      terrain: {
        type: 'object',
        fields: {
          preset: { type: 'enum', values: ['valley_cliff', 'highlands', 'cove', 'island', 'plains', 'archipelago'], nativeValues: ((E && E.TIPOS_TERRENO) || []).map(t => t[0]), default: 'valley_cliff', description: 'También admite los nativeValues (relieve en bruto, sin zona central allanada). Con paredes casi verticales, buenas para waterfall realistic: tepuis, mesas, canones, desfiladero.' },
          seed: { type: 'integer', default: 42 },
          height: { type: 'number (4..160 m, opcional)', description: 'Altura del relieve generado. Sin él sale del tamaño del mapa y reliefScale.' },
          scale: { type: 'number (m, opcional)', description: 'Tamaño de las formas del relieve: más grande, más suave.' },
          baseSize: { type: 'number (m, opcional)', description: 'Para agrandar un mapa ya hecho sin mover nada: pon aquí el size que tenía, sube size y sube res en la misma proporción (512 con 257 → 768 con 385). Lo de dentro sale idéntico y alrededor queda tierra nueva para más zonas, pois y paths.' },
          undulation: { type: 'number (0..2) o { amount, size (m de loma a loma, 52), calm: [{ pos: {x, z}, radius }] }', default: 0, description: 'Lomas y hondonadas suaves para que los llanos no parezcan una mesa (1 ≈ ±2 m). Ponlo en casi cualquier mapa con llanos. calm: sitios que siguen llanos (pueblos grandes que no sean organic, arenas, lagos). Van antes que zones: una plateau o flatten las tapa.' },
          reliefScale: { type: 'number', range: [0.3, 2.0], default: 1.0 },
          snowLine: { type: 'number (m, opcional)', description: 'Cota de nieve. Por defecto solo el bioma nevado tiene nieve en cumbres.' },
          zones: {
            type: 'array (opcional)',
            itemShape: {
              pos: '{ x, z } en metros (exacto; tiene prioridad sobre zone)',
              zone: 'north_cliff | central_plain | south_bay | ... (si no das pos)',
              mode: 'raise | lower | flatten | cliff | plateau | canyon | terrace | smooth | ramp | ridge | valley | coast | island | heightmap',
              points: '[[x, z] o [x, z, cota], …] para dibujar ridge, valley, coast e island: curva suave que pasa por todos los puntos. Con cota (m), la cresta o el fondo pasa exactamente por esa altura',
              ridge: 'cresta por points: width (m de pie a pie), height (m que sube si los puntos no llevan cota), profile round | sharp | cliff, irregular 0..0.5, closed (anillo)',
              valley: 'valle por points: width, floor (m de fondo plano), depth (m, si no hay cota), profile, irregular. Ideal antes de un river: da cotas que bajen',
              coast: 'costa por points: sea = rumbo ("south", "northeast"…) o un punto [x, z] dentro del mar; closed: true sin sea = todo el mapa es mar menos lo de dentro. depth (m de fondo), shelf (m hasta llegar a ese fondo), beach (m de playa), height (m de la tierra sobre el agua tras la playa), level (cota del agua; por defecto water.level). Necesita water: { active: true, level }',
              island: 'como coast, con points cerrados: añade una isla en un mar que ya existe, sin tocar lo demás (depth, shelf, beach, height)',
              heightmap: 'heights: [[…], …] cotas en metros, filas de norte a sur y columnas de oeste a este (null = no tocar), sobre pos y size (m o [ancho, largo]; por defecto todo el mapa), soft (m de borde que se funde)',
              radius: 'metros (> 1.2; mínimo 8) o fracción de medio mapa (<= 1.2)',
              height: 'metros que sube o baja (raise, lower, cliff, plateau, canyon)',
              targetHeight: 'cota final exacta en metros (mode flatten)',
              talud: '0.05–0.6 (anchura del talud, fracción del radio; 0.05 = pared casi vertical en cliff y plateau)',
              irregular: '0–0.25 (borde irregular, defecto 0.1)',
              step: 'altura de cada escalón en m (mode terrace)',
              strength: '0.1–1 (mode smooth)',
              to: '{ x, z } destino de una rampa (mode ramp, que sale de pos)',
              fromHeight: 'cota de salida de la rampa (opcional)', toHeight: 'cota de llegada de la rampa (opcional)',
              width: 'anchura de la rampa en m',
              afterPaths: 'boolean (lo pone el propio Blueprint guardado: la zona se aplica después de los caminos)'
            },
            note: 'Se aplican en orden, una sobre otra. Con patch usa terrainZones.'
          }
        }
      },
      pois: {
        type: 'array',
        itemShape: {
          id: 'string (identificador único para paths y patch)',
          type: TIPOS_BP,
          wildlifeSpecies: `species para wildlife (animales). Manadas vivas que pastan, pasean y huyen de quien se acerca: ${nombresAnimales(E).join(' | ')}; en el aire o el agua: birds | bats | fireflies | fish`,
          count: 'solo wildlife: cuántos (defecto, la manada normal de la especie; máx. 24)',
          temper: 'solo wildlife: shy (huyen) | tame (se quedan). Defecto: los salvajes huyen y los de granja no',
          hunt: 'solo wildlife con depredadores (wolf, fox, lynx): persiguen de vez en cuando a ciervos, conejos… que tengan cerca. Defecto true; false = no cazan',
          zone: 'center | north_cliff | south_meadow | east_hill | west_grove | north_ridge | south_coast | northeast | northwest | southeast | southwest | near:<poi_id>',
          pos: '{ x, z } o [x, z] en metros (recomendado para precisión; opcional si usas zone)',
          yOffset: 'number opcional (m por encima del terreno; negativo lo hunde)',
          snapToCliff: 'boolean (waterfall y cave: true por defecto, se mueven al pie de la pared más cercana; false = pos exacta)',
          levelGround: 'boolean (allanar el terreno bajo el objeto; por defecto en edificios y monumentos)',
          levelRadius: 'number opcional (m que se allanan)',
          relativeTo: '<poi_id> o [x, z]: coloca respecto a otro objeto (que vaya antes en la lista) con front | back | left | right en m desde el punto de vista de ese objeto; hereda su rotation',
          faceTo: '<poi_id> o [x, z]: lo orienta hacia ahí',
          exact: 'boolean: deja el objeto justo en pos aunque roce con otro (por defecto se aparta y avisa)',
          set: `type "set" = conjunto prefabricado que se coloca entero con pos, rotation y scale: kind ${Object.entries(CONJUNTOS).map(([k, c]) => `${k} (${c.n})`).join(' | ')}, o uno tuyo de sets. Crea POIs sueltos (id, id_2, …); en patch, mover, girar o quitar por ese id afecta a todo el conjunto`,
          distance: 'number (m, con zone near:<id>)', angle: 'number (grados, con near: 0 este, 90 sur)',
          scale: 'number (0.25..4, defecto 1)',
          rotation: 'number (grados Y)',
          remove: 'boolean opcional en patch(): si es true, elimina completamente el POI (malla, colisionadores y referencia)',
          style: 'string opcional (ej. mossy, monumental, tall, wide, guardian, druid, arcano...)',
          species: 'string. En wildlife: deer, fox, wolf, sheep… (lista en wildlifeSpecies). En tree/forest: ver treeSpecies',
          treeSpecies: arbolesParaIA(E),
          poiProps: Object.assign({ note: 'opciones de cada type con su valor normal entre paréntesis; se escriben en el propio POI o en props. Un valor que no existe se cambia por el normal y sale en warnings' }, ayudaPois(E, POI_SPECS, TIPOS_BP, new Set(['village_cluster', 'dungeon', 'garden', 'flower_meadow', 'outcrop', 'structure', 'wildlife', 'asset', 'spawn', 'lake']))),
          nativeTypes: 'también valen como type los elementos de juego del editor: ' + Object.keys(E && E.TIPOS || {}).filter(k => NATIVOS_JUEGO.has(k)).join(' | '),
          outcropStyle: 'outcrop (afloramiento rocoso GeoloJS): style = roca, form = forma. sandstone: wall | shelf | pillar | mesa | sea_stack · limestone: wall | mesa | sea_stack · granite: wall | tor | sea_stack · gohrisch: wall | alcove · basalt: columns | causeway | sea_stack. Sin style, cada forma toma su roca normal (sea_stack y columns basalto, tor granito, mesa arenisca). props: size (escala), rubble 0..1 (piedras caídas al pie, en +z local; no en sea_stack), sink 0..1. rotation orienta la cara libre',
          outcropForms: { sea_stack: 'farallón con piedras alrededor: ponlo DENTRO del mar o de un lago, cerca de la costa (se apoya solo en el fondo y asoma; no da aviso de sumergido). Con size 2 mide 21 m de ancho y 13 de alto; 2 o 3 de tamaños distintos quedan mejor que uno', tor: 'torre de bloques redondeados de granito, para cimas, páramos y dehesas; size 2 ≈ 19 m de ancho y 11 de alto', columns: 'pared de columnas de basalto (órgano), para volcán, costa o cascada; size 2 ≈ 20 × 11 m, cara libre hacia +z', causeway: 'calzada de columnas bajas que se puede pisar, para la orilla del mar: ponla a medias en el agua (asoma sola); size 2 ≈ 17 m de ancho y 4 de alto', mesa: 'mesa de cima plana, para desierto y cañones; size 2 ≈ 34 m de ancho y 10 de alto, size 4 para que mande en el horizonte', note: 'pesan más que una pared (de 6.000 a 13.000 triángulos de cerca): de 3 a 6 por mapa' },
          waterfallRealistic: 'realistic: true en un waterfall = un solo salto, sin escalones, con la poza de WateryJS (refracción y reflejos). Luce más en una pared casi vertical. Solo lleva esa poza la cascada realista más cercana a la cámara y si no toca un río, un lago o el mar (entonces sigue el agua de estos).',
          dungeon: 'type "dungeon" = entrada de piedra a una mazmorra enorme bajo el mapa, aparte del relieve (no necesita acantilado): salas, pasillos, puertas, escaleras entre pisos, llave, cofres y salón final. props: { rooms: 4..240 (30), floors: 1..6 (2), seed, style: crypt | mine | marble_temple | prison | volcanic | mossy_ruin, roomSize: small | normal | large | huge (o un número 0.7..2.2), ceilingHeight: low | normal | high, cathedrals: 0..3 (naves de ~34 m de alto, 79 m de largo, con vidrieras: se entra por una tribuna y se baja por una escalinata; la del último piso es el salón final; úsala si piden algo grandioso), wall, floor, ceiling, corridorWall, corridorFloor, corridorCeiling (ver dungeonMaterials), fire: natural | golden | red | blue | green | violet, roomTypes: { boss | crypt | columns | chapel | ossuary | storeroom | statues | pit | treasure | entrance: { width: [min, max], length: [min, max], height (hasta 10.8), weight (cuántas salen; 0 = ninguna) } } }. Deja libres unos metros delante de la puerta (mira hacia rotation) y lleva hasta ahí un path',
          dungeonMaterials: 'para wall/floor/ceiling/corridor* de un dungeon: ' + Object.keys(MAZMORRA_EN.materiales).join(' | '),
          lake: 'radius (m, el agua llega a 1,25 × radius) y props: { nivel: metros del agua sobre el suelo del centro, color, congelada }',
          lakeBasin: 'Un lake excava su vaso al cargar. waterDepth = metros de agua en el centro (por defecto, según el radio); keepCliffs: true conserva las paredes que toque (lago al pie de una cascada); carveBasin: false no excava (úsalo solo si el relieve ya trae el hueco).',
          village: 'props de village_cluster: { style: andaluz | european | l2_fantasy | frontier | fortified | trade | dwarven | elven, size: 2 (aldea) .. 5 (ciudadela), seed, layout: organic (por defecto: calles orgánicas, plazuelas, huertos, corrales, lavadero, lonja, granero, molino, cementerio, parque, vecinos y ganado) | blocks | rows | classic, form (solo organic): auto | hamlet | main_street | radial | rings | hillside | fortress (una fortaleza sola, sin pueblo: recinto amurallado, torre del homenaje, palacio, cuartel, establo, herrería, granero y patio de armas de unos 90 m con size 3; siempre lleva muralla, explana su cerro, abre puerta donde llega cada path y respeta lo que pongas dentro: dungeon, shrine, campfire, statue…; con castle: tower solo la torre, con castle: none solo el recinto), walls: bool, gardens: bool, lamps: bool, people: bool (vecinos y ganado; false si el juego pone los suyos), festive: bool (banderines), houseDensity 0..100, treeDensity 0..100, maxFloors 1..3, buildings 0..10 (cuántos edificios singulares: taberna, herrería, gremio, lonja, granero, molino…), roadWidth 5..10 (m de la calle principal), curve 0..14 (lo que serpentean las calles), paving: auto | style | cobblestone | square_tiles | gravel | rocky | mossy | rustic | dusty | ancient | flagstone | broken, fences: bool (cercas, tapias y setos de las parcelas, según el estilo), furniture: bool (macetas, barriles, bancos, letreros, carros y puestos), stalls: bool (solo los puestos del mercado), magic: bool (cristales mágicos), houses: varied (por defecto y lo mejor con organic: casas distintas según el estilo, con soportales, balcones, galerías, buhardillas, entramado e hiedra) | half_timbered | log_cabin | wooden | stone | mixed | models (repiten un modelo), houseVariety: high | free | aligned (solo blocks, rows y classic), plaza: round | arcaded (rectangular con soportales) | triangular | stepped (la iglesia sobre una escalinata), wallStyle (con walls: true): classic (la redonda de siempre) | auto (la que va con style; lo recomendado) | ashlar | rubble (galerías de madera) | rammed_earth (alcazaba) | palisade | marble (torres esbeltas) | cyclopean | brick; todas menos classic se ciñen a las casas y abren puerta donde llega cada path, moat: bool (foso con agua y puentes en las puertas; pide walls y un wallStyle que no sea classic, y un terreno sin mucha cuesta), castle: none | tower (torre señorial) | castle (con patio, torre del homenaje y adarve; con size 3 o más), stream: none | brook (un arroyo con piedras y cañas) | canal (canal de piedra; pide un terreno fino, size / (res − 1) < 2,8 m: en mapas grandes, brook): agua que nace en un arca de piedra y cruza el pueblo, con un puente en cada calle; excava su cauce solo y no se combina con moat, church: classic | auto (la del estilo) | romanesque (ábside y torre) | gothic (aguja y contrafuertes) | domed (gran cúpula y dos torres) | hermitage (ermita encalada con espadaña) | stave (de madera, con tejados en escalera), avenue: none | trees | hedges | flowers (la calle principal con franjas plantadas a los dos lados, árboles y bancos), richSides: bool (casas con ventanas floridas, trepadoras, leñeras y chimeneas también en los costados), turn: grados que gira el pueblo entero (rotation no lo gira) }. Con updatePois en un patch basta con dar las props que cambian. Para un pueblo bonito pon stream, church: auto, avenue y richSides: true. Un río grande que lo cruce, el relieve y la hora no van aquí: son paths, terrain y atmosphere del mapa. Los paths con from/to a su id se enganchan solos a sus calles. Ocupa un cuadrado de lado max(240, 214 + 28·size) m: déjale sitio',
          roadGates: 'roadGates: true (en props) en un village_cluster amurallado = la muralla abre sus puertas justo donde la cruzan los paths. Pónselo siempre que un path entre en el pueblo; sin él, las puertas siguen sus calles y un path puede acabar contra el muro',
          lakeRealistic: 'realistic: true en un lake = agua realista de WateryJS (refracción del fondo, cáusticas, reflejos, espuma en la orilla y vista bajo el agua; como mucho 4 lagos a la vez, los más cercanos a la cámara; sin WebGL2 con búferes en coma flotante se ve el agua clásica). La física no cambia.',
          structureKind: 'kind para structure (construcciones KonstruktJS que siguen el terreno y el agua): valla_estacas | valla_troncos | cerca_zigzag | empalizada | seto | cercado_puerta | muro_piedra_seca | muro_sillares | muro_gaviones | muro_bancal | portada_verja | arcada_ruina | puente_piedra | puente_arco_madera | puente_cubierto | puente_colgante_tablas | pasarela | pasaderas | pergola | cenador | templete | pabellon | invernadero | mercado | fuente_piedra | escalinata | laberinto (o el id de KonstruktJS: picket, dryStone, archBridge, gazebo, rotunda…). props: length (m, a lo largo del eje x local; diámetro en cenador/templete), width, height, curve (flecha en m), finish photo|procedural. Los puentes miden el agua: ponlos cruzando el río con rotation',
          gardenStyle: 'style para garden/flower_meadow (plantas WeedsJS): vegetable | cottage | wildflowers | sunflowers | ferns | spring_wood | wetland | roadside (props: radius, density, maturity 0..1, wind 0..2, orientation°)',
          assetId: 'string opcional para type: "asset" (ID registrado en AssetRegistry o Poly Haven: rock_moss_set_01, rock_moss_set_02, boulder_01, namaqualand_boulder_02, wine_barrel_01, wooden_crate_01, street_lamp_01, wooden_lantern_01, painted_wooden_bench, wooden_picnic_table). Colecciones de juegos: ' + ASSETS_COLECCION.map(m => `${m.id} (${m.nombre})`).join(', '),
          polyHavenId: 'string opcional para type: "asset" (carga en directo desde Poly Haven CC0 1K glTF sin API key)',
          targetHeight: 'number opcional en metros para type: "asset" (normaliza y apoya la base en y = 0)',
          resolution: 'string opcional para type: "asset" ("1k" por defecto o "2k")',
          props: 'object opcional con propiedades avanzadas del constructor'
        }
      },
      place: {
        type: 'array (opcional; en loadBlueprint y patch)',
        description: 'Repite un POI por relaciones, después de poner pois y paths. Omite las copias que caen en agua, caminos, otros objetos o pendientes (y lo dice en warnings). Crea POIs sueltos id_1, id_2…; removePois con ese id quita todos.',
        itemShape: {
          id: 'string', poi: '{ type, … } lo que se repite (su rotation se suma)',
          along: '<name de un path> o [[x, z], …]', every: 'm entre copias (o count)', side: 'right | left | both | alternate | center (según el sentido del camino)', offset: 'm desde el borde del camino', start: 'm', end: 'm',
          around: '<poi_id> o [x, z]', count: 'copias', radius: 'm', arc: '[desde, hasta] en grados (0 sur, 90 este)',
          grid: '{ rows, cols, spacing: m o [x, z] }', center: '[x, z] o <poi_id>', rotation: 'grados de la cuadrícula',
          facing: 'path | away | along (hileras), in | out (corro), random, grados o <poi_id>. Por defecto mira al camino o al centro; así una structure (valla, muro, seto) con length = every hace una línea continua',
          jitter: 'm de desorden', scaleJitter: '0..0.8', seed: 'integer', avoid: 'boolean (defecto true)', maxSlope: 'grados (defecto 35)'
        }
      },
      sets: { type: 'object (opcional)', description: 'Conjuntos propios: { nombre: { radius: m que se allanan, members: [{ type, … }, { type, left, front, rotation, … }] } }. El primer miembro va en el centro. Se usan con type "set" y kind nombre.' },
      grassDensity: { type: 'number (0..1)', default: 0.72, description: 'Hierba automática en todo el mapa.' },
      grassHeight: { type: 'number (0.2..3) | short | medium | tall', default: 1, description: 'Altura de la hierba en todo el mapa: short = césped (0.35), medium = 1, tall = pradera salvaje (1.8). Por zonas: paint con height.' },
      wildPlants: { type: 'number (0..1) | boolean', default: 0.6, description: 'Plantas silvestres entre la hierba, solas según el lugar: helechos, ajo de oso, zarzas y ortigas en los bosques; lirios, juncos y helecho real en las orillas; gramíneas con espiga, tréboles, margaritas, manzanilla y amapolas en la pradera; lastón, cardos y gordolobos en suelo seco; llantén, diente de león y trébol blanco junto a los caminos. 0 = sin plantas. Para una zona concreta con las especies que quieras, usa un POI garden o flower_meadow.' },
      groundDetail: { type: 'number (0..1) | boolean', default: 0.5, description: 'Detalle natural del suelo, solo: calvas de tierra con guijarros en los prados y hojas caídas con ramitas bajo los árboles (no en césped corto; las hojas, no en desierto, nieve ni volcán). 0.2 = prado cuidado, 0.5 = natural, 1 = suelo gastado y bosque viejo, 0 o false = nada.' },
      shrubs: { type: 'number (0..1) | boolean', default: 0.5, description: 'Arbustos que salen solos, sin colisión: enebro, coscoja, brezo y retama en las laderas; avellano y majuelo en el borde de los bosques y en corros por los prados (en llano, solo con grassDensity). Se apartan de caminos, agua, edificios y objetos, y no salen en desierto, césped corto ni zonas pintadas. 0.2 = paisaje abierto, 0.5 = natural, 1 = monte cerrado, 0 o false = ninguno.' },
      wildlife: { type: 'true | number (0..1) | { density: 0..1, species: ["deer", "wolf", …] } (opcional; en loadBlueprint y patch)', description: 'Reparte animales salvajes sola por todo el mapa según bioma y lugar (pradera, bosque, montaña, orilla), lejos de casas y caminos: es la forma más rápida de dar vida a un mundo. true = 0.5. Se convierte en POIs wildlife sueltos; en patch, sustituye al reparto anterior y 0 lo quita. Para animales en un sitio concreto (ovejas junto a una granja, un oso en su cueva) usa un POI wildlife con species.' },
      mapEdge: { type: 'enum', values: Object.keys(MAP_EDGES), default: 'mountains (hills en desierto y tropical)', description: 'Cómo termina el mapa: mountains o hills = sierra o colinas alrededor, fuera del mapa, que no se pueden cruzar (donde el borde está bajo el agua sigue el mar, con la sierra al fondo); open = agua o niebla hasta el horizonte; cut = bloque cortado. No cambia el relieve ni quita sitio.' },
      edgeTrees: { type: 'number (0..1) | boolean', default: 0.6, description: 'Árboles en las laderas de mapEdge (mountains, hills): de las especies de los forest del mapa o, si no hay, del bioma. Sin árboles en desierto y volcánico. false = ninguno.' },
      paint: {
        type: 'array (opcional; en loadBlueprint y patch)',
        description: 'Pinta suelo y vegetación con formas exactas, en orden. Una forma por entrada: círculo (pos + radius), franja (points + width) o polígono (area).',
        itemShape: {
          material: Object.keys(PAINT_MATERIALS).join(' | '),
          vegetation: Object.keys(PAINT_VEGETATION).join(' | ') + ' (none = claro sin hierba)',
          height: 'short | medium | tall | default | número: altura de la hierba en la zona (sola, no cambia qué crece). Césped corto junto a casas y plazas, alta en claros y ribazos',
          density: '0..1 de la vegetación (defecto 0.7)',
          pos: '{ x, z }', radius: 'metros', points: '[[x, z], …]', width: 'metros', area: '[[x, z], …] (3 o más)',
          soft: 'm de borde difuminado (defecto 1.5; 0 = borde nítido)'
        }
      },
      cameras: { type: 'object (opcional; en loadBlueprint y patch)', description: 'Fija las cámaras en vez de las automáticas: { hero: { pos: [x, y, z], lookAt: [x, y, z], relativeToGround: true }, aerial: …, walk_start: … }. Con relativeToGround, y son metros sobre el suelo. null quita una.' },
      paths: {
        type: 'array',
        itemShape: {
          route: '"gentle" = busca sola una ruta sin cuestas, rodeando agua, paredes y objetos y usando los puentes que ya haya (points, si los das, son lugares de paso); sin route va directo',
          maxSlope: 'grados máximos con route gentle (defecto 22)',
          from: '<poi_id> | zone | [x, z]',
          to: '<poi_id> | zone | [x, z]',
          points: '[{ x, z }, …] o [[x, z], …] (2 o más; en lugar de from/to: trazado exacto). En un river el agua corre del primer punto al último y nunca sube: ordénalos de la parte alta a la baja',
          style: 'cobblestone (adoquín cuadrado, pueblos) | stone (losas grandes, ruinas y templos) | dirt (tierra con rodadas, algún charco y hierba en medio si width pasa de 2; más estrecho, una senda) | gravel (guijarros con rodadas) | mud | sand | snow | asphalt | river',
          riverJoins: 'nota, no es un campo: para que un river desemboque, su último punto va dentro del mar o del lago; un afluente acaba sobre el otro río (no en su primer ni en su último punto); un río que nace a menos de 14 m del pie de una waterfall sale de su poza',
          closed: 'boolean (circuito cerrado)',
          curve: 'number (m de curva lateral, solo con from/to)',
          name: 'string opcional',
          adjustTerrain: 'boolean (defecto true: allana el terreno bajo el camino o excava el cauce del río)',
          width: 'number (metros, defecto 4.2)',
          blend: 'number (0..1, opcional): cuánto se funde el camino con el terreno: piedras que asoman entre la tierra, calvas y borde deshecho. 0 = cinta limpia. Sin él, lo propio de cada style (0,5 cobblestone; 0,8 stone y dirt)',
          realistic: 'boolean (solo style river: rápidos realistas de WateryJS en el tramo de hasta 42 m más cercano a la cámara; pendiente suave, hasta el 14 %; requiere WebGL2)'
        }
      }
    },
    cameraPresets: ['hero', 'aerial', 'walk_start', 'map', '{ pos: [x, y, z], lookAt: [x, y, z] }'],
    exampleBlueprint: {
      name: 'Valle del Arco y la Fuente',
      biome: 'templado',
      skyboxPreset: 'pandora_islands',
      rockStyle: 'slate',
      atmosphere: {
        timeOfDay: 16.3,
        sunAzimuth: 35,
        exposure: 1.0,
        sunIntensity: 1.1,
        ambientLight: 1.05,
        fogDensity: 0.25,
        clouds: 0.45,
        weather: 'clear'
      },
      terrain: {
        preset: 'valley_cliff',
        seed: 77,
        reliefScale: 1.05
      },
      wildlife: 0.5,
      pois: [
        { id: 'fountain', type: 'fountain', zone: 'center' },
        { id: 'arch', type: 'stone_arch', zone: 'near:fountain', distance: 26, angle: 170, style: 'mossy' },
        { id: 'falls', type: 'waterfall', zone: 'north_cliff', style: 'tall' },
        { id: 'mill', type: 'windmill', zone: 'east_hill' },
        { id: 'portal', type: 'portal', zone: 'west_grove' },
        { id: 'grove', type: 'forest', zone: 'northwest', props: { radius: 34, density: 0.6 } }
      ],
      paths: [
        { from: 'portal', to: 'fountain', style: 'dirt', width: 4.0 },
        { from: 'fountain', to: 'mill', style: 'cobblestone', width: 3.8 }
      ]
    }
  };
}

// --- Rastreador pasivo ligero de FPS medios ---
function createFpsTracker() {
  const state = { fps: null, samples: [], last: 0, running: false };
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
    return state;
  }
  state.running = true;
  const tick = (now) => {
    if (state.last > 0) {
      const dt = now - state.last;
      if (dt > 1 && dt < 1000) {
        state.samples.push(1000 / dt);
        if (state.samples.length > 30) state.samples.shift();
        let sum = 0;
        for (let i = 0; i < state.samples.length; i++) sum += state.samples[i];
        state.fps = Math.round(sum / state.samples.length);
      }
    }
    state.last = now;
    if (state.running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return state;
}

// --- Constructor principal de window.WorldAPI ---
export function crearWorldAPI(ctx) {
  const E = ctx.E || (typeof window !== 'undefined' ? window.Escenario : null);
  _ENucleo = E;
  const getEsc = () => (typeof ctx.getEsc === 'function' ? ctx.getEsc() : ctx.esc);
  const getEscena = () => (typeof ctx.getEscena === 'function' ? ctx.getEscena() : ctx.escena);
  const getThree = () => ctx.THREE || (typeof window !== 'undefined' && ((window.__editor && window.__editor.THREE) || (window.__visor && window.__visor.THREE))) || null;
  const fpsTracker = createFpsTracker();

  let currentBlueprint = null;

  function findExistingPoi(esc, idOrKey) {
    if (!esc || !idOrKey) return null;
    const key = normalizeKey(idOrKey);
    const els = esc.elementos || [];
    // 1) Coincidencia exacta por id nativo, _bpId o nombre
    const direct = els.find(el => {
      const p = el.props || {};
      return el.id === idOrKey ||
        normalizeKey(el.id) === key ||
        normalizeKey(p._bpId) === key ||
        normalizeKey(el.nombre) === key;
    });
    if (direct) return direct;
    // 2) Respaldo por tipo semántico (_bpType), tipo nativo o assetId
    return els.find(el => {
      const p = el.props || {};
      return normalizeKey(p._bpType) === key ||
        normalizeKey(el.tipo) === key ||
        (p.assetId && normalizeKey(p.assetId) === key);
    }) || null;
  }

  // Miembros de un conjunto o de una entrada de place (comparten group)
  function miembrosGrupo(esc, id) {
    const k = normalizeKey(id);
    return (esc.elementos || []).filter(el => el.props && el.props._bpCfg && el.props._bpCfg.group && normalizeKey(el.props._bpCfg.group) === k);
  }

  function findPoisMatchingRemoval(esc, entry) {
    if (!esc || !entry) return [];
    const grupo = miembrosGrupo(esc, typeof entry === 'string' ? entry : entry.id);
    if (grupo.length) return grupo;
    const els = esc.elementos || [];
    if (typeof entry === 'string') {
      const el = findExistingPoi(esc, entry);
      return el ? [el] : [];
    }
    if (typeof entry !== 'object') return [];
    if (entry.id) {
      const el = findExistingPoi(esc, entry.id);
      return el ? [el] : [];
    }
    if (entry.name) {
      const k = normalizeKey(entry.name);
      return els.filter(el => normalizeKey(el.nombre) === k || normalizeKey(el.props && el.props.nombre) === k);
    }
    if (entry.assetId || entry.polyHavenId) {
      const k = normalizeKey(entry.assetId || entry.polyHavenId);
      return els.filter(el => el.tipo === 'asset_cc0' && normalizeKey(el.props && (el.props.assetId || el.props.polyHavenId)) === k);
    }
    if (entry.type) {
      const k = normalizeKey(entry.type);
      const spec = resolvePoiSpec(E, entry.type);
      return els.filter(el => {
        const p = el.props || {};
        return normalizeKey(p._bpType) === k ||
          normalizeKey(el.tipo) === k ||
          (spec && el.tipo === spec.nativeType);
      });
    }
    return [];
  }

  function buildPlacedMaps(esc) {
    const placedById = new Map();
    const placedSolids = [];
    for (const el of (esc.elementos || [])) {
      const p = el.props || {};
      const bpId = p._bpId || el.id;
      const bpType = p._bpType || el.tipo;
      const radius = E.radioElemento(el);
      const spec = resolvePoiSpec(E, bpType) || { semanticType: bpType, nativeType: el.tipo };
      const rec = { el, spec, bpId, radius };
      placedById.set(normalizeKey(el.id), rec);
      placedById.set(normalizeKey(bpId), rec);
      if (el.nombre) placedById.set(normalizeKey(el.nombre), rec);
      if (!placedById.has(normalizeKey(bpType))) placedById.set(normalizeKey(bpType), rec);
      const def = E.TIPOS && E.TIPOS[el.tipo];
      if (!(def && def.forma === 'area') && !FLOATING_OK_NATIVE.has(el.tipo)) {
        placedSolids.push({ id: el.id, bpId, x: el.x, z: el.z, radius });
      }
    }
    return { placedById, placedSolids };
  }

  function syncSceneEnvironment(esc, escena, atm, skyPreset, forceAll) {
    if (!escena) return;
    const amb = esc.ambiente;
    if ((forceAll || skyPreset) && typeof escena.setCielo === 'function') {
      escena.setCielo(amb.cielo);
    }
    if ((forceAll || atm.sunAzimuth != null) && typeof escena.setAcimutSol === 'function') {
      escena.setAcimutSol(amb.acimutSol, { persistir: false });
    }
    if ((forceAll || atm.exposure != null || atm.ambientLight != null || atm.sunIntensity != null || atm.color != null) && typeof escena.setIluminacion === 'function') {
      escena.setIluminacion({
        exposicion: amb.exposicion,
        intensidadAmbiente: amb.intensidadAmbiente,
        intensidadSol: amb.intensidadSol,
        color: amb.color == null ? 1 : amb.color
      }, { persistir: false });
    }
    if ((forceAll || atm.timeOfDay != null || skyPreset) && typeof escena.setHora === 'function') {
      escena.setHora(amb.hora);
    }
    if ((forceAll || atm.fogDensity != null || skyPreset) && typeof escena.setNiebla === 'function') {
      escena.setNiebla(amb.niebla);
    }
    if ((forceAll || atm.clouds != null || skyPreset) && typeof escena.setNubes === 'function') {
      escena.setNubes(amb.nubes);
    }
    if ((forceAll || atm.weather != null || atm.weatherIntensity != null || atm.wind != null || atm.realisticWeather != null) && typeof escena.setClima === 'function') {
      escena.setClima(amb.clima, amb.climaIntensidad, amb.viento);
    }
    if (skyPreset) {
      applySkyboxPresetHorizonSync(escena, skyPreset, getThree());
    }
  }

  function normalizeBlueprintSnapshot(esc, bp, skyPreset) {
    const t = esc.terreno;
    const amb = esc.ambiente;
    const terrainIn = bp.terrain && typeof bp.terrain === 'object' ? bp.terrain : {};
    return {
      name: esc.nombre,
      size: t.tam,
      res: t.res,
      biome: t.bioma,
      skyboxPreset: (skyPreset && skyPreset.id) || amb.skyboxPreset || amb.cielo || 'dynamic_day',
      rockStyle: bp.rockStyle != null ? bp.rockStyle : (t.rocaPared || 'auto'),
      atmosphere: {
        timeOfDay: round2(amb.hora),
        sunAzimuth: round2(amb.acimutSol || 0),
        exposure: round2(amb.exposicion == null ? 1.0 : amb.exposicion),
        sunIntensity: round2(amb.intensidadSol == null ? 1.0 : amb.intensidadSol),
        ambientLight: round2(amb.intensidadAmbiente == null ? 1.0 : amb.intensidadAmbiente),
        fogDensity: round2(amb.niebla),
        clouds: round2(amb.nubes == null ? 0.42 : amb.nubes),
        weather: amb.clima || 'despejado',
        ...(amb.color != null && amb.color !== 1 ? { color: round2(amb.color) } : {}),
        ...(amb.climaRealista ? { realisticWeather: true } : {})
      },
      terrain: {
        preset: terrainIn.preset || terrainIn.type || 'valley_cliff',
        seed: (t.gen && t.gen.semilla) || 42,
        reliefScale: clamp(Number(terrainIn.reliefScale ?? 1.0) || 1.0, 0.3, 2.0),
        ...Object.fromEntries(['height', 'amplitude', 'scale', 'baseSize'].filter(k => Number.isFinite(Number(terrainIn[k] ?? NaN))).map(k => [k, Number(terrainIn[k])])),
        ...(Number.isFinite(Number(terrainIn.snowLine)) ? { snowLine: Number(terrainIn.snowLine) } : {}),
        ...(terrainIn.undulation ? { undulation: deepClone(terrainIn.undulation) } : {}),
        ...(Array.isArray(terrainIn.zones) ? { zones: deepClone(terrainIn.zones) } : {})
      },
      ...(t.agua && (t.agua.oceano || t.agua.activa || bp.water) ? {
        water: {
          active: !!t.agua.activa, level: round2(t.agua.nivel || 0),
          ...(t.agua.color ? { color: t.agua.color } : {}),
          ...(!t.agua.oceano ? {} : { ocean: t.agua.oceano === true ? true : {
            ...(t.agua.oceano.viento != null ? { windSpeed: t.agua.oceano.viento } : {}),
            ...(t.agua.oceano.direccion != null ? { windDirection: t.agua.oceano.direccion } : {}),
            ...(t.agua.oceano.picado != null ? { choppiness: t.agua.oceano.picado } : {}),
            ...(t.agua.oceano.marDeFondo != null ? { swell: t.agua.oceano.marDeFondo } : {})
          } })
        }
      } : {}),
      pois: (esc.elementos || []).map(el => {
        const base = Object.assign({}, el.props && el.props._bpCfg ? deepClone(el.props._bpCfg) : {}, {
          id: (el.props && el.props._bpId) || el.id,
          type: (el.props && el.props._bpType) || (el.tipo === 'asset_cc0' ? 'asset' : el.tipo),
          pos: { x: round2(el.x), z: round2(el.z) },
          scale: round2(el.escala || 1),
          rotation: round2(el.rotY || 0)
        });
        if (el.y) base.yOffset = round2(el.y); else delete base.yOffset;
        if (el.tipo === 'cascada' || el.tipo === 'cueva') { base.snapToCliff = false; base.exact = true; } // ya está en su sitio: no moverla al recargar
        // El Blueprint no guarda alturas: al recargarlo, el relieve se rehace desde las zonas y el lago vuelve a excavar su vaso
        if (el.tipo === 'lago' && base.radius == null && el.props && el.props.radio) base.radius = round2(el.props.radio);
        if ((el.tipo === 'lago' || el.tipo === 'cascada') && el.props && el.props.realista) base.realistic = true; // agua realista (WateryJS)
        if (el.tipo === 'asset_cc0' && el.props) {
          base.source = el.props.source || 'polyhaven';
          base.assetId = el.props.assetId || el.props.polyHavenId || '';
          if (el.props.targetHeight > 0) base.targetHeight = round2(el.props.targetHeight);
        }
        if (el.tipo === 'pueblo' && el.props && el.props.cfg) { // con toda su configuración: recargado sale el mismo pueblo
          const props = Object.assign({}, base.props, { cfg: deepClone(el.props.cfg) });
          delete props.cfg.exits; for (const k in PUEBLO_CLAVES) { delete props[k]; delete base[k]; }
          if (el.props.puertasCaminos) props.roadGates = true;
          base.props = props;
        }
        if (el.tipo === 'animales' && el.props) { Object.assign(base, manadaABlueprint(E, el.props), { exact: true }); for (const k of ['props', 'rotation', 'kind', 'especie']) delete base[k]; if (base.temper == null || el.props.caracter === 'auto') delete base.temper; }
        if ((el.tipo === 'plantio' || el.tipo === 'afloramiento' || el.tipo === 'construccion') && el.props) {
          // Plantíos WeedsJS: conserva estilo y ajustes para que el Blueprint guardado se recargue igual
          const props = {};
          for (const [k, v] of Object.entries(el.props)) if (!k.startsWith('_') && v != null && v !== '') props[k] = v;
          base.props = props;
        }
        return base;
      }),
      ...(bp.sets && typeof bp.sets === 'object' ? { sets: deepClone(bp.sets) } : {}),
      ...(Array.isArray(bp.terrainZones) ? { terrainZones: deepClone(bp.terrainZones) } : {}),
      ...(Array.isArray(bp.paint) && bp.paint.length ? { paint: deepClone(bp.paint) } : {}),
      mapEdge: Object.keys(MAP_EDGES).find(k => MAP_EDGES[k] === t.bordes) || 'cut',
      ...(t.arbolesBorde != null ? { edgeTrees: round2(t.arbolesBorde) } : {}),
      ...(t.hierbaAuto != null ? { grassDensity: round2(t.hierbaAuto) } : {}),
      ...(t.hierbaAlto ? { grassHeight: round2(t.hierbaAlto) } : {}),
      ...(t.plantasSilvestres != null ? { wildPlants: round2(t.plantasSilvestres) } : {}),
      ...(t.detalleSuelo != null ? { groundDetail: round2(t.detalleSuelo) } : {}),
      ...(t.arbustos != null ? { shrubs: round2(t.arbustos) } : {}),
      ...(esc._bpCameras && Object.keys(esc._bpCameras).length ? { cameras: deepClone(esc._bpCameras) } : {}),
      paths: (esc.caminos || []).map(c => {
        const out = { id: c.id, name: c.nombre, style: c.tipo, width: c.ancho };
        if (c.realista) out.realistic = true;
        if (c.fusion != null) out.blend = c.fusion;
        if (c.cerrado) out.closed = true;
        if (c._bpFrom && c._bpTo) { out.from = c._bpFrom; out.to = c._bpTo; }
        if (!(c._bpFrom && c._bpTo) || c._bpPuntos) out.points = puntosHastaPueblos(esc, c).map(p => ({ x: round2(p.x), z: round2(p.z) }));
        return out;
      })
    };
  }

  // Un camino enganchado a un pueblo empieza en el borde de su terreno (conectarCaminosPueblo). Al guardarlo se alarga hacia dentro:
  // así, al volver a abrir el Blueprint, el pueblo lo reconoce y saca su calle hasta él
  function puntosHastaPueblos(esc, c) {
    let l = (c.puntos || []).slice(); if (l.length < 2 || typeof E.puntoSalidaPueblo !== 'function') return l;
    for (const el of esc.elementos) for (const s of (el.tipo === 'pueblo' && el.props.cfg && el.props.cfg.exits) || []) {
      if (s.roadId !== c.id) continue; const q = E.puntoSalidaPueblo(el, s.angle);
      for (const fin of [0, 1]) {
        const p = fin ? l[l.length - 1] : l[0]; if (Math.hypot(p.x - q.x, p.z - q.z) > 1) continue;
        const en = k => ({ x: el.x + (q.x - el.x) * k, z: el.z + (q.z - el.z) * k }), n = [en(0.9), en(1.01)]; // justo por dentro y justo por fuera
        const resto = (fin ? l.slice(0, -1).reverse() : l.slice(1)).filter((r, i) => i || Math.hypot(r.x - n[1].x, r.z - n[1].z) > 1); l = n.concat(resto); if (fin) l.reverse();
      }
    }
    return l;
  }

  function escenarioActivo(metodo) {
    const esc = getEsc();
    if (!esc) throw new Error(`WorldAPI.${metodo}: no hay ningún escenario activo.`);
    return esc;
  }

  const worldApi = {
    version: WORLD_API_VERSION,

    getBlueprintSchema() {
      return getBlueprintSchema(E);
    },

    getAssetCatalog(filter) {
      return assetRegistry.getCatalog(filter);
    },

    registerAsset(id, config) {
      return assetRegistry.registerAsset(id, config);
    },

    searchPolyHaven(type = 'models', opts = {}) {
      return assetRegistry.searchPolyHaven(type, opts);
    },

    getSkyboxPresets() {
      return Object.values(SKYBOX_PRESETS).map(p => Object.assign({}, p));
    },

    registerSkyboxPreset(id, cfg) {
      if (!id || typeof id !== 'string') throw new Error('WorldAPI.registerSkyboxPreset: id inválido.');
      const key = normalizeKey(id);
      const src = cfg && typeof cfg === 'object' ? cfg : {};
      const validModes = new Set(['dinamico', 'islas', 'foto', 'procedural', 'volumetrico']);
      const mode = validModes.has(src.mode) ? src.mode : 'dinamico';
      SKYBOX_PRESETS[key] = {
        id: key,
        label: src.label || id,
        mode,
        texture: src.texture || 'local-custom',
        fogColor: src.fogColor || '#b4c9d8',
        horizonHeight: Number.isFinite(Number(src.horizonHeight)) ? Number(src.horizonHeight) : 0,
        defaultTimeOfDay: src.defaultTimeOfDay != null ? Number(src.defaultTimeOfDay) : 14.0,
        defaultClouds: src.defaultClouds != null ? clamp(Number(src.defaultClouds), 0, 1) : 0.4,
        defaultFogDensity: src.defaultFogDensity != null ? clamp(Number(src.defaultFogDensity), 0, 1) : 0.25,
        aliases: Array.isArray(src.aliases) ? src.aliases.map(normalizeKey) : []
      };
      return Object.assign({}, SKYBOX_PRESETS[key]);
    },

    probe(cfg) {
      return sondear(E, escenarioActivo('probe'), cfg);
    },

    surveyTerrain(opts) {
      return reconocer(E, escenarioActivo('surveyTerrain'), opts || {});
    },

    // Ruta sin cuestas entre dos sitios (no cambia nada): { points, length, maxSlope, ok, bridges } o null si no se llega por tierra
    findRoute(opts = {}) {
      const esc = escenarioActivo('findRoute'), vacio = new Map();
      const paradas = [opts.from, ...(Array.isArray(opts.via) ? opts.via : []), opts.to].map(q => resolvePathEndpoint(E, esc, q, vacio));
      if (paradas.some(q => !q)) throw new Error('WorldAPI.findRoute: from, to y via deben ser [x, z], { x, z } o el id de un POI que exista.');
      return buscarRuta(E, esc, paradas.map(q => ({ x: q.x, z: q.z })), { ancho: clamp(Number(opts.width) || 4, 1.5, 24), maxSlope: opts.maxSlope, bases: basesLlanas(E, esc, LEVEL_TYPES_NATIVE) });
    },

    findSites(opts) {
      return buscarSitios(E, escenarioActivo('findSites'), opts || {});
    },

    // Imagen de alturas → zona heightmap lista para terrain.zones o terrainZones (con apply: true, ya aplicada)
    async loadHeightImage(src, opts = {}) {
      const o = opts || {}, px = await leerImagen(src), zone = zonaDeImagen(px, o);
      const cotas = zone.heights.flat().filter(v => v != null);
      const out = { ok: true, zone, imageSize: [px.width, px.height], cells: [zone.heights[0].length, zone.heights.length], minHeight: round2(cotas.reduce((a, b) => Math.min(a, b), Infinity)), maxHeight: round2(cotas.reduce((a, b) => Math.max(a, b), -Infinity)) };
      if (zone.size == null && Math.abs(px.width / px.height - 1) > 0.02) out.note = 'La imagen no es cuadrada y se estira a todo el mapa; usa size: [ancho, largo] en metros para conservar sus proporciones.';
      if (o.apply) { const r = worldApi.patch({ terrainZones: [zone] }); if (!r.ok) return r; out.report = r.report; }
      return out;
    },

    captureMap(opts) {
      const esc = escenarioActivo('captureMap');
      if (typeof document === 'undefined') throw new Error('WorldAPI.captureMap: necesita un navegador (canvas).');
      const avisos = opts && opts.warnings === false ? [] : worldApi.getSceneReport().warnings;
      return dibujarPlano(E, esc, Object.assign({}, opts, { avisos }), (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
    },

    getCurrentBlueprint() {
      return currentBlueprint ? deepClone(currentBlueprint) : null;
    },

    loadBlueprint(blueprintJson) {
      try {
        if (!E) throw new Error('Escenario core no está disponible.');
        const bp = parseJsonOrObj(blueprintJson, 'loadBlueprint');
        const terrainCfg = bp.terrain && typeof bp.terrain === 'object' ? bp.terrain : {};
        const seed = Number.isFinite(Number(terrainCfg.seed ?? bp.seed))
          ? Math.max(1, Math.floor(Number(terrainCfg.seed ?? bp.seed)))
          : 42;
        const tam = clamp(Number(bp.size) || 320, 128, 2048);
        const res = clamp(Number(bp.res) || 257, 65, 513);
        const biome = resolveBiome(bp.biome) || 'templado';

        const esc = E.crearVacio({
          tam,
          res,
          semilla: seed,
          bioma: biome,
          plantilla: 'blueprint'
        });
        esc.nombre = bp.name ? String(bp.name) : `Mundo Blueprint ${seed}`;
        esc.terreno.hierbaAuto = bp.grassDensity != null ? clamp(Number(bp.grassDensity), 0, 1) : 0.72;
        esc.terreno.bordes = biome === 'desierto' || biome === 'tropical' ? 'colinas' : 'montanas'; // mapEdge lo cambia
        esc.ambiente.hora = 15.8;
        esc.ambiente.niebla = 0.25;
        esc.ambiente.nubes = 0.42;
        esc.ambiente.cielo = 'dinamico';
        esc.ambiente.acimutSol = 28;
        esc.ambiente.exposicion = 1.0;
        esc.ambiente.intensidadSol = 1.0;
        esc.ambiente.intensidadAmbiente = 1.0;
        delete esc.ambiente.color;

        const buildWarnings = clavesDesconocidas(bp), zonasConjuntos = [];
        const nivelBp = bp.water && typeof bp.water === 'object' && bp.water.level != null ? Number(bp.water.level) : NaN;
        // 1) Relieve base + zonas opcionales
        applyTerrainBase(E, esc, Object.assign({ seed }, terrainCfg));
        ondular(E, esc, terrainCfg.undulation, seed);
        if (Array.isArray(terrainCfg.zones)) {
          applyTerrainZones(E, esc, terrainCfg.zones, buildWarnings, nivelBp);
        }
        if (Array.isArray(bp.terrainZones)) {
          applyTerrainZones(E, esc, bp.terrainZones.filter(q => !(q && q.afterPaths)), buildWarnings, nivelBp);
        }

        // 2) Bioma, rocas, skyboxPreset y atmósfera
        const { atm, skyPreset } = applyEnvironmentToScenario(esc, bp, true);
        // Cota de nieve: solo el bioma nevado conserva la nieve automática en cumbres; en el resto, las mesetas y
        // colinas no se pintan de blanco salvo que el Blueprint fije terrain.snowLine (metros).
        if (Number.isFinite(Number(terrainCfg.snowLine))) esc.terreno.cotaNieve = Number(terrainCfg.snowLine);
        else if (esc.terreno.bioma !== 'nevado') esc.terreno.cotaNieve = 100000;
        else delete esc.terreno.cotaNieve;
        if (bp.cameras) setBlueprintCameras(esc, bp.cameras, false);

        let nPoi = 0;
        const trasCaminos = [];
        const ponerPoi = (rawPoi, idx) => {
          const rel = resolverRelacion(rawPoi, buscadorPor(placedById));
          if (rel.aviso) buildWarnings.push(rel.aviso);
          if (esConjunto(rel.poi)) {
            const c = expandSet(E, esc, rel.poi, idx, placedById, placedSolids, rng, bp.sets);
            buildWarnings.push(...c.avisos);
            if (c.zona) { applyTerrainZones(E, esc, [c.zona]); zonasConjuntos.push(c.zona); }
            c.pois.forEach(q => ponerPoi(q, 1000 + nPoi++));
            return;
          }
          const resPoi = placeSinglePoi(E, esc, rel.poi, idx, placedById, placedSolids, rng);
          if (resPoi.warning) buildWarnings.push(resPoi.warning);
          if (resPoi.notes && resPoi.notes.length) buildWarnings.push(...resPoi.notes);
        };

        // 3) Colocar POIs con snapping exacto, anti-solapamiento y nivelación de base
        const rng = E.mulberry32(seed * 97 + 13);
        const placedById = new Map();
        const placedSolids = [];
        // Antes de los POIs y caminos: así cada uno despeja su sitio encima de lo pintado
        if (Array.isArray(bp.paint)) buildWarnings.push(...pintarCapas(E, esc, bp.paint));

        if (Array.isArray(bp.pois)) {
          // afterPaths: salieron de place, que nivela su base con los caminos ya hechos (salvo que un camino llegue a ellos)
          const extremos = new Set((Array.isArray(bp.paths) ? bp.paths : []).flatMap(q => q ? [normalizeKey(q.from), normalizeKey(q.to)] : []));
          bp.pois.forEach((rawPoi, idx) => {
            if (rawPoi && rawPoi.afterPaths === true && !extremos.has(normalizeKey(rawPoi.id))) trasCaminos.push([rawPoi, idx]);
            else ponerPoi(rawPoi, idx);
          });
        }

        // 4) Caminos automáticos entre POIs con despeje de vegetación y borde orgánico
        let createdPathsCount = 0;
        if (Array.isArray(bp.paths)) {
          bp.paths.forEach((pCfg, idx) => {
            const cam = buildPathBetween(E, esc, pCfg, placedById, idx, rng, buildWarnings);
            if (cam) createdPathsCount++;
            else buildWarnings.push(`Camino #${idx + 1} omitido: no se pudieron resolver los extremos (${pCfg && pCfg.from} -> ${pCfg && pCfg.to}).`);
          });
        }

        // Colocación por relaciones: necesita los caminos y objetos ya puestos
        trasCaminos.forEach(([q, idx]) => ponerPoi(q, idx));
        if (Array.isArray(bp.place)) bp.place.forEach((item, k) => {
          const c = expandPlace(E, esc, item, k, placedById, placedSolids);
          buildWarnings.push(...c.avisos);
          c.pois.forEach(q => ponerPoi(q, 1000 + nPoi++));
        });

        // Animales repartidos solos: con todo lo demás ya en su sitio
        if (bp.wildlife) { const c = repartirAnimales(E, esc, bp.wildlife, seed); buildWarnings.push(...c.avisos); c.pois.forEach(q => ponerPoi(q, 1000 + nPoi++)); }

        // Retoques de relieve que se hicieron con los caminos ya puestos
        if (Array.isArray(bp.terrainZones)) applyTerrainZones(E, esc, bp.terrainZones.filter(q => q && q.afterPaths), buildWarnings, nivelBp);

        if (createdPathsCount && typeof E.conectarCaminosPueblo === 'function') {
          for (const el of esc.elementos) {
            if (el.tipo === 'pueblo') {
              if (typeof E.prepararPueblo === 'function') E.prepararPueblo(esc, el);
              E.conectarCaminosPueblo(esc, el);
            }
          }
        }
        for (const el of esc.elementos) if (el.tipo === 'pueblo') asentarDefensas(E, esc, el); // castillo y foso, con las puertas ya decididas

        // 5) Abrir mediante el flujo nativo del editor/visor (editable, colisionadores, .escenario.json)
        if (typeof ctx.abrir === 'function') {
          ctx.abrir(esc);
        } else {
          const escena = getEscena();
          if (escena && typeof escena.construir === 'function') escena.construir(esc);
        }

        const escena = getEscena();
        if (escena) {
          syncSceneEnvironment(esc, escena, atm, skyPreset, true);
        }
        if (typeof ctx.programarGuardado === 'function') ctx.programarGuardado();

        if (ctx.camara) {
          try { worldApi.setCamera('hero'); } catch (_) { /* noop */ }
        }

        currentBlueprint = normalizeBlueprintSnapshot(esc, zonasConjuntos.length ? Object.assign({}, bp, { terrainZones: [...(bp.terrainZones || []), ...zonasConjuntos] }) : bp, skyPreset);
        const report = worldApi.getSceneReport();
        if (buildWarnings.length) {
          for (const w of buildWarnings) {
            report.warnings.push({ code: 'BLUEPRINT_NOTE', severity: 'warning', message: w });
          }
        }
        return { ok: true, report };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    },

    patch(partialJson) {
      try {
        if (!E) throw new Error('Escenario core no está disponible.');
        const patch = parseJsonOrObj(partialJson, 'patch');
        const esc = getEsc();
        if (!esc) throw new Error('No hay ningún escenario activo.');

        if (typeof ctx.puntoDeshacer === 'function') ctx.puntoDeshacer();

        const escena = getEscena();
        const patchWarnings = clavesDesconocidas(patch);

        if (patch.name) esc.nombre = String(patch.name);

        const prevBiome = esc.terreno.bioma;
        const prevRockWall = esc.terreno.rocaPared;
        const prevCliff = esc.terreno.acantilado && esc.terreno.acantilado.tipo;
        const prevWaterActive = esc.terreno.agua && esc.terreno.agua.activa;
        const prevWaterLevel = esc.terreno.agua && esc.terreno.agua.nivel;
        const prevWaterColor = esc.terreno.agua && esc.terreno.agua.color;
        const prevOcean = JSON.stringify((esc.terreno.agua && esc.terreno.agua.oceano) || null);
        const prevGrass = esc.terreno.hierbaAuto + '/' + esc.terreno.hierbaAlto + '/' + esc.terreno.plantasSilvestres + '/' + esc.terreno.arbustos + '/' + esc.terreno.detalleSuelo;

        const prevEdge = esc.terreno.bordes + '/' + esc.terreno.arbolesBorde;
        const { atm, skyPreset } = applyEnvironmentToScenario(esc, patch, false);
        if (esc.terreno.bordes + '/' + esc.terreno.arbolesBorde !== prevEdge && escena && escena.setBordes) escena.setBordes(esc.terreno.bordes);
        if (patch.cameras) setBlueprintCameras(esc, patch.cameras, true);

        let terrainDirty = false;
        let terrainFullRebuild = false;
        let waterDirty = false;
        let blocksDirty = false;
        let roadsDirty = false;
        let sdkDirty = false;

        if (esc.terreno.bioma !== prevBiome) {
          terrainFullRebuild = true;
          blocksDirty = true;
          waterDirty = true;
        }
        if (esc.terreno.rocaPared !== prevRockWall || (esc.terreno.acantilado && esc.terreno.acantilado.tipo !== prevCliff) || patch.rockStyle != null) {
          terrainDirty = true;
          blocksDirty = true;
        }
        if (JSON.stringify(esc.terreno.agua.oceano || null) !== prevOcean) waterDirty = true;
        if (esc.terreno.agua.activa !== prevWaterActive || esc.terreno.agua.nivel !== prevWaterLevel || esc.terreno.agua.color !== prevWaterColor) {
          waterDirty = true;
          blocksDirty = true;
        }
        if (esc.terreno.hierbaAuto + '/' + esc.terreno.hierbaAlto + '/' + esc.terreno.plantasSilvestres + '/' + esc.terreno.arbustos + '/' + esc.terreno.detalleSuelo !== prevGrass) {
          if (escena && escena.pradera) escena.pradera.invalidar();
        }

        // Alturas antes de tocar el relieve: lo que quede a otra altura se recoloca al final
        const bases = new Map((esc.elementos || []).map(el => [el.id, E.alturaEn(esc, el.x, el.z)]));
        const zonasConjuntos = [], habiaCaminos = (esc.caminos || []).length > 0, hayCaminosNuevos = [patch.paths, patch.addPaths].some(q => Array.isArray(q) && q.length);
        if (Array.isArray(patch.terrainZones) && patch.terrainZones.length) {
          applyTerrainZones(E, esc, patch.terrainZones, patchWarnings);
          terrainDirty = true;
          blocksDirty = true;
          sdkDirty = true;
          roadsDirty = true;
        }
        if (Array.isArray(patch.paint) && patch.paint.length) {
          patchWarnings.push(...pintarCapas(E, esc, patch.paint));
          // Lo pintado no debe tapar los caminos ni el suelo de los edificios
          if (patch.paint.some(p => p && p.vegetation != null)) {
            for (const c of esc.caminos || []) clearVegetationAlongPath(E, esc, c);
            for (const el of esc.elementos || []) {
              if (LEVEL_TYPES_NATIVE.has(el.tipo)) E.pintarVegetacion(esc, { x: el.x, z: el.z, radio: Math.max(3, E.radioElemento(el) * 0.72), tipo: 'nada' });
            }
          }
          terrainDirty = true;
          sdkDirty = true;
        }

        // Eliminar POIs de forma real (malla, colisionadores, vegetación/instancias y referencia en el escenario)
        const isRemovalEntry = p => !!(p && typeof p === 'object' && (p.remove === true || p.remove === 'true' || p.action === 'remove'));
        const removalRequests = [];
        if (Array.isArray(patch.removePois)) {
          for (const item of patch.removePois) removalRequests.push(item);
        }
        if (Array.isArray(patch.pois)) {
          for (const p of patch.pois) {
            if (isRemovalEntry(p)) removalRequests.push(p);
          }
        }
        const removedIds = new Set();
        const removedRefs = new Set();
        let removedAssetCC0 = false;
        for (const req of removalRequests) {
          const matches = findPoisMatchingRemoval(esc, req);
          if (!matches.length) {
            const label = typeof req === 'string' ? req : (req && (req.id || req.name || req.type || req.assetId || '?'));
            patchWarnings.push(`POI "${label}" no encontrado para eliminar.`);
            continue;
          }
          for (const el of matches) {
            if (removedIds.has(el.id)) continue;
            removedIds.add(el.id);
            removedRefs.add(String(el.id));
            if (el.props && el.props._bpId) removedRefs.add(String(el.props._bpId));
            const idx = esc.elementos.indexOf(el);
            if (idx >= 0) esc.elementos.splice(idx, 1);
            if (el.tipo === 'pueblo' && taparTodo(E, esc, el)) terrainDirty = true; // no deja el hueco de su foso
            if (el.tipo === 'asset_cc0') removedAssetCC0 = true;
            if (el.tipo === 'lago' || el.tipo === 'agua' || el.tipo === 'cascada' || el.tipo === 'cueva') {
              blocksDirty = true;
              terrainDirty = true;
            }
            if (escena && typeof escena.quitarElemento === 'function') {
              escena.quitarElemento(el.id);
            }
            sdkDirty = true;
          }
        }
        // Caminos huérfanos: los que salían o llegaban a un POI eliminado desaparecen con él
        if (removedRefs.size) {
          const before = esc.caminos.length;
          for (let i = esc.caminos.length - 1; i >= 0; i--) {
            const c = esc.caminos[i];
            if (c && (removedRefs.has(c._bpFrom) || removedRefs.has(c._bpTo))) esc.caminos.splice(i, 1);
          }
          if (esc.caminos.length !== before) { roadsDirty = true; sdkDirty = true; }
        }
        if (removedAssetCC0 && escena && typeof escena._programarSyncAssetsCC0 === 'function') {
          if (!esc.elementos.some(e => e && e.tipo === 'asset_cc0') && typeof escena._limpiarAssetsInstanciados === 'function') {
            escena._limpiarAssetsInstanciados();
          }
          escena._programarSyncAssetsCC0();
        }

        const { placedById, placedSolids } = buildPlacedMaps(esc);
        const rng = E.mulberry32((esc.terreno.gen && esc.terreno.gen.semilla ? esc.terreno.gen.semilla : 42) + esc.elementos.length * 19);

        const handleUpsertPoi = (rawPoi, idx, forceUpdateOnly) => {
          if (!rawPoi) return;
          if (isRemovalEntry(rawPoi)) return;
          const rel = resolverRelacion(typeof rawPoi === 'string' ? { type: rawPoi } : rawPoi, buscadorPor(placedById));
          if (rel.aviso) patchWarnings.push(rel.aviso);
          let poi = rel.poi;
          const allanar = zona => { applyTerrainZones(E, esc, [zona]); zonasConjuntos.push(zona); terrainDirty = blocksDirty = roadsDirty = sdkDirty = true; };
          const grupo = poi.id ? miembrosGrupo(esc, poi.id) : [];
          if (grupo.length > 1) { // mover o girar un conjunto entero alrededor de su objeto central
            const giro = poi.rotation ?? poi.rotY, centro = grupo.find(el => normalizeKey(el.props._bpId) === normalizeKey(poi.id));
            const destino = parseXZ(poi.pos) || parseXZ(poi.position) || parseXZ(poi);
            if (!centro && (destino || giro != null)) patchWarnings.push(`"${poi.id}" es un grupo de place: para moverlo, quítalo con removePois y vuelve a colocarlo.`);
            else if (destino || giro != null) {
              const ox = centro.x, oz = centro.z, a = giro != null ? (Number(giro) - (centro.rotY || 0)) * DEG : 0, x = destino ? destino.x : ox, z = destino ? destino.z : oz;
              const R = Number(centro.props._bpCfg && centro.props._bpCfg.groupRadius) || 0;
              if (destino && R > 0 && poi.levelGround !== false) allanar(explanada(E, esc, round2(x), round2(z), R));
              for (const el of grupo) {
                const dx = el.x - ox, dz = el.z - oz;
                el.x = round2(x + dx * Math.cos(a) + dz * Math.sin(a));
                el.z = round2(z - dx * Math.sin(a) + dz * Math.cos(a));
                el.rotY = round2((((el.rotY || 0) + a * RAD2DEG) % 360 + 360) % 360);
                if (escena && typeof escena.actualizarElemento === 'function') escena.actualizarElemento(el);
              }
              sdkDirty = true;
              poi = Object.assign({}, poi);
              for (const k of ['pos', 'position', 'x', 'z', 'rotation', 'rotY']) delete poi[k];
            }
            if (!centro || esConjunto(poi)) return;
          } else if (esConjunto(poi)) {
            const c = expandSet(E, esc, poi, esc.elementos.length + idx, placedById, placedSolids, rng, patch.sets || (currentBlueprint && currentBlueprint.sets));
            patchWarnings.push(...c.avisos);
            if (c.zona) allanar(c.zona);
            c.pois.forEach((q, i) => handleUpsertPoi(q, idx + i, false));
            return;
          }
          const existing = poi.id ? findExistingPoi(esc, poi.id) : null;

          if (existing) {
            const prevX = existing.x, prevZ = existing.z;
            const nearTarget = parseNearSpec(poi);
            const explicit = parseXZ(
              (typeof poi.pos === 'object' ? poi.pos : null) ||
              (typeof poi.position === 'object' ? poi.position : null) ||
              (poi.x != null && poi.z != null ? { x: poi.x, z: poi.z } : null)
            );
            const half = esc.terreno.tam * 0.5 - 6;

            if (explicit) {
              existing.x = round2(clamp(explicit.x, -half, half));
              existing.z = round2(clamp(explicit.z, -half, half));
            } else if (nearTarget) {
              const ref = placedById.get(normalizeKey(nearTarget));
              if (ref) {
                const dist = Number.isFinite(Number(poi.distance)) ? Number(poi.distance) : (E.radioElemento(existing) + ref.radius + 14);
                const angDeg = Number.isFinite(Number(poi.angle)) ? Number(poi.angle) : 45;
                existing.x = round2(clamp(ref.el.x + Math.cos(angDeg * DEG) * dist, -half, half));
                existing.z = round2(clamp(ref.el.z + Math.sin(angDeg * DEG) * dist, -half, half));
              }
            } else if (poi.zone) {
              const anchor = ZONE_ANCHORS[normalizeKey(poi.zone)] || ZONE_ANCHORS.center;
              const spot = searchBestZoneSpot(E, esc, anchor.fx * (esc.terreno.tam * 0.5), anchor.fz * (esc.terreno.tam * 0.5), esc.terreno.tam * 0.14, anchor.prefer, AQUATIC_TYPES_NATIVE.has(existing.tipo), 10, rng);
              existing.x = round2(spot.x);
              existing.z = round2(spot.z);
            }
            if (poi.yOffset != null && Number.isFinite(Number(poi.yOffset))) existing.y = Number(poi.yOffset);
            if (poi.rotation != null || poi.rotY != null) existing.rotY = Number(poi.rotation ?? poi.rotY);
            if (poi.scale != null && Number.isFinite(Number(poi.scale))) existing.escala = clamp(Number(poi.scale), 0.25, 4);
            if (poi.name) { existing.nombre = String(poi.name); existing.props.nombre = String(poi.name); }
            const directUpdates = Object.assign({}, poi.props && typeof poi.props === 'object' ? poi.props : {});
            for (const dk of ['style', 'kind', 'length', 'curve', 'finish', 'realistic', 'species', 'color', 'assetId', 'polyHavenId', 'source', 'url', 'resolution', 'targetHeight', 'envMapIntensity', 'shadows']) {
              if (poi[dk] != null) directUpdates[dk] = poi[dk];
            }
            const deAnimales = existing.tipo === 'animales' || existing.tipo === 'fauna';
            if (!deAnimales) for (const k of propsDirectas(E, existing.tipo, Object.keys(PUEBLO_CLAVES))) if (poi[k] != null && directUpdates[k] == null) directUpdates[k] = poi[k];
            // Otra especie, número o radio para unos animales ya puestos (de pájaros a ciervos cambia también el tipo de elemento)
            if (existing.tipo === 'animales' || existing.tipo === 'fauna') {
              for (const k of ['count', 'radius', 'temper', 'size', 'hunt', 'seed']) if (poi[k] != null) directUpdates[k] = poi[k];
              const pide = poi.species ?? directUpdates.species ?? directUpdates.especie;
              if (pide != null) {
                const a = animalDePoi(E, { type: 'wildlife', species: pide, count: poi.count });
                if (a.error) { patchWarnings.push(a.error); delete directUpdates.species; delete directUpdates.especie; }
                else {
                  if (existing.tipo !== a.tipo || existing.props.especie !== a.especie) { const de = {}; for (const [k, v] of Object.entries(existing.props)) if (k[0] === '_' || k === 'semilla' || k === 'nombre') de[k] = v; existing.tipo = a.tipo; existing.props = Object.assign({}, a.props, de); }
                  delete directUpdates.especie; directUpdates.species = a.especie;
                }
              }
            }
            if (Object.keys(directUpdates).length) {
              const previas = Object.assign({}, existing.props);
              Object.assign(existing.props, translatePoiProps(existing.props._bpType || existing.tipo, directUpdates, existing.props));
              if (!deAnimales) patchWarnings.push(...corregirValores(E, existing.tipo, existing.props, previas, `POI "${poi.id}"`));
              if (existing.tipo === 'afloramiento') patchWarnings.push(...ajustarRoca(E, existing.props, directUpdates, `POI "${poi.id}"`));
              if (existing.tipo === 'animales') ajustarManada(existing.props);
              if (existing.tipo === 'pueblo' && [directUpdates.size, directUpdates.form, directUpdates.forma].some(q => q != null) && existing.props.cfg) existing.props.radio = E.radioPueblo(existing.props.cfg.size, existing.props.cfg);
            }
            const moved = Math.hypot(existing.x - prevX, existing.z - prevZ) > 0.25;
            if (moved && (poi.levelGround || (poi.levelGround !== false && LEVEL_TYPES_NATIVE.has(existing.tipo)))) {
              const rBase = Math.max(6, E.radioElemento(existing) * 1.15);
              E.allanarArea(esc, existing.x, existing.z, rBase, E.alturaEn(esc, existing.x, existing.z), Math.max(5, rBase * 0.6));
              if (typeof E.pintarVegetacion === 'function') {
                E.pintarVegetacion(esc, { x: existing.x, z: existing.z, radio: Math.max(3, rBase * 0.72), tipo: 'nada' });
              }
              terrainDirty = true;
            }
            if (escena && typeof escena.actualizarElemento === 'function') escena.actualizarElemento(existing);
            sdkDirty = true;
          } else if (!forceUpdateOnly) {
            const resPoi = placeSinglePoi(E, esc, poi, esc.elementos.length + idx, placedById, placedSolids, rng);
            if (resPoi.warning) patchWarnings.push(resPoi.warning);
            else if (resPoi.el) {
              if (resPoi.notes && resPoi.notes.length) patchWarnings.push(...resPoi.notes);
              if (resPoi.spec.levelGround || resPoi.spec.isVillage) terrainDirty = true;
              if (escena && typeof escena.actualizarElemento === 'function') escena.actualizarElemento(resPoi.el);
              sdkDirty = true;
            }
          } else {
            patchWarnings.push(`updatePois: POI "${poi.id}" no encontrado.`);
          }
        };

        if (Array.isArray(patch.updatePois)) patch.updatePois.forEach((p, i) => handleUpsertPoi(p, i, true));
        if (Array.isArray(patch.addPois)) patch.addPois.forEach((p, i) => handleUpsertPoi(p, i, false));
        if (Array.isArray(patch.pois)) patch.pois.forEach((p, i) => handleUpsertPoi(p, i, false));

        // Caminos: cuando patch recibe `paths`, REEMPLAZA los existentes (sin duplicarlos) y limpia mallas anteriores;
        // si solo se pasa `addPaths`, añade encima de los actuales.
        const hasReplacePathsArray = Array.isArray(patch.paths);
        if (hasReplacePathsArray && patch.replacePaths !== false) {
          esc.caminos.length = 0;
          roadsDirty = true;
          sdkDirty = true;
        }
        const pathsToBuild = hasReplacePathsArray
          ? patch.paths
          : (Array.isArray(patch.addPaths) ? patch.addPaths : null);
        if (pathsToBuild && pathsToBuild.length) {
          pathsToBuild.forEach((pCfg, idx) => {
            const cam = buildPathBetween(E, esc, pCfg, placedById, esc.caminos.length + idx, rng, patchWarnings);
            if (cam) {
              roadsDirty = true;
              if (pCfg.adjustTerrain !== false) terrainDirty = true;
              sdkDirty = true;
            } else {
              patchWarnings.push(`Camino en patch omitido: extremos inválidos (${pCfg && pCfg.from} -> ${pCfg && pCfg.to}).`);
            }
          });
        }

        // updatePaths: cambia caminos por id o name y deja los demás como están
        if (Array.isArray(patch.updatePaths)) patch.updatePaths.forEach(q => {
          const k = q ? normalizeKey(q.id || q.name) : '', i = esc.caminos.findIndex(c => k && (normalizeKey(c.id) === k || normalizeKey(c.nombre) === k));
          if (i < 0) { patchWarnings.push(`updatePaths: camino "${q && (q.id || q.name)}" no encontrado.`); return; }
          const v = esc.caminos[i], resto = esc.caminos.slice();
          const cfg = Object.assign({ style: v.tipo, width: v.ancho, closed: v.cerrado, realistic: v.realista, blend: v.fusion, from: v._bpFrom, to: v._bpTo }, q, { name: q.id && q.name ? q.name : v.nombre });
          if (!q.points && q.from == null && q.to == null) cfg.points = q.route ? [v.puntos[0], v.puntos[v.puntos.length - 1]] : v.puntos;
          esc.caminos.length = 0;
          const cam = buildPathBetween(E, esc, cfg, placedById, i, null, patchWarnings);
          if (cam) { cam.id = v.id; resto[i] = cam; roadsDirty = terrainDirty = sdkDirty = true; }
          else patchWarnings.push(`updatePaths: "${v.nombre}" se queda como estaba: extremos inválidos.`);
          esc.caminos.splice(0, esc.caminos.length, ...resto);
        });

        // Los caminos nuevos que llegan a un pueblo se enganchan a sus calles; las salidas de los demás se conservan
        if (roadsDirty) for (const el of esc.elementos) {
          if (el.tipo !== 'pueblo' || !el.props.cfg) continue;
          const antes = el.props.cfg.exits || [];
          if (!E.conectarCaminosPueblo(esc, el)) continue;
          const nuevas = el.props.cfg.exits;
          el.props.cfg.exits = antes.filter(s => esc.caminos.some(c => c.id === s.roadId) && !nuevas.some(n => n.roadId === s.roadId)).concat(nuevas);
          if (escena && typeof escena.actualizarElemento === 'function') escena.actualizarElemento(el);
          sdkDirty = true;
        }

        // Castillo y foso: su terreno se rehace si el pueblo ha cambiado
        for (const el of esc.elementos) if (el.tipo === 'pueblo' && asentarSiCambia(E, esc, el)) { terrainDirty = sdkDirty = true; if (escena && typeof escena.actualizarElemento === 'function') escena.actualizarElemento(el); }

        if (Array.isArray(patch.place)) patch.place.forEach((item, k) => {
          const c = expandPlace(E, esc, item, k, placedById, placedSolids);
          patchWarnings.push(...c.avisos);
          c.pois.forEach((q, i) => handleUpsertPoi(q, i, false));
        });

        // wildlife en un patch cambia el reparto automático anterior (0 o false lo quita) y no toca los demás animales
        if (patch.wildlife != null) {
          for (const el of esc.elementos.filter(e => e.props && e.props._bpCfg && e.props._bpCfg.auto && (e.tipo === 'animales' || e.tipo === 'fauna'))) {
            E.quitar(esc, el.id); placedById.delete(normalizeKey(el.props._bpId)); if (escena && typeof escena.quitarElemento === 'function') escena.quitarElemento(el.id);
          }
          const c = repartirAnimales(E, esc, patch.wildlife, (esc.terreno.gen && esc.terreno.gen.semilla) || 42);
          patchWarnings.push(...c.avisos); c.pois.forEach((q, i) => handleUpsertPoi(q, i, false)); sdkDirty = true;
        }

        if (escena) {
          if (terrainFullRebuild && typeof escena.construirTerreno === 'function') {
            escena.construirTerreno();
          } else if (terrainDirty && typeof escena.actualizarTerreno === 'function') {
            escena.actualizarTerreno();
          }
          if (waterDirty && typeof escena.construirAgua === 'function') {
            escena.construirAgua();
          }
          if (terrainDirty && typeof escena.actualizarElemento === 'function') {
            for (const el of esc.elementos) {
              if (bases.has(el.id) && Math.abs(E.alturaEn(esc, el.x, el.z) - bases.get(el.id)) > 0.02) escena.actualizarElemento(el);
            }
          }
          if (roadsDirty && typeof escena.construirCaminos === 'function') {
            escena.construirCaminos();
          }
          if (blocksDirty && typeof escena._construirBloquesAcantilado === 'function') {
            escena._construirBloquesAcantilado();
          }
          if ((terrainDirty || roadsDirty) && escena.pradera && typeof escena.pradera.invalidar === 'function') {
            escena.pradera.invalidar();
          }
          syncSceneEnvironment(esc, escena, atm, skyPreset, false);
          if (terrainFullRebuild && typeof escena.setHora === 'function') {
            escena.setHora(esc.ambiente.hora);
          }
          if (sdkDirty && typeof escena.reconstruirSDK === 'function') {
            escena.reconstruirSDK();
          }
        }

        if (typeof ctx.renderPanel === 'function') ctx.renderPanel();
        if (typeof ctx.programarGuardado === 'function') ctx.programarGuardado();

        // Zonas y pintura se acumulan: el Blueprint guardado debe rehacer también las de antes
        const suma = {};
        for (const k of ['terrainZones', 'paint']) {
          // afterPaths: al recargar, la zona se aplica en el mismo orden que ahora (detrás de los caminos que ya había)
          const nuevas = q => (k === 'terrainZones' && habiaCaminos && !hayCaminosNuevos && q && typeof q === 'object' ? Object.assign({}, q, { afterPaths: true }) : q);
          const antes = q => { if (k === 'terrainZones' && hayCaminosNuevos && q && q.afterPaths) { q = Object.assign({}, q); delete q.afterPaths; } return q; };
          const lista = [...((currentBlueprint && currentBlueprint[k]) || []).map(antes), ...[...(Array.isArray(patch[k]) ? patch[k] : []), ...(k === 'terrainZones' ? zonasConjuntos : [])].map(nuevas)];
          if (lista.length) suma[k] = lista;
        }
        currentBlueprint = normalizeBlueprintSnapshot(esc, Object.assign({}, currentBlueprint || {}, patch, { terrain: (currentBlueprint && currentBlueprint.terrain) || patch.terrain }, suma), skyPreset);
        const report = worldApi.getSceneReport();
        if (patchWarnings.length) {
          for (const w of patchWarnings) {
            report.warnings.push({ code: 'PATCH_NOTE', severity: 'warning', message: w });
          }
        }
        return { ok: true, report };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    },

    setCamera(presetOrConfig) {
      const esc = getEsc();
      const escena = getEscena();
      const cam = ctx.camara;
      const orb = ctx.orbita;
      if (!esc) throw new Error('WorldAPI.setCamera: no hay ningún escenario activo.');
      setLineOfSightCamera(cam);

      let spec;
      if (typeof presetOrConfig === 'string') {
        spec = computeCameraPreset(E, esc, escena, getThree(), presetOrConfig);
      } else if (presetOrConfig && typeof presetOrConfig === 'object') {
        if (typeof presetOrConfig.preset === 'string') {
          spec = computeCameraPreset(E, esc, escena, getThree(), presetOrConfig.preset);
        } else {
          const pos = parseVec3(presetOrConfig.pos || presetOrConfig.position);
          const lookAt = parseVec3(presetOrConfig.lookAt || presetOrConfig.target);
          if (!pos || !lookAt) {
            throw new Error('WorldAPI.setCamera: usa "hero", "aerial", "walk_start" o { pos: [x,y,z], lookAt: [x,y,z] }.');
          }
          if (presetOrConfig.relativeToGround) {
            pos[1] += E.alturaEn(esc, pos[0], pos[2]);
            lookAt[1] += E.alturaEn(esc, lookAt[0], lookAt[2]);
          }
          spec = { preset: 'custom', pos, lookAt };
        }
        if (Number.isFinite(Number(presetOrConfig.fov))) {
          spec.fov = clamp(Number(presetOrConfig.fov), 25, 110);
        }
      } else {
        spec = computeCameraPreset(E, esc, escena, getThree(), 'hero');
      }

      if (cam) {
        if (spec.fov != null && cam.fov !== spec.fov) {
          cam.fov = spec.fov;
          cam.updateProjectionMatrix();
        }
        cam.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        if (orb && orb.target) {
          const prevDamp = orb.enableDamping;
          orb.enableDamping = false;
          orb.target.set(spec.lookAt[0], spec.lookAt[1], spec.lookAt[2]);
          if (typeof orb.update === 'function') orb.update();
          orb.enableDamping = prevDamp;
        }
        if (typeof cam.lookAt === 'function') {
          cam.lookAt(spec.lookAt[0], spec.lookAt[1], spec.lookAt[2]);
        }
        if (typeof cam.updateMatrixWorld === 'function') {
          cam.updateMatrixWorld(true);
        }
      }

      return {
        preset: spec.preset,
        pos: spec.pos,
        lookAt: spec.lookAt,
        fov: cam ? cam.fov : (spec.fov || 60)
      };
    },

    async captureViews(presets = ['hero', 'aerial', 'walk_start'], options = {}) {
      const esc = getEsc();
      const escena = getEscena();
      const cam = ctx.camara;
      const orb = ctx.orbita;
      if (!esc || !escena || !escena.renderer || !cam) {
        throw new Error('WorldAPI.captureViews: escena WebGL o cámara no disponible.');
      }

      const opts = Object.assign({
        width: 1024,
        height: 576,
        quality: 0.85,
        format: 'image/jpeg',
        hideUI: true,
        settleFrames: 3,
        maxWaitMs: 2500
      }, options || {});

      const list = Array.isArray(presets) && presets.length ? presets : ['hero', 'aerial', 'walk_start'];
      const width = clamp(Math.round(Number(opts.width) || 1024), 64, 4096);
      const height = clamp(Math.round(Number(opts.height) || 576), 64, 4096);
      const quality = clamp(Number(opts.quality) || 0.85, 0.1, 1.0);
      const format = opts.format === 'image/png' ? 'image/png' : 'image/jpeg';

      // Esperar a que assets CC0/sombras/pueblos asíncronos estén listos
      const t0 = Date.now();
      while (Date.now() - t0 < opts.maxWaitMs) {
        const loadingGlb = (escena._cargando || 0) > 0;
        const loadingCC0 = (escena._cargandoAssetsCC0 || 0) > 0 || (escena._cargandoMatCC0 || 0) > 0 || escena._syncAssetsTimer != null;
        const loadingVillage = !!escena._cargandoPueblos;
        const vegPending = escena.vegetacion && escena.vegetacion._cargando > 0;
        const animals = !!(escena.animales && escena.animales.pendientes); // nacen al llegar su modelo: hace falta un actualizar
        if (animals && !loadingGlb) escena.animales.actualizar(0.02, cam);
        if (!loadingGlb && !loadingCC0 && !loadingVillage && !vegPending && !animals) break;
        await sleep(50);
      }

      // Guardar visibilidad de overlays/joysticks/UI y ocultarlos temporalmente
      const hiddenEls = [];
      if (opts.hideUI && typeof document !== 'undefined') {
        const seen = new Set();
        for (const sel of UI_HIDE_SELECTORS) {
          document.querySelectorAll(sel).forEach(el => {
            if (seen.has(el)) return;
            seen.add(el);
            hiddenEls.push({ el, prevVisibility: el.style.visibility, prevOpacity: el.style.opacity });
            el.style.visibility = 'hidden';
          });
        }
      }

      const renderer = escena.renderer;
      const prevSize = { x: renderer.domElement.width, y: renderer.domElement.height };
      if (typeof renderer.getSize === 'function') {
        const tmp = { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; return this; } };
        renderer.getSize(tmp);
        prevSize.x = tmp.x;
        prevSize.y = tmp.y;
      }
      const prevPixelRatio = typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : 1;
      const prevCamPos = [cam.position.x, cam.position.y, cam.position.z];
      const prevCamRot = [cam.rotation.x, cam.rotation.y, cam.rotation.z];
      const prevCamFov = cam.fov;
      const prevCamAspect = cam.aspect;
      const prevOrbTarget = orb && orb.target ? [orb.target.x, orb.target.y, orb.target.z] : null;
      const prevOrbDamp = orb ? orb.enableDamping : false;
      const prevAreasVis = escena.gAreas ? escena.gAreas.visible : true;
      const prevCompActivo = escena.comparador ? escena.comparador.activo : false;

      const results = [];
      try {
        if (escena.gAreas) escena.gAreas.visible = false;
        if (escena.comparador && prevCompActivo) escena.comparador.activo = false;

        if (typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(1);
        if (typeof renderer.setSize === 'function') renderer.setSize(width, height, false);
        cam.aspect = width / Math.max(1, height);
        if (typeof cam.updateProjectionMatrix === 'function') cam.updateProjectionMatrix();

        if (escena._entornoPendiente) escena._tEntorno = -99;
        for (let f = 0; f < Math.max(1, opts.settleFrames); f++) {
          if (typeof escena.actualizar === 'function') escena.actualizar(0.016, cam);
          await nextFrame();
        }

        for (const preset of list) {
          if (preset === 'map' || (preset && preset.preset === 'map')) {
            results.push(worldApi.captureMap(Object.assign({ width: Math.max(width, height) }, typeof preset === 'object' ? preset : {})));
            continue;
          }
          const camInfo = worldApi.setCamera(preset);

          escena._tCsm = 99;
          if (typeof escena.actualizar === 'function') {
            escena.actualizar(0.016, cam);
            escena.actualizar(0.016, cam);
          }
          // El agua realista de esta vista (cascada, rápidos o lagos) se prepara al acercar la cámara: esperarla
          const lw = escena.lagosWatery, tAgua = Date.now();
          while (lw && (lw._preparando || lw.estado === 'cargando') && Date.now() - tAgua < Math.max(6000, opts.maxWaitMs)) {
            await sleep(50);
            if (typeof escena.actualizar === 'function') escena.actualizar(0.016, cam);
          }
          if (typeof cam.updateMatrixWorld === 'function') cam.updateMatrixWorld(true);
          await nextFrame();
          // Sierra y árboles de esta vista: si no, faltarían los que no veía la cámara anterior
          if (typeof escena._montesAlDia === 'function') escena._montesAlDia(cam);
          if (escena.vegetacion && escena.vegetacion.alDia) await escena.vegetacion.alDia(cam);

          // Forzar renderizado (EffectComposer si está activo o WebGLRenderer directo) justo antes de toDataURL
          if (typeof escena.render === 'function') {
            escena.render(cam);
          } else if (escena.scene) {
            renderer.render(escena.scene, cam);
          }

          const dataUrl = renderer.domElement.toDataURL(format, quality);
          results.push({
            preset: typeof preset === 'string' ? preset : (preset && preset.preset) || 'custom',
            width,
            height,
            camera: camInfo,
            dataUrl
          });
        }
      } finally {
        if (escena.gAreas) escena.gAreas.visible = prevAreasVis;
        if (escena.comparador) escena.comparador.activo = prevCompActivo;

        if (typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(prevPixelRatio);
        if (typeof ctx.redimensionar === 'function') {
          ctx.redimensionar();
        } else {
          if (typeof renderer.setSize === 'function') renderer.setSize(prevSize.x, prevSize.y, false);
          cam.aspect = prevCamAspect;
        }

        cam.fov = prevCamFov;
        if (typeof cam.updateProjectionMatrix === 'function') cam.updateProjectionMatrix();
        cam.position.set(prevCamPos[0], prevCamPos[1], prevCamPos[2]);
        cam.rotation.set(prevCamRot[0], prevCamRot[1], prevCamRot[2]);
        if (orb && orb.target && prevOrbTarget) {
          orb.enableDamping = false;
          orb.target.set(prevOrbTarget[0], prevOrbTarget[1], prevOrbTarget[2]);
          if (typeof orb.update === 'function') orb.update();
          orb.enableDamping = prevOrbDamp;
        }
        if (typeof cam.updateMatrixWorld === 'function') cam.updateMatrixWorld(true);

        for (const item of hiddenEls) {
          item.el.style.visibility = item.prevVisibility;
          item.el.style.opacity = item.prevOpacity;
        }

        if (typeof escena.render === 'function') {
          try { escena.render(cam); } catch (_) { /* noop */ }
        }
      }

      return results;
    },

    getSceneReport() {
      const esc = getEsc();
      if (!esc) return { error: 'No hay escenario activo.' };
      const escena = getEscena();
      const half = esc.terreno.tam * 0.5;
      const waterActive = !!(esc.terreno.agua && esc.terreno.agua.activa);
      const waterLvl = waterActive ? esc.terreno.agua.nivel : -Infinity;

      const pois = [];
      const warnings = [];
      const solidPois = [];

      for (const el of esc.elementos || []) {
        const p = el.props || {};
        const groundY = E.alturaEn(esc, el.x, el.z);
        const offsetY = Number(el.y || 0);
        const finalY = groundY + offsetY;
        const slopeTan = getSlopeTan(E, esc, el.x, el.z);
        const slopeDeg = Math.atan(slopeTan) * RAD2DEG;
        const radius = E.radioElemento(el);
        const def = E.TIPOS && E.TIPOS[el.tipo];
        const isArea = !!(def && def.forma === 'area');
        const isAquatic = AQUATIC_TYPES_NATIVE.has(el.tipo) || (el.tipo === 'molino' && p.estilo === 'noria') || (el.tipo === 'fauna' && p.especie === 'peces') || (el.tipo === 'afloramiento' && (p.forma === 'farallon' || p.forma === 'calzada'));
        const underwater = waterActive && groundY < waterLvl - 0.25;
        const bpId = p._bpId || el.id;

        const entry = {
          id: bpId,
          nativeId: el.id,
          type: p._bpType || el.tipo,
          nativeType: el.tipo,
          name: el.nombre || p.nombre || bpId,
          x: round2(el.x),
          y: round2(finalY),
          z: round2(el.z),
          groundY: round2(groundY),
          offsetY: round2(offsetY),
          slopeDeg: round2(slopeDeg),
          radius: round2(radius),
          underwater
        };
        if (el.tipo === 'asset_cc0') {
          entry.assetId = String(p.assetId || p.polyHavenId || '').trim();
          entry.source = p.source === 'local' ? 'local' : 'polyhaven';
          entry.resolution = p.resolution || '1k';
        }
        pois.push(entry);

        if (Math.abs(el.x) > half - 1 || Math.abs(el.z) > half - 1) {
          warnings.push({
            code: 'OUT_OF_BOUNDS',
            severity: 'error',
            poiId: bpId,
            message: `${entry.name} (${bpId}) está fuera de los límites del mapa.`
          });
        }
        if (offsetY > 0.35 && !FLOATING_OK_NATIVE.has(el.tipo)) {
          warnings.push({
            code: 'FLOATING_OBJECT',
            severity: 'warning',
            poiId: bpId,
            value: round2(offsetY),
            message: `${entry.name} (${bpId}) flota +${round2(offsetY)} m sobre el terreno.`
          });
        } else if (offsetY < -1.5 && el.tipo !== 'cueva' && el.tipo !== 'lago' && el.tipo !== 'agua') {
          warnings.push({
            code: 'BURIED_OBJECT',
            severity: 'warning',
            poiId: bpId,
            value: round2(offsetY),
            message: `${entry.name} (${bpId}) está enterrado ${round2(offsetY)} m bajo el terreno.`
          });
        }
        if (slopeDeg > 35 && !SLOPE_OK_NATIVE.has(el.tipo) && !isArea) {
          warnings.push({
            code: 'EXTREME_SLOPE',
            severity: 'warning',
            poiId: bpId,
            value: round2(slopeDeg),
            message: `${entry.name} (${bpId}) está sobre una pendiente extrema (${round2(slopeDeg)}° > 35°).`
          });
        }
        if (underwater && !isAquatic && !FLOATING_OK_NATIVE.has(el.tipo)) {
          warnings.push({
            code: 'UNDERWATER_POI',
            severity: 'warning',
            poiId: bpId,
            value: round2(waterLvl - groundY),
            message: `${entry.name} (${bpId}) queda sumergido ${round2(waterLvl - groundY)} m bajo el agua.`
          });
        }
        if (!isArea && !FLOATING_OK_NATIVE.has(el.tipo)) {
          solidPois.push({ entry, x: el.x, z: el.z, radius, group: p._bpCfg && p._bpCfg.group, fuerte: esFortaleza(p.cfg) });
        }
      }

      // Colisiones / distancia menor a 3 m entre dos POIs grandes
      for (let i = 0; i < solidPois.length; i++) {
        for (let j = i + 1; j < solidPois.length; j++) {
          const a = solidPois[i], b = solidPois[j];
          if (a.group && a.group === b.group) continue; // conjunto o hilera: van juntos a propósito
          const centerDist = Math.hypot(a.x - b.x, a.z - b.z);
          if (a.fuerte !== b.fuerte && centerDist < Math.max(a.radius, b.radius)) continue; // en su patio
          const edgeGap = centerDist - (a.radius + b.radius);
          const isLargePair = a.radius >= 3.5 && b.radius >= 3.5;
          if (centerDist < 3.0 || (isLargePair && edgeGap < 3.0 && centerDist < (a.radius + b.radius) * 0.9)) {
            warnings.push({
              code: 'POI_OVERLAP',
              severity: edgeGap < 0 ? 'error' : 'warning',
              poiId: a.entry.id,
              otherPoiId: b.entry.id,
              value: round2(Math.max(0, edgeGap)),
              message: `Distancia muy corta entre ${a.entry.name} y ${b.entry.name} (centros ${round2(centerDist)} m, margen ${round2(edgeGap)} m).`
            });
          }
        }
      }

      // Dónde está cada aviso y cómo arreglarlo (js/world-revision.js)
      const rev = revisar(E, esc, basesLlanas(E, esc, LEVEL_TYPES_NATIVE));
      const porAviso = new Set(['EXTREME_SLOPE', 'UNDERWATER_POI', 'POI_OVERLAP', 'OUT_OF_BOUNDS']);
      let arreglos = 0;
      for (const w of warnings) {
        const el = rev.el(String(w.poiId));
        if (!el) continue;
        w.at = [round2(el.x), round2(el.z)];
        if (w.code === 'FLOATING_OBJECT' || w.code === 'BURIED_OBJECT') w.fix = { pois: [{ id: w.poiId, yOffset: 0 }] };
        else if (porAviso.has(w.code) && arreglos++ < 12) { // en un solape se mueve el más pequeño
          const otro = w.otherPoiId != null ? rev.el(String(w.otherPoiId)) : null;
          const fix = rev.mover(otro && E.radioElemento(otro) < E.radioElemento(el) ? otro : el);
          if (fix) w.fix = fix;
        }
      }
      warnings.push(...rev.avisos);

      // Verificación de luz solar directa sobre el centro del mapa
      const sunCheck = checkDirectSunlightOnCenter(E, esc, escena);
      if (!sunCheck.lit) {
        warnings.push({
          code: 'NO_DIRECT_SUNLIGHT',
          severity: 'warning',
          message: `Falta de luz solar directa sobre el centro: ${sunCheck.reason}`
        });
      }

      // Estadísticas de renderizado, triángulos e instancias de vegetación
      let instancedMeshes = 0;
      let totalInstances = 0;
      let vegetationInstances = 0;
      let meshes = 0;
      let sceneTriangles = 0;

      const countSubtree = (root, cb) => {
        if (root && typeof root.traverse === 'function') root.traverse(cb);
      };

      const vegRoots = new Set();
      if (escena && escena.vegetacion && escena.vegetacion.grupo) vegRoots.add(escena.vegetacion.grupo);
      if (escena && escena.pradera && escena.pradera.grupo) vegRoots.add(escena.pradera.grupo);
      const isUnderVeg = (obj) => {
        let cur = obj;
        while (cur) {
          if (vegRoots.has(cur)) return true;
          cur = cur.parent;
        }
        return false;
      };

      if (escena && escena.scene) {
        countSubtree(escena.scene, obj => {
          if (!obj.visible) return;
          if (obj.isInstancedMesh) {
            instancedMeshes++;
            const count = obj.count || 0;
            totalInstances += count;
            if (isUnderVeg(obj)) vegetationInstances += count;
            const g = obj.geometry;
            if (g) {
              const tris = g.index ? g.index.count / 3 : (g.attributes && g.attributes.position ? g.attributes.position.count / 3 : 0);
              sceneTriangles += Math.round(tris * count);
            }
          } else if (obj.isMesh) {
            meshes++;
            const g = obj.geometry;
            if (g) {
              const tris = g.index ? g.index.count / 3 : (g.attributes && g.attributes.position ? g.attributes.position.count / 3 : 0);
              sceneTriangles += Math.round(tris);
            }
          }
        });
      }

      const rInfo = escena && escena.renderer && escena.renderer.info;
      const drawCalls = rInfo && rInfo.render ? rInfo.render.calls : 0;
      const renderedTriangles = rInfo && rInfo.render ? rInfo.render.triangles : sceneTriangles;
      const geometries = rInfo && rInfo.memory ? rInfo.memory.geometries : 0;
      const textures = rInfo && rInfo.memory ? rInfo.memory.textures : 0;

      let avgFps = fpsTracker.fps;
      if (avgFps == null && escena && escena.monitorFps && Number.isFinite(escena.monitorFps.fps)) {
        avgFps = Math.round(escena.monitorFps.fps);
      }

      const paths = (esc.caminos || []).map(c => ({
        id: c.id,
        name: c.nombre,
        style: c.tipo,
        width: c.ancho,
        pointsCount: (c.puntos || []).length,
        length: round2(typeof E.largoCamino === 'function' ? E.largoCamino(c) : 0)
      }));

      return {
        scenario: {
          id: esc.id,
          name: esc.nombre,
          biome: esc.terreno.bioma,
          rockStyle: esc.terreno.rocaPared,
          cliffFormation: esc.terreno.acantilado ? esc.terreno.acantilado.tipo : 'auto',
          skyboxPreset: esc.ambiente.skyboxPreset || esc.ambiente.cielo,
          size: esc.terreno.tam,
          res: esc.terreno.res,
          timeOfDay: round2(esc.ambiente.hora),
          sunAzimuth: round2(esc.ambiente.acimutSol || 0),
          fogDensity: round2(esc.ambiente.niebla),
          directSunlightCenter: sunCheck.lit,
          waterActive,
          waterLevel: waterActive ? round2(waterLvl) : null,
          materialesCC0: esc.ambiente && esc.ambiente.materialesCC0 ? esc.ambiente.materialesCC0 : { terreno: null, acantilados: null, edificios: null }
        },
        pois,
        paths,
        stats: {
          poisCount: pois.length,
          pathsCount: paths.length,
          meshes,
          drawCalls,
          triangles: renderedTriangles || sceneTriangles,
          instancedMeshes,
          instances: totalInstances,
          vegetationInstances,
          geometries,
          textures,
          avgFps
        },
        warnings
      };
    }
  };

  if (typeof window !== 'undefined') {
    window.WorldAPI = worldApi;
  }
  return worldApi;
}

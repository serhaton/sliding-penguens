/**
 * Tahta parçalarının renkleri. Her görünümün (buz, çöl) kendi paleti vardır;
 * alan adları ortaktır: çölde `ice` kum zemin, `water` vaha suyu, `rock`
 * kumtaşı, `snow` çadır bezi demektir.
 */
import type { Biome } from '@/theme/biome';

/** Pastel kutup paleti. */
const ICE = {
  /** Tahtanın arkasındaki çerçeve. */
  frame: '#A9CFEF',
  ice: '#DCEEFB',
  iceAlt: '#CFE6F8',
  iceShine: '#FFFFFF',
  crack: '#7FA6CE',
  crackedTint: '#C3DBF0',
  water: '#3F86DC',
  waterDeep: '#2F6FC4',
  waterWave: '#9CC8F5',
  /** Suyun kıyısı (yalnızca çölde vaha çimeni olarak çizilir). */
  shore: '#9CC8F5',
  rock: '#8C9FBC',
  rockDark: '#6F84A5',
  rockLight: '#A9B9D1',
  snow: '#FFFFFF',
  snowShade: '#D6E6F5',
  snowLine: '#B4CDE6',
  door: '#22305A',
  pole: '#5B6E93',
  smoke: '#FF8FA8',
  shadow: '#1B2A4A',
  /** Kayarken saçılan zerreler. */
  trail: '#FFFFFF',
  /** Bataklık kum. */
  quicksand: '#BFD3E6',
  quicksandSwirl: '#8FAFCB',
  /** Rüzgâr karosunun oku. */
  wind: '#4FB6D9',
  windEdge: '#FFFFFF',
  /** Kırılma efektinin parçaları. */
  shard: '#FFFFFF',
  shardAlt: '#CFE8FA',
  shardEdge: '#8FBFE3',
} as const;

export type BoardPalette = { readonly [K in keyof typeof ICE]: string };

/** Sıcak kum paleti. */
const DESERT: BoardPalette = {
  frame: '#D9A860',
  ice: '#F6DFA9',
  iceAlt: '#EFD294',
  iceShine: '#FFF3CF',
  crack: '#A9793F',
  crackedTint: '#E6C485',
  water: '#35B6D6',
  waterDeep: '#1F93B8',
  waterWave: '#B8ECF5',
  shore: '#5DBE63',
  rock: '#C98F5A',
  rockDark: '#A56E3F',
  rockLight: '#E3B587',
  snow: '#FFF6E2',
  snowShade: '#EBD3A6',
  snowLine: '#D9B982',
  door: '#3A2416',
  pole: '#8A5A2E',
  smoke: '#FF8FA8',
  shadow: '#4A2A12',
  trail: '#FFF1CC',
  quicksand: '#CF9E5C',
  quicksandSwirl: '#A87538',
  wind: '#17A7B8',
  windEdge: '#FFFFFF',
  shard: '#FFF1CC',
  shardAlt: '#E9C98C',
  shardEdge: '#C99A55',
};

const PALETTES: Record<Biome, BoardPalette> = { ice: ICE, desert: DESERT };

export function boardPalette(biome: Biome = 'ice'): BoardPalette {
  return PALETTES[biome];
}

/** Buz paleti (görünümü bilmeyen eski kullanımlar için). */
export const BOARD = ICE;

/** Kaktüs ve yılan: yalnızca çölde. */
export const DESERT_LIFE = {
  cactus: '#63B85C',
  cactusDark: '#42934A',
  cactusLight: '#93D67E',
  flower: '#FF6FA3',
  flowerCore: '#FFD23C',
  palm: '#3E9E55',
  palmTrunk: '#9A6A3A',
  snake: '#2E9A78',
  snakeDark: '#1D6F56',
  snakeBelly: '#F4E3A1',
  tongue: '#E8384F',
} as const;

/**
 * Kostüm çizimleri: şapkalar, saçlar, gözlükler ve özel atkıların renkleri.
 *
 * Hepsi kafa koordinatlarında çizilir (kafa merkezi 50,37; yarıçap 30), bu
 * yüzden ayakta ve kayma pozları aynı çizimi kullanır. Yeni bir kostüm eklemek
 * için: türünü types.ts'e, çizimini buraya, ürününü data/cosmetics.ts'e ekle.
 */
import { Circle, Group, Line, Oval, Path, Rect, RoundedRect, Skia, rect, rrect, vec } from '@shopify/react-native-skia';

import { INK } from './palette';
import type { Glasses, Hair, Hat, Outfit, ScarfStyle } from './types';

export interface ScarfTone {
  main: string;
  dark: string;
  light: string;
}

const path = () => Skia.PathBuilder.Make();

// ---------------------------------------------------------------------------
// Özel atkılar: renk geçişleri (bant boyunca soldan sağa)
// ---------------------------------------------------------------------------

export const SCARF_GRADIENTS: Record<ScarfStyle, { colors: string[]; positions?: number[] }> = {
  // Gökkuşağı: yedi renk, yumuşak geçiş.
  rainbow: { colors: ['#FF5C7A', '#FF9A3D', '#FFD23C', '#3DCB7E', '#3DA5FF', '#7A5CFF', '#D65CFF'] },
  // Şeker kamışı: kırmızı-beyaz keskin çizgiler.
  candy: {
    colors: ['#FF4D6A', '#FF4D6A', '#FFFFFF', '#FFFFFF', '#FF4D6A', '#FF4D6A', '#FFFFFF', '#FFFFFF', '#FF4D6A', '#FF4D6A'],
    positions: [0, 0.2, 0.2, 0.4, 0.4, 0.6, 0.6, 0.8, 0.8, 1],
  },
  // Altın: ışıltılı sarı.
  gold: { colors: ['#E0A21C', '#FFE28A', '#FFC93C', '#FFF1B8', '#E0A21C'] },
  // Kutup ışığı: yeşilden mora.
  aurora: { colors: ['#2EE6A6', '#3DC8FF', '#7A6BFF', '#D46BFF'] },
  // Çöl gün batımı: mordan turuncuya, sarıya.
  sunset: { colors: ['#6B3FA0', '#C2457A', '#FF7A3D', '#FFB23C', '#FFE08A'] },
  // Vaha: turkuaz sudan palmiye yeşiline.
  oasis: { colors: ['#1FB5C9', '#2ED3B7', '#3DCB7E', '#8BD95A'] },
};

// ---------------------------------------------------------------------------
// Saçlar
// ---------------------------------------------------------------------------

const HAIR = {
  tuft: path()
    .moveTo(43, 10).quadTo(40, -5, 50, -7).quadTo(46, 1, 51, 9)
    .lineTo(51, 9).quadTo(54, -3, 63, -2).quadTo(57, 3, 58, 10).close().detach(),
  spiky: path()
    .moveTo(26, 18).lineTo(29, 1).lineTo(37, 10).lineTo(42, -6).lineTo(50, 7)
    .lineTo(58, -6).lineTo(63, 10).lineTo(71, 1).lineTo(74, 18).close().detach(),
  mohawk: path()
    .moveTo(42, 13).lineTo(40, -3).lineTo(45, 2).lineTo(48, -11).lineTo(52, -1)
    .lineTo(55, -10).lineTo(57, 2).lineTo(61, -2).lineTo(58, 13).close().detach(),
  pompadour: path()
    .moveTo(25, 20).cubicTo(22, -8, 62, -14, 76, 6).cubicTo(66, 1, 52, 8, 46, 20).close().detach(),
  pompadourShine: path().moveTo(32, 8).quadTo(46, -4, 62, 0).detach(),
};

export function HairLayer({ hair, scarf }: { hair: Hair | undefined; scarf: ScarfTone }) {
  switch (hair) {
    // Perçem: tepede iki minik tüy.
    case 'tuft':
      return <Path path={HAIR.tuft} color={INK.feather} />;
    // Dikenli saç.
    case 'spiky':
      return <Path path={HAIR.spiky} color={INK.featherDark} />;
    // Mohavk: atkı renginde ibik.
    case 'mohawk':
      return (
        <>
          <Path path={HAIR.mohawk} color={scarf.main} />
          <Line p1={vec(48, 10)} p2={vec(48, -4)} color={scarf.light} strokeWidth={1.6} strokeCap="round" opacity={0.7} />
        </>
      );
    // Kıvırcık: kabarık bulut.
    case 'curls':
      return (
        <>
          {[
            [27, 20, 8.5], [73, 20, 8.5], [36, 10, 10.5], [64, 10, 10.5], [50, 5, 12.5],
          ].map(([cx, cy, r]) => (
            <Circle key={`${cx}`} cx={cx!} cy={cy!} r={r!} color={INK.featherDark} />
          ))}
          {[[42, 3], [58, 6], [33, 13]].map(([cx, cy]) => (
            <Circle key={`h${cx}`} cx={cx!} cy={cy!} r={2.2} color={INK.feather} />
          ))}
        </>
      );
    // İki yandan topuz, atkı renginde tokalarla.
    case 'pigtails':
      return (
        <>
          <Circle cx={15} cy={40} r={9.5} color={INK.featherDark} />
          <Circle cx={85} cy={40} r={9.5} color={INK.featherDark} />
          <Circle cx={22.5} cy={36} r={3.4} color={scarf.main} />
          <Circle cx={77.5} cy={36} r={3.4} color={scarf.main} />
        </>
      );
    // Kabarık ön saç.
    case 'pompadour':
      return (
        <>
          <Path path={HAIR.pompadour} color={INK.featherDark} />
          <Path path={HAIR.pompadourShine} color={INK.feather} style="stroke" strokeWidth={2.2} strokeCap="round" />
        </>
      );
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Şapkalar
// ---------------------------------------------------------------------------

const HAT = {
  beanie: path().moveTo(21, 27).cubicTo(22, -3, 78, -3, 79, 27).close().detach(),
  cap: path().moveTo(20, 25).cubicTo(22, 0, 78, 0, 80, 25).close().detach(),
  crown: path()
    .moveTo(31, 16).lineTo(28, -5).lineTo(40, 5).lineTo(50, -10).lineTo(60, 5).lineTo(72, -5).lineTo(69, 16)
    .close().detach(),
  party: path().moveTo(35, 11).lineTo(50, -24).lineTo(65, 11).close().detach(),
  wizard: path().moveTo(28, 13).lineTo(46, -29).quadTo(56, -27, 60, -18).lineTo(72, 13).close().detach(),
  viking: path().moveTo(22, 24).cubicTo(24, 0, 76, 0, 78, 24).close().detach(),
  hornLeft: path().moveTo(26, 19).quadTo(9, 13, 11, -5).quadTo(19, 6, 32, 10).close().detach(),
  hornRight: path().moveTo(74, 19).quadTo(91, 13, 89, -5).quadTo(81, 6, 68, 10).close().detach(),
  flowerBand: path().moveTo(23, 24).cubicTo(30, 1, 70, 1, 77, 24).detach(),
  headband: path().moveTo(19, 36).cubicTo(19, -6, 81, -6, 81, 36).detach(),
  explorer: path().moveTo(20, 26).cubicTo(21, -4, 79, -4, 80, 26).close().detach(),
  // --- Çöl koleksiyonu ---
  fez: path().moveTo(33, 14).lineTo(37, -12).lineTo(63, -12).lineTo(67, 14).close().detach(),
  fezTassel: path().moveTo(50, -12).quadTo(66, -14, 70, -2).detach(),
  // Kefiye: tepeyi örten bez + iki yandan omuza inen kanatlar.
  keffiyehTop: path().moveTo(19, 30).cubicTo(18, -4, 82, -4, 81, 30).quadTo(50, 20, 19, 30).close().detach(),
  keffiyehLeft: path().moveTo(21, 22).quadTo(8, 34, 11, 58).lineTo(22, 56).quadTo(19, 38, 24, 28).close().detach(),
  keffiyehRight: path().moveTo(79, 22).quadTo(92, 34, 89, 58).lineTo(78, 56).quadTo(81, 38, 76, 28).close().detach(),
  agal: path().moveTo(21, 20).quadTo(50, 9, 79, 20).detach(),
  pith: path().moveTo(24, 20).cubicTo(26, -10, 74, -10, 76, 20).close().detach(),
  // Nemes: tepede bant, iki yanda omuza inen çizgili kanatlar.
  nemesTop: path().moveTo(20, 28).cubicTo(18, -6, 82, -6, 80, 28).quadTo(50, 16, 20, 28).close().detach(),
  nemesLeft: path().moveTo(22, 20).lineTo(6, 34).lineTo(10, 60).lineTo(23, 58).quadTo(19, 38, 25, 27).close().detach(),
  nemesRight: path().moveTo(78, 20).lineTo(94, 34).lineTo(90, 60).lineTo(77, 58).quadTo(81, 38, 75, 27).close().detach(),
  cobra: path().moveTo(50, 14).quadTo(44, 6, 47, 0).quadTo(50, -5, 53, 0).quadTo(56, 6, 50, 14).close().detach(),
  sunhatCrown: path().moveTo(30, 16).cubicTo(31, -12, 69, -12, 70, 16).close().detach(),
};

const FLOWERS = [
  [27, 18, '#FF7FA6'], [37, 9, '#FFFFFF'], [50, 5.5, '#FFD23C'], [63, 9, '#FFFFFF'], [73, 18, '#FF7FA6'],
] as const;

export function HatLayer({ hat, scarf }: { hat: Hat | undefined; scarf: ScarfTone }) {
  switch (hat) {
    case 'beanie':
      return (
        <>
          <Circle cx={50} cy={3} r={6.5} color={scarf.light} />
          <Path path={HAT.beanie} color={scarf.main} />
          <RoundedRect x={19} y={20} width={62} height={9} r={4.5} color={scarf.dark} />
        </>
      );
    case 'cap':
      return (
        <>
          <Path path={HAT.cap} color={scarf.main} />
          <RoundedRect x={56} y={19} width={36} height={7} r={3.5} color={scarf.dark} />
          <Circle cx={50} cy={5.5} r={2.6} color={scarf.dark} />
        </>
      );
    // Parti şapkası: benekli külah, tepesinde ponpon.
    case 'party':
      return (
        <>
          <Path path={HAT.party} color={scarf.main} />
          <Group clip={HAT.party}>
            {[[44, 2], [55, -4], [50, -13], [41, 9], [59, 8]].map(([cx, cy]) => (
              <Circle key={`${cx}`} cx={cx!} cy={cy!} r={2.4} color="#FFFFFF" opacity={0.85} />
            ))}
          </Group>
          <RoundedRect x={33} y={8} width={34} height={6} r={3} color={scarf.dark} />
          <Circle cx={50} cy={-24} r={5} color="#FFD23C" />
        </>
      );
    // Çiçek tacı.
    case 'flowers':
      return (
        <>
          <Path path={HAT.flowerBand} color="#3DBB6E" style="stroke" strokeWidth={3.4} strokeCap="round" />
          {FLOWERS.map(([cx, cy, color]) => (
            <Group key={cx}>
              <Circle cx={cx} cy={cy} r={5.6} color={color} />
              <Circle cx={cx} cy={cy} r={2.3} color={color === '#FFD23C' ? '#FF9A3D' : '#FFD23C'} />
            </Group>
          ))}
        </>
      );
    // Kulaklık: atkı renginde kulak yastıkları.
    case 'headphones':
      return (
        <>
          <Path path={HAT.headband} color={INK.eye} style="stroke" strokeWidth={5} strokeCap="round" />
          <RoundedRect x={11} y={27} width={13} height={21} r={6} color={scarf.main} />
          <RoundedRect x={76} y={27} width={13} height={21} r={6} color={scarf.main} />
          <RoundedRect x={11} y={31} width={5} height={13} r={2.5} color={scarf.dark} />
          <RoundedRect x={84} y={31} width={5} height={13} r={2.5} color={scarf.dark} />
        </>
      );
    case 'tophat':
      return (
        <>
          <RoundedRect x={31} y={-16} width={38} height={30} r={5} color={INK.eye} />
          <Rect x={31} y={3} width={38} height={6} color={scarf.main} />
          <RoundedRect x={20} y={9} width={60} height={7} r={3.5} color={INK.eye} />
        </>
      );
    // Viking miğferi: boynuzlu.
    case 'viking':
      return (
        <>
          <Path path={HAT.hornLeft} color={INK.cream} />
          <Path path={HAT.hornRight} color={INK.cream} />
          <Path path={HAT.viking} color="#9AA7B8" />
          <RoundedRect x={20} y={19} width={60} height={8} r={3.5} color="#6F7C90" />
          {[30, 50, 70].map((cx) => (
            <Circle key={cx} cx={cx} cy={23} r={1.8} color="#D5DCE6" />
          ))}
        </>
      );
    // Büyücü külahı: yıldızlı, ucu kıvrık.
    case 'wizard':
      return (
        <>
          <Path path={HAT.wizard} color="#6B4BD8" />
          <Circle cx={47} cy={-4} r={3.4} color="#FFD23C" />
          <Circle cx={57} cy={5} r={2} color="#FFD23C" />
          <Circle cx={40} cy={6} r={1.6} color="#FFD23C" />
          <Oval x={13} y={8} width={74} height={13} color="#5236B5" />
        </>
      );
    case 'crown':
      return (
        <>
          <Path path={HAT.crown} color="#FFC93C" />
          <RoundedRect x={29} y={11} width={42} height={7} r={3} color="#F0A81C" />
          <Circle cx={50} cy={14.5} r={2.6} color="#FF5C7A" />
          <Circle cx={38} cy={14.5} r={1.8} color="#4C9BFF" />
          <Circle cx={62} cy={14.5} r={1.8} color="#4C9BFF" />
        </>
      );
    // Kâşif kalpağı: kürklü, kulaklıklı (başlangıç paketine özel).
    case 'explorer':
      return (
        <>
          <RoundedRect x={12} y={22} width={14} height={26} r={7} color="#8B4A12" />
          <RoundedRect x={74} y={22} width={14} height={26} r={7} color="#8B4A12" />
          <Path path={HAT.explorer} color="#B5651D" />
          <RoundedRect x={17} y={17} width={66} height={12} r={6} color={INK.cream} />
          <Circle cx={50} cy={1} r={4.5} color={INK.cream} />
        </>
      );
    // Fes: kırmızı, tepesinden sarkan siyah püskül.
    case 'fez':
      return (
        <>
          <Path path={HAT.fez} color="#C8322B" />
          <Rect x={37} y={-12} width={26} height={4} color="#A32620" />
          <Path path={HAT.fezTassel} color={INK.eye} style="stroke" strokeWidth={1.8} strokeCap="round" />
          <RoundedRect x={67.5} y={-3} width={5} height={11} r={2.5} color={INK.eye} />
          <Circle cx={50} cy={-12} r={2.2} color={INK.eye} />
        </>
      );
    // Kefiye: beyaz bez, siyah agal bandı; kanatlarda atkı renginde ince şerit.
    case 'keffiyeh':
      return (
        <>
          <Path path={HAT.keffiyehLeft} color="#EFE6D2" />
          <Path path={HAT.keffiyehRight} color="#EFE6D2" />
          <Path path={HAT.keffiyehTop} color="#FFF9EC" />
          <Group clip={HAT.keffiyehTop} opacity={0.55}>
            {[28, 38, 48, 58, 68].map((lx) => (
              <Line key={lx} p1={vec(lx, 30)} p2={vec(lx + 5, -4)} color={scarf.main} strokeWidth={1.2} />
            ))}
          </Group>
          <Path path={HAT.agal} color={INK.eye} style="stroke" strokeWidth={4.6} strokeCap="round" />
          <Path path={HAT.agal} color="#4A5578" style="stroke" strokeWidth={1.2} strokeCap="round" />
        </>
      );
    // Kâşif mantar şapkası: haki kubbe, geniş siperlik, atkı renginde bant.
    case 'pith':
      return (
        <>
          <Oval x={12} y={13} width={76} height={13} color="#B9A26A" />
          <Path path={HAT.pith} color="#E2CF9A" />
          <RoundedRect x={24} y={12} width={52} height={7} r={3} color={scarf.main} />
          <Circle cx={50} cy={-3.5} r={3} color="#B9A26A" />
          <Line p1={vec(50, 0)} p2={vec(50, 11)} color="#B9A26A" strokeWidth={1.4} />
        </>
      );
    // Firavun başlığı (nemes): altın-lacivert çizgili, alında kobra.
    case 'pharaoh':
      return (
        <>
          {[HAT.nemesLeft, HAT.nemesRight].map((side, i) => (
            <Group key={i}>
              <Path path={side} color="#F2B92E" />
              <Group clip={side}>
                {[28, 36, 44, 52].map((ly) => (
                  <Rect key={ly} x={0} y={ly} width={100} height={4} color="#2B4FA8" />
                ))}
              </Group>
            </Group>
          ))}
          <Path path={HAT.nemesTop} color="#F2B92E" />
          <Group clip={HAT.nemesTop}>
            {[24, 34, 44, 56, 66, 76].map((lx) => (
              <Line key={lx} p1={vec(lx, 32)} p2={vec(50 + (lx - 50) * 0.55, -6)} color="#2B4FA8" strokeWidth={3.4} />
            ))}
          </Group>
          <Path path={HAT.cobra} color="#F2B92E" />
          <Path path={HAT.cobra} color="#B5811A" style="stroke" strokeWidth={1.2} />
          <Circle cx={50} cy={3} r={1.5} color="#E5484D" />
        </>
      );
    // Hasır güneş şapkası: çok geniş siperlik, atkı renginde kurdele.
    case 'sunhat':
      return (
        <>
          <Oval x={2} y={9} width={96} height={17} color="#D9B45C" />
          <Oval x={7} y={10.5} width={86} height={12} color="#EBCB7A" />
          <Path path={HAT.sunhatCrown} color="#EBCB7A" />
          <Group clip={HAT.sunhatCrown} opacity={0.5}>
            {[-6, 0, 6].map((ly) => (
              <Line key={ly} p1={vec(28, ly + 4)} p2={vec(72, ly + 4)} color="#C79A3E" strokeWidth={1.2} />
            ))}
          </Group>
          <RoundedRect x={30} y={10} width={40} height={6} r={2.5} color={scarf.main} />
        </>
      );
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Kıyafetler (gövde). Ayakta: gövde koordinatlarında (gövde ovali 22–78 × 42–91),
// atkının altında. Kayma pozunda sadeleşir (bkz. OutfitSlide).
// ---------------------------------------------------------------------------

const OUTFIT_TONE: Record<Outfit, { main: string; dark: string; trim: string }> = {
  kaftan: { main: '#2F8F9D', dark: '#226E7A', trim: '#F2C14E' },
  safari: { main: '#B79B5B', dark: '#927A41', trim: '#6B5A2E' },
  cape: { main: '#C8322B', dark: '#9C2420', trim: '#F2C14E' },
  poncho: { main: '#D9582B', dark: '#B0421C', trim: '#FFD23C' },
  royal: { main: '#FFFFFF', dark: '#E3DCC8', trim: '#F2B92E' },
};

/** Gövde ovali: kıyafet bunun dışına taşmaz (siluet bozulmaz). */
const BODY_CLIP = rrect(rect(22, 42, 56, 49), 28, 24.5);

const OUTFIT = {
  // Pelerin: omuzlardan yere açılan, gövdenin arkasında duran kumaş.
  capeBack: path().moveTo(24, 58).quadTo(8, 74, 11, 92).lineTo(89, 92).quadTo(92, 74, 76, 58).close().detach(),
  // Yelek: ortası açık iki yaka.
  vestLeft: path().moveTo(20, 60).lineTo(42, 66).quadTo(40, 80, 44, 92).lineTo(20, 92).close().detach(),
  vestRight: path().moveTo(80, 60).lineTo(58, 66).quadTo(60, 80, 56, 92).lineTo(80, 92).close().detach(),
  poncho: path().moveTo(18, 58).lineTo(82, 58).lineTo(80, 76).lineTo(50, 91).lineTo(20, 76).close().detach(),
  zigzag: (y: number) => {
    const b = path().moveTo(16, y);
    for (let x = 16, up = true; x < 84; x += 6, up = !up) b.lineTo(x + 6, y + (up ? -4 : 0));
    return b.detach();
  },
  collar: path().moveTo(26, 68).quadTo(50, 80, 74, 68).quadTo(74, 76, 70, 79).quadTo(50, 90, 30, 79).quadTo(26, 76, 26, 68).close().detach(),
  kiltTab: path().moveTo(45, 78).lineTo(55, 78).lineTo(53, 92).lineTo(47, 92).close().detach(),
};
const ZIGZAGS = [OUTFIT.zigzag(72), OUTFIT.zigzag(80)];

/** Gövdenin ARKASINDA kalan parça (yalnızca pelerin). Kanatlardan önce çizilir. */
export function OutfitBack({ outfit }: { outfit: Outfit | undefined }) {
  if (outfit !== 'cape') return null;
  const tone = OUTFIT_TONE.cape;
  return (
    <>
      <Path path={OUTFIT.capeBack} color={tone.main} />
      <Group clip={OUTFIT.capeBack}>
        <Rect x={0} y={87} width={100} height={3} color={tone.trim} />
      </Group>
    </>
  );
}

/** Gövdenin ÖNÜNDEKİ parça: karından sonra, atkıdan önce çizilir. */
export function OutfitFront({ outfit }: { outfit: Outfit | undefined }) {
  if (!outfit) return null;
  const tone = OUTFIT_TONE[outfit];
  switch (outfit) {
    // Uzun çöl entarisi: altın şeritli yaka çizgisi ve kuşak.
    case 'kaftan':
      return (
        <Group clip={BODY_CLIP}>
          <Rect x={20} y={62} width={60} height={32} color={tone.main} />
          <Rect x={47.5} y={62} width={5} height={32} color={tone.trim} />
          <Rect x={20} y={79} width={60} height={5} color="#C0552B" />
          <RoundedRect x={45} y={78} width={10} height={7} r={2} color={tone.trim} />
          <Rect x={20} y={88} width={60} height={2} color={tone.dark} />
        </Group>
      );
    // Cepli haki yelek: önü açık, karın görünür.
    case 'safari':
      return (
        <Group clip={BODY_CLIP}>
          <Path path={OUTFIT.vestLeft} color={tone.main} />
          <Path path={OUTFIT.vestRight} color={tone.main} />
          <RoundedRect x={26} y={79} width={11} height={8} r={1.5} color={tone.dark} />
          <RoundedRect x={63} y={79} width={11} height={8} r={1.5} color={tone.dark} />
          <Rect x={26} y={79} width={11} height={2.4} color={tone.trim} />
          <Rect x={63} y={79} width={11} height={2.4} color={tone.trim} />
          <Circle cx={41.5} cy={80} r={1.3} color={tone.trim} />
          <Circle cx={58.5} cy={80} r={1.3} color={tone.trim} />
        </Group>
      );
    // Pelerin: önde yalnızca omuzlardan inen iki ince kanat (asıl kumaş arkada).
    case 'cape':
      return (
        <Group clip={BODY_CLIP}>
          <Path path={OUTFIT.vestLeft} color={tone.main} />
          <Path path={OUTFIT.vestRight} color={tone.main} />
          <Rect x={20} y={62} width={8} height={32} color={tone.dark} opacity={0.5} />
          <Rect x={72} y={62} width={8} height={32} color={tone.dark} opacity={0.5} />
        </Group>
      );
    // Panço: önde sivrilen kumaş, zikzak desenli.
    case 'poncho':
      return (
        <Group clip={BODY_CLIP}>
          <Group clip={OUTFIT.poncho}>
            <Rect x={16} y={56} width={68} height={38} color={tone.main} />
            <Path path={ZIGZAGS[0]!} color={tone.trim} style="stroke" strokeWidth={2.4} strokeJoin="round" />
            <Path path={ZIGZAGS[1]!} color="#2F8F9D" style="stroke" strokeWidth={2.4} strokeJoin="round" />
            <Rect x={16} y={84} width={68} height={2} color={tone.dark} />
          </Group>
        </Group>
      );
    // Firavun giysisi: geniş altın yakalık ve beyaz etek, ortasında çizgili kuşak ucu.
    case 'royal':
      return (
        <Group clip={BODY_CLIP}>
          <Rect x={20} y={78} width={60} height={16} color={tone.main} />
          <Rect x={20} y={78} width={60} height={2.6} color={tone.trim} />
          <Path path={OUTFIT.kiltTab} color={tone.trim} />
          <Group clip={OUTFIT.kiltTab}>
            {[82, 87].map((ly) => (
              <Rect key={ly} x={44} y={ly} width={12} height={2} color="#2B4FA8" />
            ))}
          </Group>
          <Path path={OUTFIT.collar} color={tone.trim} />
          <Group clip={OUTFIT.collar}>
            {[32, 41, 50, 59, 68].map((lx) => (
              <Circle key={lx} cx={lx} cy={80 - Math.abs(lx - 50) * 0.28} r={1.9} color={lx % 2 ? '#E5484D' : '#2B4FA8'} />
            ))}
          </Group>
        </Group>
      );
  }
}

/**
 * Kayma pozu: penguen karnının üstünde, sırtı görünür. Gövde sağa bakacak
 * şekilde çizilir (gövde ovali 19–71 × cy∓19); kıyafet sırtın arka yarısını
 * örter, atkı bandının (x 35–48) gerisinde kalır. `cy`: gövde merkezi.
 */
export function OutfitSlide({ outfit, cy }: { outfit: Outfit | undefined; cy: number }) {
  if (!outfit) return null;
  const tone = OUTFIT_TONE[outfit];
  const body = rrect(rect(19, cy - 19, 52, 38), 26, 19);
  return (
    <>
      {/* Pelerin gövdenin gerisinde de dalgalanır. */}
      {outfit === 'cape' && <RoundedRect x={8} y={cy - 17} width={24} height={34} r={9} color={tone.dark} />}
      <Group clip={body}>
        {outfit === 'safari' ? (
          <>
            <Rect x={19} y={cy - 19} width={18} height={11} color={tone.main} />
            <Rect x={19} y={cy + 8} width={18} height={11} color={tone.main} />
          </>
        ) : outfit === 'royal' ? (
          <>
            <Rect x={19} y={cy - 19} width={11} height={38} color={tone.main} />
            <Rect x={30} y={cy - 19} width={5} height={38} color={tone.trim} />
          </>
        ) : (
          <>
            <Rect x={19} y={cy - 19} width={17} height={38} color={tone.main} />
            <Rect x={25} y={cy - 19} width={3} height={38} color={tone.trim} />
          </>
        )}
      </Group>
    </>
  );
}

// ---------------------------------------------------------------------------
// Gözlükler (yüzün üstünde; göz merkezleri x=38.5 ve 61.5, y=40)
// ---------------------------------------------------------------------------

const EYE_Y = 40;
const EYES = [38.5, 61.5] as const;

const heart = (cx: number) =>
  path()
    .moveTo(cx, EYE_Y + 10)
    .cubicTo(cx - 16, EYE_Y - 1, cx - 9, EYE_Y - 13, cx, EYE_Y - 5)
    .cubicTo(cx + 9, EYE_Y - 13, cx + 16, EYE_Y - 1, cx, EYE_Y + 10)
    .close().detach();
const HEARTS = EYES.map(heart);

/** Pilot camı: üstü düz, altı damla gibi sarkan. */
const aviator = (cx: number) =>
  path()
    .moveTo(cx - 10, EYE_Y - 7)
    .lineTo(cx + 10, EYE_Y - 7)
    .cubicTo(cx + 12, EYE_Y + 4, cx + 5, EYE_Y + 10, cx, EYE_Y + 10)
    .cubicTo(cx - 5, EYE_Y + 10, cx - 12, EYE_Y + 4, cx - 10, EYE_Y - 7)
    .close().detach();
const AVIATOR = EYES.map(aviator);

export function GlassesLayer({ glasses }: { glasses: Glasses | undefined }) {
  switch (glasses) {
    case 'round':
      return (
        <>
          {EYES.map((cx) => (
            <Circle key={cx} cx={cx} cy={EYE_Y} r={10} color={INK.eye} style="stroke" strokeWidth={1.8} />
          ))}
          <Line p1={vec(48.5, EYE_Y - 1)} p2={vec(51.5, EYE_Y - 1)} color={INK.eye} strokeWidth={1.8} strokeCap="round" />
        </>
      );
    // Güneş gözlüğü: gözleri örten koyu camlar, üstünde ince parıltı.
    case 'shades':
      return (
        <>
          {EYES.map((cx) => (
            <RoundedRect key={cx} x={cx - 10.5} y={EYE_Y - 7} width={21} height={14} r={5.5} color={INK.eye} />
          ))}
          <Line p1={vec(46, EYE_Y - 3)} p2={vec(54, EYE_Y - 3)} color={INK.eye} strokeWidth={2.4} strokeCap="round" />
          {EYES.map((cx) => (
            <Line
              key={`g${cx}`}
              p1={vec(cx - 6, EYE_Y - 1)}
              p2={vec(cx - 2, EYE_Y - 4)}
              color={INK.white}
              strokeWidth={1.4}
              strokeCap="round"
              opacity={0.55}
            />
          ))}
        </>
      );
    // Kalp gözlük: pembe, yarı saydam camlar.
    case 'hearts':
      return (
        <>
          {HEARTS.map((p, i) => (
            <Group key={i}>
              <Path path={p} color="#FF7FA6" opacity={0.45} />
              <Path path={p} color="#FF4D7E" style="stroke" strokeWidth={1.8} strokeJoin="round" />
            </Group>
          ))}
          <Line p1={vec(48, EYE_Y - 2)} p2={vec(52, EYE_Y - 2)} color="#FF4D7E" strokeWidth={1.8} strokeCap="round" />
        </>
      );
    // Monokl: tek gözde altın çerçeve, zincirli.
    case 'monocle':
      return (
        <>
          <Circle cx={EYES[1]} cy={EYE_Y} r={10.5} color="#E0A21C" style="stroke" strokeWidth={2.2} />
          <Line p1={vec(EYES[1] + 8, EYE_Y + 7)} p2={vec(EYES[1] + 11, EYE_Y + 24)} color="#E0A21C" strokeWidth={1.2} strokeCap="round" />
        </>
      );
    // Kayak gözlüğü: geniş tek cam.
    case 'goggles':
      return (
        <>
          <Rect x={15} y={EYE_Y - 4} width={70} height={7} color={INK.eye} />
          <RoundedRect x={25} y={EYE_Y - 10} width={50} height={20} r={9} color="#FF8A3D" />
          <RoundedRect x={28} y={EYE_Y - 7.5} width={44} height={15} r={7} color="#8FD3FF" opacity={0.3} />
          <Line p1={vec(33, EYE_Y - 1)} p2={vec(39, EYE_Y - 5)} color={INK.white} strokeWidth={1.6} strokeCap="round" opacity={0.8} />
        </>
      );
    // Pilot gözlüğü: altın çerçeve, damla biçimli yeşilimsi camlar.
    case 'aviator':
      return (
        <>
          {AVIATOR.map((p, i) => (
            <Group key={i}>
              <Path path={p} color="#3E6B5A" opacity={0.78} />
              <Path path={p} color="#E0A21C" style="stroke" strokeWidth={1.8} strokeJoin="round" />
            </Group>
          ))}
          <Line p1={vec(47, EYE_Y - 6)} p2={vec(53, EYE_Y - 6)} color="#E0A21C" strokeWidth={1.8} strokeCap="round" />
          <Line p1={vec(47.5, EYE_Y - 2)} p2={vec(52.5, EYE_Y - 2)} color="#E0A21C" strokeWidth={1.4} strokeCap="round" />
          {EYES.map((cx) => (
            <Line key={`a${cx}`} p1={vec(cx - 6, EYE_Y - 2)} p2={vec(cx - 2, EYE_Y - 5)} color={INK.white} strokeWidth={1.4} strokeCap="round" opacity={0.6} />
          ))}
        </>
      );
    // Kum fırtınası gözlüğü: deri kayış, pirinç çerçeveli iki yuvarlak cam.
    case 'sandgoggles':
      return (
        <>
          <Rect x={15} y={EYE_Y - 3.5} width={70} height={7} color="#7A4A21" />
          <Rect x={46} y={EYE_Y - 3} width={8} height={6} color="#5C3615" />
          {EYES.map((cx) => (
            <Group key={cx}>
              <Circle cx={cx} cy={EYE_Y} r={11} color="#B8862B" />
              <Circle cx={cx} cy={EYE_Y} r={8.2} color="#FFD98A" opacity={0.38} />
              <Circle cx={cx} cy={EYE_Y} r={8.2} color="#5C3615" style="stroke" strokeWidth={1.3} />
              <Line p1={vec(cx - 5, EYE_Y - 1)} p2={vec(cx - 1.5, EYE_Y - 5)} color={INK.white} strokeWidth={1.4} strokeCap="round" opacity={0.8} />
            </Group>
          ))}
        </>
      );
    default:
      return null;
  }
}

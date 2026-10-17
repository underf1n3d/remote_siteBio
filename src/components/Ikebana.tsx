'use client';

import { animate, useMotionValue, useMotionValueEvent } from 'framer-motion';
import { Dispatch, SetStateAction, useEffect, useId, useState } from 'react';
import { useLang } from './LangContext';

const labels = {
  ru: { projects: 'Проекты', about: 'Обо мне', contacts: 'Контакты', name: 'Underfined' },
  en: { projects: 'Projects', about: 'About', contacts: 'Contacts', name: 'Underfined' },
};

type SectionName = 'Проекты' | 'Обо мне' | 'Контакты';

interface IkebanaProps {
  activeSection: SectionName | null;
  setActiveSection: Dispatch<SetStateAction<SectionName | null>>;
  hoveredSection: SectionName | null;
  setHoveredSection: Dispatch<SetStateAction<SectionName | null>>;
  compact?: boolean;
}

type Pt = [number, number];
type Curve = [Pt, Pt, Pt, Pt];

const bezier = ([p0, p1, p2, p3]: Curve, t: number): Pt => {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
};

const normalAt = (curve: Curve, t: number): Pt => {
  const [x0, y0] = bezier(curve, Math.max(0, t - 0.01));
  const [x1, y1] = bezier(curve, Math.min(1, t + 0.01));
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  return [-(y1 - y0) / len, (x1 - x0) / len];
};

// Детерминированный «шум», чтобы кора не менялась между рендерами и на сервере
const noise = (i: number, seed: number) => {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const f = (n: number) => n.toFixed(1);

// Ветка как залитый контур, сужающийся от основания к кончику, плюс штрихи коры и блик.
// Геометрия считается один раз при загрузке модуля, в рантайме только статичные path
export const buildBranch = (curve: Curve, baseWidth: number, tipWidth: number, seed: number) => {
  const steps = 28;
  const left: string[] = [];
  const right: string[] = [];
  const shine: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y] = bezier(curve, t);
    const [nx, ny] = normalAt(curve, t);
    const w = (baseWidth + (tipWidth - baseWidth) * Math.pow(t, 0.75)) * (1 + 0.07 * Math.sin(t * 19 + seed)) / 2;
    left.push(`${f(x + nx * w)} ${f(y + ny * w)}`);
    right.push(`${f(x - nx * w)} ${f(y - ny * w)}`);
    if (t < 0.85) shine.push(`${f(x + nx * w * 0.45)} ${f(y + ny * w * 0.45)}`);
  }
  const body = `M ${left.join(' L ')} L ${right.reverse().join(' L ')} Z`;

  const bark: string[] = [];
  const ridges = Math.round(baseWidth * 2.2);
  for (let i = 0; i < ridges; i++) {
    const t0 = noise(i, seed) * 0.6;
    const t1 = t0 + 0.04 + noise(i + 50, seed) * 0.08;
    const w = (baseWidth + (tipWidth - baseWidth) * t0) / 2;
    const off = (noise(i + 100, seed) - 0.5) * 1.3 * w;
    const [x0, y0] = bezier(curve, t0);
    const [x1, y1] = bezier(curve, t1);
    const [nx, ny] = normalAt(curve, t0);
    bark.push(`M ${f(x0 + nx * off)} ${f(y0 + ny * off)} L ${f(x1 + nx * off)} ${f(y1 + ny * off)}`);
  }

  return { body, bark: bark.join(' '), shine: `M ${shine.join(' L ')}`, base: curve[0], tip: curve[3], curve };
};

const TREE = {
  trunk: buildBranch([[300, 585], [296.7, 520], [296.7, 466.7], [300, 420]], 11, 7, 1),
  projects: buildBranch([[300, 420], [230, 430], [140, 340], [100, 220]], 7, 1.6, 2),
  contacts: buildBranch([[300, 420], [370, 430], [460, 320], [500, 200]], 7, 1.6, 3),
  about: buildBranch([[300, 420], [275, 320], [325, 200], [300, 120]], 7.5, 1.6, 4),
};

// Лист, растущий из точки t на ветке и отклонённый от неё к кончику
const leafAt = (geo: ReturnType<typeof buildBranch>, t: number, side: 1 | -1) => {
  const [x, y] = bezier(geo.curve, t);
  const [ax, ay] = bezier(geo.curve, Math.max(0, t - 0.01));
  const [bx, by] = bezier(geo.curve, Math.min(1, t + 0.01));
  const rotate = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI + side * 48;
  return { x, y, rotate };
};

export const Branch = ({
  geo, highlighted = false, gid, name,
}: {
  geo: ReturnType<typeof buildBranch>; highlighted?: boolean; gid: string; name: string;
}) => {
  const grad = `${gid}-bark-${name}`;
  return (
    <g>
      <defs>
        {/* Старая кора у основания, молодой зелёный побег к кончику */}
        <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1={geo.base[0]} y1={geo.base[1]} x2={geo.tip[0]} y2={geo.tip[1]}>
          <stop offset="0%" stopColor="#5E4636" />
          <stop offset="55%" stopColor="#7C6146" />
          <stop offset="100%" stopColor="#8FA85A" />
        </linearGradient>
      </defs>
      <path d={geo.body} fill={`url(#${grad})`} />
      <path d={geo.bark} stroke="#2E2018" strokeOpacity={0.45} strokeWidth={0.8} strokeLinecap="round" fill="none" />
      <path d={geo.shine} stroke="#F4E8D2" strokeOpacity={0.22} strokeWidth={1} strokeLinecap="round" fill="none" />
      <path
        d={geo.body}
        fill="var(--color-juicy-orange)"
        opacity={highlighted ? 0.5 : 0}
        className="transition-opacity duration-500"
      />
    </g>
  );
};

// Общие градиенты листьев: тёмная верхняя половина, светлая нижняя, осенний вариант для подсветки
const LeafDefs = ({ gid }: { gid: string }) => (
  <defs>
    <linearGradient id={`${gid}-leaf-top`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7E9B4A" />
      <stop offset="100%" stopColor="#4F6B2C" />
    </linearGradient>
    <linearGradient id={`${gid}-leaf-bottom`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#A3BF6F" />
      <stop offset="100%" stopColor="#6E8B3D" />
    </linearGradient>
    <linearGradient id={`${gid}-leaf-autumn`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#FFC27A" />
      <stop offset="100%" stopColor="#E0601E" />
    </linearGradient>
  </defs>
);

const LEAF_TOP = 'M 6 0 C 11 -9, 26 -11, 40 0 Z';
const LEAF_BOTTOM = 'M 6 0 C 11 9, 26 11, 40 0 Z';
const LEAF_VEINS = 'M 6 0 L 38 0 M 13 0 Q 16 -4 19 -6.5 M 21 0 Q 24 -4 27 -6.3 M 29 0 Q 31 -3 33 -4.2 M 13 0 Q 16 4 19 6.5 M 21 0 Q 24 4 27 6.3 M 29 0 Q 31 3 33 4.2';

// Мон — японский герб: плоская сакура в золотом кольце на лакированном диске, медленно вращается.
// При наведении на ветку от него расходятся круги, как по воде. Всё на SMIL, без React-рендеров
const MonCrest = ({ x, y, rippling, gid }: { x: number; y: number; rippling: boolean; gid: string }) => (
  <g transform={`translate(${x} ${y})`} className="pointer-events-none">
    <defs>
      <radialGradient id={`${gid}-lacquer`} fx="0.4" fy="0.35">
        <stop offset="0%" stopColor="#4A2C1C" />
        <stop offset="100%" stopColor="#1E120B" />
      </radialGradient>
      <linearGradient id={`${gid}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F6D58A" />
        <stop offset="50%" stopColor="#C98A2E" />
        <stop offset="100%" stopColor="#F2C46A" />
      </linearGradient>
    </defs>

    {rippling &&
      [0, 1.2].map((begin) => (
        <circle key={begin} r={14} fill="none" stroke="#E0A030" strokeWidth={1} opacity={0}>
          <animate attributeName="r" values="14;34" dur="2.4s" begin={`${begin}s`} repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.6 0.4 1" />
          <animate attributeName="opacity" values="0.6;0" dur="2.4s" begin={`${begin}s`} repeatCount="indefinite" />
        </circle>
      ))}

    <circle r={14.5} fill={`url(#${gid}-lacquer)`} />
    <circle r={13.6} fill="none" stroke={`url(#${gid}-gold)`} strokeWidth={1.4} />
    <circle r={11.4} fill="none" stroke={`url(#${gid}-gold)`} strokeWidth={0.4} opacity={0.7} />

    <g>
      <animateTransform attributeName="transform" type="rotate" values="0;360" dur="48s" repeatCount="indefinite" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <g key={angle} transform={`rotate(${angle}) scale(0.36)`}>
          <path d={PETAL_PATH} fill="#FF8234" />
          <path d="M 0 -3 L 0 -12" stroke="#1E120B" strokeWidth={2.2} strokeLinecap="round" />
          <circle cx={0} cy={-13.5} r={2} fill="#1E120B" />
        </g>
      ))}
      <circle r={1.3} fill="#1E120B" />
    </g>
  </g>
);

// Анимация идёт одним прогрессом 0..1, а трансформации пишутся SVG-атрибутом transform:
// CSS-трансформы на SVG Safari считает от bbox, который меняется на ходу, и всё прыгает
const useProgress = (on: boolean, openDuration: number, closeDuration: number) => {
  const progress = useMotionValue(0);
  const [p, setP] = useState(0);
  useMotionValueEvent(progress, 'change', setP);

  useEffect(() => {
    const controls = animate(progress, on ? 1 : 0, {
      duration: on ? openDuration : closeDuration,
      ease: [0.45, 0, 0.2, 1],
    });
    return () => controls.stop();
  }, [on, progress, openDuration, closeDuration]);

  return p;
};

// Покачивание веток нативной SVG-анимацией, вращение вокруг точки (cx, cy)
const Sway = ({ amplitude, duration, cx, cy }: { amplitude: number; duration: number; cx: number; cy: number }) => (
  <animateTransform
    attributeName="transform"
    type="rotate"
    values={`${-amplitude} ${cx} ${cy}; ${amplitude} ${cx} ${cy}; ${-amplitude} ${cx} ${cy}`}
    keyTimes="0; 0.5; 1"
    calcMode="spline"
    keySplines="0.42 0 0.58 1; 0.42 0 0.58 1"
    dur={`${duration}s`}
    repeatCount="indefinite"
  />
);

const Leaf = ({ 
  x, y, scale = 1, rotate = 0, isHighlighted, gid 
}: { 
  x: number; y: number; scale?: number; rotate?: number; isHighlighted: boolean; gid: string;
}) => {
  const p = useProgress(isHighlighted, 0.6, 0.6);

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate + 12 * p}) scale(${scale})`}>
      <path d="M 0 0 L 6 0" stroke="#6B5038" strokeWidth={1.4} strokeLinecap="round" />
      <path d={LEAF_TOP} fill={`url(#${gid}-leaf-top)`} />
      <path d={LEAF_BOTTOM} fill={`url(#${gid}-leaf-bottom)`} />
      {p > 0 && (
        <path d={`${LEAF_TOP} ${LEAF_BOTTOM}`} fill={`url(#${gid}-leaf-autumn)`} opacity={0.9 * p} />
      )}
      <path d={LEAF_VEINS} stroke="#E8F0C8" strokeOpacity={0.4} strokeWidth={0.55} strokeLinecap="round" fill="none" />
    </g>
  );
};


// Лепесток сакуры с выемкой на кончике, растёт от (0,0) вверх
const PETAL_PATH =
  'M 0 0 C -7 -4, -12 -12, -11 -19 C -10 -25, -5 -28, -2 -26 L 0 -23 L 2 -26 C 5 -28, 10 -25, 11 -19 C 12 -12, 7 -4, 0 0 Z';
const VEINS_PATH = 'M 0 -2 L 0 -21 M 0 -8 Q -4 -13 -6 -19 M 0 -8 Q 4 -13 6 -19';
const SEPAL_PATH = 'M 0 0 C -3 -4, -3.5 -9, 0 -13 C 3.5 -9, 3 -4, 0 0 Z';
const BUD_PATH = 'M 0 4 C -9 2, -10 -9, -5 -16 C -3 -19, -1 -21, 0 -22 C 1 -21, 3 -19, 5 -16 C 10 -9, 9 2, 0 4 Z';

const BLOSSOM_SCALE = 1.5;
const OUTER_PETALS = [0, 72, 144, 216, 288];
const INNER_PETALS = [36, 108, 180, 252, 324];
const PETALS = [
  ...OUTER_PETALS.map((angle, i) => ({ angle, inner: false, delay: i * 0.05 })),
  ...INNER_PETALS.map((angle, i) => ({ angle, inner: true, delay: 0.15 + i * 0.05 })),
];
const STAMENS = Array.from({ length: 14 }, (_, i) => ({
  angle: (i * 360) / 14 + (i % 2 ? 6 : 0),
  len: 6 + (i % 3) * 1.6,
}));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
// Доля общего прогресса p, отведённая на отрезок [start, start + span]
const phase = (p: number, start: number, span: number) => smooth(clamp01((p - start) / span));

export const Blossom = ({ 
  x, y, isActive, isHovered, size = BLOSSOM_SCALE 
}: { 
  x: number; y: number; isActive: boolean; isHovered: boolean; size?: number;
}) => {
  const p = useProgress(isActive || isHovered, 2.2, 1.4);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const petalGrad = `petal-${uid}`;
  const innerGrad = `petal-inner-${uid}`;
  const budGrad = `bud-${uid}`;
  const centerGrad = `center-${uid}`;

  const budP = phase(p, 0, 0.45);
  const sepalP = phase(p, 0, 0.7);
  const stamenP = phase(p, 0.5, 0.5);

  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <defs>
        {/* Бледное основание лепестка, насыщенный кончик */}
        <linearGradient id={petalGrad} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFF4E6" />
          <stop offset="45%" stopColor="#FFC48F" />
          <stop offset="100%" stopColor="#FF8234" />
        </linearGradient>
        <linearGradient id={innerGrad} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFFAF2" />
          <stop offset="55%" stopColor="#FFD4AC" />
          <stop offset="100%" stopColor="#FF9A55" />
        </linearGradient>
        <linearGradient id={budGrad} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#7E9B4A" />
          <stop offset="55%" stopColor="#C9B27A" />
          <stop offset="100%" stopColor="#FF9A55" />
        </linearGradient>
        <radialGradient id={centerGrad}>
          <stop offset="0%" stopColor="#E9F0B0" />
          <stop offset="100%" stopColor="#A3BF6F" />
        </radialGradient>
      </defs>

      <circle r={lerp(15, 30, p)} fill="var(--color-juicy-orange)" opacity={0.12 * p} />

      {/* Чашелистики видны и у бутона, и между раскрытыми лепестками */}
      {OUTER_PETALS.map((angle, i) => (
        <path
          key={`sepal-${i}`}
          d={SEPAL_PATH}
          fill="#7E9B4A"
          opacity={lerp(0.95, 0.85, sepalP)}
          transform={`rotate(${lerp((i - 2) * 22, angle + 36, sepalP)}) scale(${lerp(1, 1.15, sepalP)})`}
        />
      ))}

      {/* Закрытый бутон */}
      {budP < 1 && (
        <g opacity={1 - budP} transform={`scale(${lerp(1, 0.4, budP)})`}>
          <path d="M 0 5.5 C -9 3.5, -10 -7.5, -5 -14.5 C -3 -17.5, -1 -19.5, 0 -20.5 C 1 -19.5, 3 -17.5, 5 -14.5 C 10 -7.5, 9 3.5, 0 5.5 Z" fill="#3a2410" opacity={0.18} />
          <path d={BUD_PATH} fill={`url(#${budGrad})`} />
          <path d="M 0 2 C -2 -6, -1 -14, 0 -20" stroke="#6b5a2e" strokeWidth={0.6} strokeOpacity={0.35} fill="none" />
        </g>
      )}

      {/* Раскрытый цветок: внешний и внутренний круг лепестков */}
      {p > 0 &&
        PETALS.map(({ angle, inner, delay }, i) => {
          const lp = phase(p, delay, 0.65);
          if (lp <= 0) return null;
          const rotate = lerp(angle * 0.15, angle + (inner ? 0 : i * 1.5), lp);
          const scale = lerp(0.2, inner ? 0.78 : 1, lp);
          return (
            <g key={`petal-${i}`} opacity={clamp01(lp * 1.6)} transform={`rotate(${rotate}) scale(${scale})`}>
              <path d={PETAL_PATH} fill={`url(#${inner ? innerGrad : petalGrad})`} stroke="#E0702E" strokeOpacity={0.25} strokeWidth={0.4} />
              <path d={VEINS_PATH} stroke="#D9622A" strokeWidth={0.5} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
            </g>
          );
        })}

      {/* Тычинки */}
      {stamenP > 0 && (
        <g opacity={stamenP} transform={`scale(${stamenP})`}>
          {STAMENS.map(({ angle, len }, i) => {
            const rad = (angle * Math.PI) / 180;
            const ex = Math.sin(rad) * len;
            const ey = -Math.cos(rad) * len;
            return (
              <g key={`stamen-${i}`}>
                <line x1={0} y1={0} x2={ex} y2={ey} stroke="#F7E7C6" strokeWidth={0.6} />
                <circle cx={ex} cy={ey} r={0.95} fill={i % 2 ? '#E0A030' : '#C9761E'} />
              </g>
            );
          })}
          <circle r={2.6} fill={`url(#${centerGrad})`} />
        </g>
      )}
    </g>
  );
};

export const Ikebana = ({
  activeSection, setActiveSection, hoveredSection, setHoveredSection, compact
}: IkebanaProps) => {
  const { lang } = useLang();
  const t = labels[lang];
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const handleSelect = (section: SectionName) => {
    setActiveSection(activeSection === section ? null : section);
  };

  const labelSize = compact ? 'text-xl' : 'text-3xl sm:text-4xl md:text-5xl';
  const nameSize = compact ? 'text-base' : 'text-xl sm:text-2xl md:text-3xl';

  const branchProps = (section: SectionName) => ({
    isHovered: hoveredSection === section,
    isActive: activeSection === section,
    highlighted: hoveredSection === section || activeSection === section,
  });

  return (
    <div className="relative w-full aspect-square flex items-center justify-center select-none">
      <svg viewBox="-50 50 700 600" className="w-full h-full overflow-visible">
        <LeafDefs gid={gid} />
        <defs>
          <linearGradient id={`${gid}-bowl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B5F66" />
            <stop offset="100%" stopColor="#2B2E33" />
          </linearGradient>
          <linearGradient id={`${gid}-water`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9FB3BF" stopOpacity={0.25} />
            <stop offset="50%" stopColor="#DCE8EE" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#9FB3BF" stopOpacity={0.25} />
          </linearGradient>
        </defs>

        {/* Плоская ваза суйбан, из которой растёт композиция */}
        <g>
          <path d="M 240 588 Q 244 606 262 610 L 338 610 Q 356 606 360 588 Z" fill={`url(#${gid}-bowl)`} />
          <ellipse cx={300} cy={588} rx={60} ry={5} fill={`url(#${gid}-water)`} />
          <path d="M 240 588 Q 300 594 360 588" stroke="#C9CDD2" strokeOpacity={0.35} strokeWidth={0.8} fill="none" />
        </g>

        <g>
          <Sway amplitude={0.5} duration={9} cx={300} cy={580} />
          <Branch geo={TREE.trunk} gid={gid} name="trunk" />
          <Leaf gid={gid} {...leafAt(TREE.trunk, 0.35, -1)} scale={0.9} isHighlighted={false} />
          <Leaf gid={gid} {...leafAt(TREE.trunk, 0.62, 1)} scale={0.9} isHighlighted={false} />
        </g>


        <g
          className="cursor-pointer"
          onClick={() => handleSelect('Проекты')}
          onMouseEnter={() => setHoveredSection('Проекты')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <Sway amplitude={1.2} duration={6} cx={300} cy={420} />
          <Branch geo={TREE.projects} gid={gid} name="projects" highlighted={branchProps('Проекты').highlighted} />
          <Leaf gid={gid} {...leafAt(TREE.projects, 0.3, 1)} isHighlighted={branchProps('Проекты').isHovered} />
          <Leaf gid={gid} {...leafAt(TREE.projects, 0.62, -1)} isHighlighted={branchProps('Проекты').isHovered} />
          <Blossom x={100} y={220} isActive={branchProps('Проекты').isActive} isHovered={branchProps('Проекты').isHovered} />

          <text
            x={100} y={220} dx={-50} dy={10}
            textAnchor="end"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Проекты').highlighted ? 'fill-juicy-orange' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
          >
            {t.projects}
          </text>
        </g>


        <g
          className="cursor-pointer"
          onClick={() => handleSelect('Контакты')}
          onMouseEnter={() => setHoveredSection('Контакты')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <Sway amplitude={1} duration={7} cx={300} cy={420} />
          <Branch geo={TREE.contacts} gid={gid} name="contacts" highlighted={branchProps('Контакты').highlighted} />
          <Leaf gid={gid} {...leafAt(TREE.contacts, 0.3, -1)} isHighlighted={branchProps('Контакты').isHovered} />
          <Leaf gid={gid} {...leafAt(TREE.contacts, 0.62, 1)} isHighlighted={branchProps('Контакты').isHovered} />
          <Blossom x={500} y={200} isActive={branchProps('Контакты').isActive} isHovered={branchProps('Контакты').isHovered} />

          <text
            x={500} y={200} dx={50} dy={10}
            textAnchor="start"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Контакты').highlighted ? 'fill-juicy-orange' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
          >
            {t.contacts}
          </text>
        </g>


        <g
          className="cursor-pointer"
          onClick={() => handleSelect('Обо мне')}
          onMouseEnter={() => setHoveredSection('Обо мне')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <Sway amplitude={1.3} duration={5.5} cx={300} cy={420} />
          <Branch geo={TREE.about} gid={gid} name="about" highlighted={branchProps('Обо мне').highlighted} />
          <Leaf gid={gid} {...leafAt(TREE.about, 0.38, -1)} isHighlighted={branchProps('Обо мне').isHovered} />
          <Leaf gid={gid} {...leafAt(TREE.about, 0.66, 1)} isHighlighted={branchProps('Обо мне').isHovered} />
          <Blossom x={300} y={120} isActive={branchProps('Обо мне').isActive} isHovered={branchProps('Обо мне').isHovered} />

          <text
            x={300} y={120} dy={-48}
            textAnchor="middle"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Обо мне').highlighted ? 'fill-juicy-orange' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
          >
            {t.about}
          </text>
        </g>


        <g className="cursor-pointer" onClick={() => handleSelect('Контакты')}>
          <circle cx={300} cy={420} r={55} fill="var(--color-cream-peach)" className="opacity-30 dark:fill-dark-bg transition-colors duration-300" />
          <MonCrest x={300} y={420} rippling={!!(hoveredSection || activeSection)} gid={gid} />
          <text
            x={300} y={420} dy={40}
            textAnchor="middle"
            className={`${nameSize} font-serif tracking-[0.25em] font-bold fill-olive-green dark:fill-cream-peach/90 select-none uppercase hover:fill-juicy-orange dark:hover:fill-juicy-orange transition-colors duration-300`}
          >
            {t.name}
          </text>
        </g>
      </svg>
    </div>
  );
};

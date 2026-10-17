'use client';

import { animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTime, MotionValue } from 'framer-motion';
import { Dispatch, ReactNode, SetStateAction, SVGProps, useEffect, useId, useRef } from 'react';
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

// Safari плохо применяет CSS-трансформации (transform-box / transform-origin) к элементам SVG,
// поэтому все движения здесь пишутся напрямую в атрибут transform: точка вращения задаётся явно.
const useAttr = <T,>(value: MotionValue<T>, apply: (v: T) => void) => {
  useMotionValueEvent(value, 'change', apply);
};

const Sway = ({
  amplitude, duration, cx, cy, children, ...rest
}: {
  amplitude: number; duration: number; cx: number; cy: number; children: ReactNode;
} & Omit<SVGProps<SVGGElement>, 'transform'>) => {
  const ref = useRef<SVGGElement>(null);
  const time = useTime();
  useAttr(time, (t) => {
    const angle = -amplitude * Math.cos((2 * Math.PI * t) / (duration * 1000));
    ref.current?.setAttribute('transform', `rotate(${angle.toFixed(3)} ${cx} ${cy})`);
  });
  return (
    <g ref={ref} transform={`rotate(${-amplitude} ${cx} ${cy})`} {...rest}>
      {children}
    </g>
  );
};

const Leaf = ({
  x, y, scale = 1, rotate = 0, isHighlighted
}: {
  x: number; y: number; scale?: number; rotate?: number; isHighlighted: boolean;
}) => {
  const ref = useRef<SVGGElement>(null);
  const angle = useSpring(rotate, { stiffness: 60, damping: 14 });
  const toTransform = (a: number) => `translate(${x} ${y}) rotate(${a}) scale(${scale})`;

  useEffect(() => {
    angle.set(isHighlighted ? rotate + 12 : rotate);
  }, [angle, isHighlighted, rotate]);
  useAttr(angle, (a) => ref.current?.setAttribute('transform', toTransform(a)));

  return (
    <g ref={ref} transform={toTransform(rotate)}>
      <motion.path
        d="M 0 0 C 12 -18, 30 -12, 36 0 C 30 12, 12 18, 0 0 Z"
        fill="currentColor"
        initial={false}
        animate={{ color: isHighlighted ? 'var(--color-juicy-orange)' : 'var(--color-olive-green)' }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
        style={{ opacity: isHighlighted ? 1 : 0.55 }}
      />
    </g>
  );
};


// Лепесток сакуры с выемкой на кончике, растёт от (0,0) вверх
const PETAL_PATH =
  'M 0 0 C -7 -4, -12 -12, -11 -19 C -10 -25, -5 -28, -2 -26 L 0 -23 L 2 -26 C 5 -28, 10 -25, 11 -19 C 12 -12, 7 -4, 0 0 Z';
const VEINS_PATH = 'M 0 -2 L 0 -21 M 0 -8 Q -4 -13 -6 -19 M 0 -8 Q 4 -13 6 -19';
const SEPAL_PATH = 'M 0 0 C -3 -4, -3.5 -9, 0 -13 C 3.5 -9, 3 -4, 0 0 Z';
const BUD_PATH = 'M 0 4 C -9 2, -10 -9, -5 -16 C -3 -19, -1 -21, 0 -22 C 1 -21, 3 -19, 5 -16 C 10 -9, 9 2, 0 4 Z';

const BLOSSOM_SCALE = 1.6;

const OUTER_PETALS = [0, 72, 144, 216, 288];
const INNER_PETALS = [36, 108, 180, 252, 324];
const PETALS = [
  ...OUTER_PETALS.map((a, i) => ({ a, inner: false, tilt: i * 1.5, delay: i * 0.035 })),
  ...INNER_PETALS.map((a, i) => ({ a, inner: true, tilt: 0, delay: 0.1 + i * 0.035 })),
];
// Координаты округлены: иначе Math.sin/cos на сервере и в браузере расходятся в последнем знаке и ломают гидратацию
const STAMENS = Array.from({ length: 14 }, (_, i) => {
  const rad = (((i * 360) / 14 + (i % 2 ? 6 : 0)) * Math.PI) / 180;
  const len = 6 + (i % 3) * 1.6;
  return { ex: Math.round(Math.sin(rad) * len * 1000) / 1000, ey: Math.round(-Math.cos(rad) * len * 1000) / 1000 };
});

const OPEN_DURATION = 2.8;
const CLOSE_DURATION = 1.8;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// Доля отрезка [from, to] общего прогресса, сглаженная smootherstep — без рывков на стыках фаз
const phase = (p: number, from: number, to: number) => {
  const t = clamp01((p - from) / (to - from));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Все части цветка — функции одного прогресса раскрытия 0..1
const budState = (p: number) => {
  const swell = phase(p, 0, 0.15) * (1 - phase(p, 0.15, 0.4));
  const fade = phase(p, 0.12, 0.42);
  return { scale: 1 + swell * 0.08 - fade * 0.45, opacity: 1 - fade };
};
const sepalState = (p: number, i: number, angle: number) => {
  const t = phase(p, 0.08, 0.7);
  return { rotate: lerp((i - 2) * 22, angle + 36, t), scale: lerp(1, 1.15, t), opacity: lerp(0.95, 0.85, t) };
};
const petalState = (p: number, { a, inner, tilt, delay }: (typeof PETALS)[number]) => {
  const t = phase(p, 0.12 + delay, 0.75 + delay);
  return { rotate: lerp(a * 0.15, a + tilt, t), scale: lerp(0.2, inner ? 0.78 : 1, t), opacity: phase(p, 0.12 + delay, 0.3 + delay) };
};
const stamenState = (p: number) => {
  const t = phase(p, 0.55, 1);
  return { scale: t, opacity: t };
};

const Blossom = ({
  x, y, isActive, isHovered
}: {
  x: number; y: number; isActive: boolean; isHovered: boolean;
}) => {
  const blooming = isActive || isHovered;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const petalGrad = `petal-${uid}`;
  const innerGrad = `petal-inner-${uid}`;
  const budGrad = `bud-${uid}`;
  const centerGrad = `center-${uid}`;

  const progress = useMotionValue(blooming ? 1 : 0);
  const glowRef = useRef<SVGCircleElement>(null);
  const budRef = useRef<SVGGElement>(null);
  const sepalRefs = useRef<(SVGPathElement | null)[]>([]);
  const petalRefs = useRef<(SVGGElement | null)[]>([]);
  const stamenRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const controls = animate(progress, blooming ? 1 : 0, {
      duration: blooming ? OPEN_DURATION : CLOSE_DURATION,
      ease: [0.4, 0, 0.2, 1],
    });
    return () => controls.stop();
  }, [blooming, progress]);

  useAttr(progress, (p) => {
    const glow = phase(p, 0.2, 1);
    glowRef.current?.setAttribute('r', String(15 + 15 * glow));
    glowRef.current?.setAttribute('opacity', String(0.12 * glow));

    const bud = budState(p);
    budRef.current?.setAttribute('transform', `translate(0 4) scale(${bud.scale}) translate(0 -4)`);
    budRef.current?.setAttribute('opacity', String(bud.opacity));

    OUTER_PETALS.forEach((angle, i) => {
      const s = sepalState(p, i, angle);
      sepalRefs.current[i]?.setAttribute('transform', `rotate(${s.rotate}) scale(${s.scale})`);
      sepalRefs.current[i]?.setAttribute('opacity', String(s.opacity));
    });

    PETALS.forEach((petal, i) => {
      const s = petalState(p, petal);
      petalRefs.current[i]?.setAttribute('transform', `rotate(${s.rotate}) scale(${s.scale})`);
      petalRefs.current[i]?.setAttribute('opacity', String(s.opacity));
    });

    const st = stamenState(p);
    stamenRef.current?.setAttribute('transform', `scale(${st.scale})`);
    stamenRef.current?.setAttribute('opacity', String(st.opacity));
  });

  // Начальные атрибуты для первого рендера (дальше их обновляет useAttr)
  const p0 = progress.get();
  const bud0 = budState(p0);
  const stamen0 = stamenState(p0);
  const glow0 = phase(p0, 0.2, 1);

  return (
    <g transform={`translate(${x} ${y}) scale(${BLOSSOM_SCALE})`}>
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

      <circle ref={glowRef} r={15 + 15 * glow0} opacity={0.12 * glow0} fill="var(--color-juicy-orange)" />

      {/* Чашелистики видны и у бутона, и между раскрытыми лепестками */}
      {OUTER_PETALS.map((angle, i) => {
        const s = sepalState(p0, i, angle);
        return (
          <path
            key={`sepal-${i}`}
            ref={(el) => { sepalRefs.current[i] = el; }}
            d={SEPAL_PATH}
            fill="#7E9B4A"
            transform={`rotate(${s.rotate}) scale(${s.scale})`}
            opacity={s.opacity}
          />
        );
      })}

      {/* Закрытый бутон. Тень — смещённая полупрозрачная копия: SVG-фильтры в Safari перерисовываются каждый кадр */}
      <g ref={budRef} transform={`translate(0 4) scale(${bud0.scale}) translate(0 -4)`} opacity={bud0.opacity}>
        <path d={BUD_PATH} fill="#3a2410" opacity={0.15} transform="translate(0 1.2)" />
        <path d={BUD_PATH} fill={`url(#${budGrad})`} />
        <path d="M 0 2 C -2 -6, -1 -14, 0 -20" stroke="#6b5a2e" strokeWidth={0.6} strokeOpacity={0.35} fill="none" />
      </g>

      {/* Раскрытый цветок: внешний и внутренний круг лепестков */}
      {PETALS.map((petal, i) => {
        const s = petalState(p0, petal);
        return (
          <g
            key={`petal-${i}`}
            ref={(el) => { petalRefs.current[i] = el; }}
            transform={`rotate(${s.rotate}) scale(${s.scale})`}
            opacity={s.opacity}
          >
            <path d={PETAL_PATH} fill="#3a2410" opacity={0.08} transform="translate(0 1)" />
            <path d={PETAL_PATH} fill={`url(#${petal.inner ? innerGrad : petalGrad})`} stroke="#E27A3A" strokeOpacity={0.2} strokeWidth={0.4} />
            <path d={VEINS_PATH} stroke="#D9622A" strokeWidth={0.5} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Тычинки */}
      <g ref={stamenRef} transform={`scale(${stamen0.scale})`} opacity={stamen0.opacity}>
        {STAMENS.map(({ ex, ey }, i) => (
          <g key={`stamen-${i}`}>
            <line x1={0} y1={0} x2={ex} y2={ey} stroke="#F7E7C6" strokeWidth={0.6} />
            <circle cx={ex} cy={ey} r={0.95} fill={i % 2 ? '#E0A030' : '#C9761E'} />
          </g>
        ))}
        <circle r={2.6} fill={`url(#${centerGrad})`} />
      </g>
    </g>
  );
};

export const Ikebana = ({
  activeSection, setActiveSection, hoveredSection, setHoveredSection, compact
}: IkebanaProps) => {
  const { lang } = useLang();
  const t = labels[lang];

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
        

        <Sway
          amplitude={0.5} duration={9} cx={300} cy={580}
        >
          <motion.path
            d="M300,580 Q295,490 300,420"
            stroke="var(--color-olive-green)"
            strokeWidth="4"
            fill="transparent"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="opacity-60 dark:opacity-40"
          />
          <Leaf x={296} y={530} rotate={-40} scale={0.9} isHighlighted={false} />
          <Leaf x={304} y={475} rotate={40} scale={0.9} isHighlighted={false} />
        </Sway>


        <Sway
          amplitude={1.2} duration={6} cx={300} cy={420}
          className="cursor-pointer"
          onClick={() => handleSelect('Проекты')}
          onMouseEnter={() => setHoveredSection('Проекты')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <motion.path
            d="M300,420 C230,430 140,340 100,220"
            stroke={branchProps('Проекты').highlighted ? 'var(--color-juicy-orange)' : 'var(--color-olive-green)'}
            strokeWidth={branchProps('Проекты').highlighted ? '3.5' : '2.5'}
            fill="transparent" strokeLinecap="round"
            className="opacity-75 dark:opacity-50 transition-all duration-500"
          />
          <Leaf x={240} y={395} rotate={-50} scale={1} isHighlighted={branchProps('Проекты').isHovered} />
          <Leaf x={165} y={320} rotate={-130} scale={1} isHighlighted={branchProps('Проекты').isHovered} />
          <Blossom x={100} y={220} isActive={branchProps('Проекты').isActive} isHovered={branchProps('Проекты').isHovered} />

          <motion.text
            x={100} y={220} dx={-50} dy={10}
            textAnchor="end"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Проекты').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.projects}
          </motion.text>
        </Sway>


        <Sway
          amplitude={1} duration={7} cx={300} cy={420}
          className="cursor-pointer"
          onClick={() => handleSelect('Контакты')}
          onMouseEnter={() => setHoveredSection('Контакты')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <motion.path
            d="M300,420 C370,430 460,320 500,200"
            stroke={branchProps('Контакты').highlighted ? 'var(--color-juicy-orange)' : 'var(--color-olive-green)'}
            strokeWidth={branchProps('Контакты').highlighted ? '3.5' : '2.5'}
            fill="transparent" strokeLinecap="round"
            className="opacity-75 dark:opacity-50 transition-all duration-500"
          />
          <Leaf x={360} y={390} rotate={50} scale={1} isHighlighted={branchProps('Контакты').isHovered} />
          <Leaf x={435} y={310} rotate={130} scale={1} isHighlighted={branchProps('Контакты').isHovered} />
          <Blossom x={500} y={200} isActive={branchProps('Контакты').isActive} isHovered={branchProps('Контакты').isHovered} />

          <motion.text
            x={500} y={200} dx={50} dy={10}
            textAnchor="start"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Контакты').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.contacts}
          </motion.text>
        </Sway>


        <Sway
          amplitude={1.3} duration={5.5} cx={300} cy={420}
          className="cursor-pointer"
          onClick={() => handleSelect('Обо мне')}
          onMouseEnter={() => setHoveredSection('Обо мне')}
          onMouseLeave={() => setHoveredSection(null)}
        >
          <motion.path
            d="M300,420 C275,320 325,200 300,120"
            stroke={branchProps('Обо мне').highlighted ? 'var(--color-juicy-orange)' : 'var(--color-olive-green)'}
            strokeWidth={branchProps('Обо мне').highlighted ? '3.5' : '2.5'}
            fill="transparent" strokeLinecap="round"
            className="opacity-80 dark:opacity-55 transition-all duration-500"
          />
          <Leaf x={288} y={300} rotate={-90} scale={1} isHighlighted={branchProps('Обо мне').isHovered} />
          <Leaf x={315} y={210} rotate={90} scale={1} isHighlighted={branchProps('Обо мне').isHovered} />
          <Blossom x={300} y={120} isActive={branchProps('Обо мне').isActive} isHovered={branchProps('Обо мне').isHovered} />

          <motion.text
            x={300} y={120} dy={-52}
            textAnchor="middle"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Обо мне').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.about}
          </motion.text>
        </Sway>


        <g className="cursor-pointer" onClick={() => handleSelect('Контакты')}>
          <circle cx={300} cy={420} r={55} fill="var(--color-cream-peach)" className="opacity-30 dark:fill-dark-bg transition-colors duration-300" />
          <circle cx={300} cy={420} r={14} fill="transparent" stroke="var(--color-olive-green)" strokeWidth="1.5" className="opacity-70" />
          <circle cx={300} cy={420} r={6} fill="var(--color-juicy-orange)" />
          <motion.text
            x={300} y={420} dy={40}
            textAnchor="middle"
            className={`${nameSize} font-serif tracking-[0.25em] font-bold fill-olive-green dark:fill-cream-peach/90 select-none uppercase hover:fill-juicy-orange dark:hover:fill-juicy-orange transition-colors duration-300`}
            whileHover={{ scale: 1.05 }}
          >
            {t.name}
          </motion.text>
        </g>
      </svg>
    </div>
  );
};

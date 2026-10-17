'use client';

import { motion } from 'framer-motion';
import { Dispatch, SetStateAction, useId } from 'react';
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

const Leaf = ({ 
  x, y, scale = 1, rotate = 0, isHighlighted 
}: { 
  x: number; y: number; scale?: number; rotate?: number; isHighlighted: boolean;
}) => (
  <motion.g
    style={{ x, y, rotate, scale, originX: '0px', originY: '0px' }}
    animate={{ scale, rotate: isHighlighted ? rotate + 12 : rotate }}
    transition={{ type: 'spring', stiffness: 80, damping: 12 }}
  >
    <motion.path
      d="M 0 0 C 12 -18, 30 -12, 36 0 C 30 12, 12 18, 0 0 Z"
      fill="currentColor"
      className="transition-colors duration-500"
      animate={{ color: isHighlighted ? 'var(--color-juicy-orange)' : 'var(--color-olive-green)' }}
      style={{ opacity: isHighlighted ? 1 : 0.55 }}
    />
  </motion.g>
);


// Лепесток сакуры с выемкой на кончике, растёт от (0,0) вверх
const PETAL_PATH =
  'M 0 0 C -7 -4, -12 -12, -11 -19 C -10 -25, -5 -28, -2 -26 L 0 -23 L 2 -26 C 5 -28, 10 -25, 11 -19 C 12 -12, 7 -4, 0 0 Z';
const VEINS_PATH = 'M 0 -2 L 0 -21 M 0 -8 Q -4 -13 -6 -19 M 0 -8 Q 4 -13 6 -19';
// Framer-motion берёт origin от bbox фигуры: у симметричных лепестков (0,0) — середина нижнего края
const SEPAL_PATH = 'M 0 0 C -3 -4, -3.5 -9, 0 -13 C 3.5 -9, 3 -4, 0 0 Z';
const BUD_PATH = 'M 0 4 C -9 2, -10 -9, -5 -16 C -3 -19, -1 -21, 0 -22 C 1 -21, 3 -19, 5 -16 C 10 -9, 9 2, 0 4 Z';

const OUTER_PETALS = [0, 72, 144, 216, 288];
const INNER_PETALS = [36, 108, 180, 252, 324];
const STAMENS = Array.from({ length: 14 }, (_, i) => ({
  angle: (i * 360) / 14 + (i % 2 ? 6 : 0),
  len: 6 + (i % 3) * 1.6,
}));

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
  const shadow = `shadow-${uid}`;

  return (
    <g transform={`translate(${x} ${y})`}>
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
        <filter id={shadow} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#3a2410" floodOpacity="0.25" />
        </filter>
      </defs>

      <motion.circle
        r={30}
        fill="var(--color-juicy-orange)"
        animate={{ opacity: blooming ? 0.12 : 0, scale: blooming ? 1 : 0.5 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
      />

      {/* Чашелистики видны и у бутона, и между раскрытыми лепестками */}
      {OUTER_PETALS.map((angle, i) => (
        <motion.path
          key={`sepal-${i}`}
          d={SEPAL_PATH}
          fill="#7E9B4A"
          style={{ originX: 0.5, originY: 1 }}
          initial={false}
          animate={{
            rotate: blooming ? angle + 36 : (i - 2) * 22,
            scale: blooming ? 1.15 : 1,
            opacity: blooming ? 0.85 : 0.95,
          }}
          transition={{ type: 'spring', stiffness: 40, damping: 12 }}
        />
      ))}

      {/* Закрытый бутон */}
      <motion.path
        d={BUD_PATH}
        fill={`url(#${budGrad})`}
        filter={`url(#${shadow})`}
        style={{ originX: 0.5, originY: 22 / 26 }}
        initial={false}
        animate={{ scale: blooming ? 0.4 : 1, opacity: blooming ? 0 : 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
      <motion.path
        d="M 0 2 C -2 -6, -1 -14, 0 -20"
        stroke="#6b5a2e"
        strokeWidth={0.6}
        fill="none"
        initial={false}
        animate={{ opacity: blooming ? 0 : 0.35 }}
        transition={{ duration: 0.4 }}
      />

      {/* Раскрытый цветок: внешний и внутренний круг лепестков */}
      <g filter={`url(#${shadow})`}>
        {[...OUTER_PETALS.map((a) => ({ a, inner: false })), ...INNER_PETALS.map((a) => ({ a, inner: true }))].map(
          ({ a, inner }, i) => (
            <motion.g
              key={`petal-${i}`}
              style={{ originX: 0.5, originY: 1 }}
              initial={false}
              animate={{
                rotate: blooming ? a + (inner ? 0 : i * 1.5) : a * 0.15,
                scale: blooming ? (inner ? 0.78 : 1) : 0.2,
                opacity: blooming ? 1 : 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 30,
                damping: 10,
                delay: blooming ? (inner ? 0.12 : 0) + (i % 5) * 0.05 : 0,
              }}
            >
              <path d={PETAL_PATH} fill={`url(#${inner ? innerGrad : petalGrad})`} />
              <path d={VEINS_PATH} stroke="#D9622A" strokeWidth={0.5} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
            </motion.g>
          )
        )}

        {/* Тычинки */}
        <motion.g
          style={{ originX: 0.5, originY: 0.5 }}
          initial={false}
          animate={{ scale: blooming ? 1 : 0, opacity: blooming ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 50, damping: 12, delay: blooming ? 0.3 : 0 }}
        >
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
        </motion.g>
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
        

        <motion.g
          animate={{ rotate: [-0.5, 0.5, -0.5] }}
          transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut' }}
          style={{ originX: '300px', originY: '580px' }}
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
        </motion.g>


        <motion.g
          animate={{ rotate: [-1.2, 1.2, -1.2] }}
          transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
          style={{ originX: '300px', originY: '420px' }}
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
            x={100} y={220} dx={-28} dy={10}
            textAnchor="end"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Проекты').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.projects}
          </motion.text>
        </motion.g>


        <motion.g
          animate={{ rotate: [-1, 1, -1] }}
          transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
          style={{ originX: '300px', originY: '420px' }}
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
            x={500} y={200} dx={28} dy={10}
            textAnchor="start"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Контакты').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.contacts}
          </motion.text>
        </motion.g>


        <motion.g
          animate={{ rotate: [-1.3, 1.3, -1.3] }}
          transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut' }}
          style={{ originX: '300px', originY: '420px' }}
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
            x={300} y={120} dy={-28}
            textAnchor="middle"
            className={`${labelSize} font-serif font-light select-none transition-colors duration-300 ${
              branchProps('Обо мне').highlighted ? 'fill-juicy-orange font-medium' : 'fill-olive-green dark:fill-cream-peach/80'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            {t.about}
          </motion.text>
        </motion.g>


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

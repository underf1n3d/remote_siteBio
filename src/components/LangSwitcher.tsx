'use client';

import { useId } from 'react';
import { useLang, Lang } from './LangContext';
import { Blossom, Branch, buildBranch } from './Ikebana';

// Веточка из центра к двум цветкам: у активного языка цветок раскрыт, у второго — бутон
const TWIGS = {
  left: buildBranch([[40, 36], [33, 37], [24, 33], [22, 24]], 3.2, 1, 5),
  right: buildBranch([[40, 36], [47, 37], [56, 33], [58, 24]], 3.2, 1, 6),
};

const LangBloom = ({
  label, lang, x, side, gid,
}: {
  label: string; lang: Lang; x: number; side: 'left' | 'right'; gid: string;
}) => {
  const { lang: current, setLang } = useLang();
  const isActive = current === lang;

  return (
    <g
      className="cursor-pointer outline-none"
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={isActive}
      onClick={() => setLang(lang)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setLang(lang);
        }
      }}
    >
      {/* Невидимая зона клика побольше самого цветка */}
      <rect x={x - 18} y={0} width={36} height={48} fill="transparent" />
      <Branch geo={TWIGS[side]} gid={gid} name={side} />
      <Blossom x={x} y={22} isActive={isActive} isHovered={false} size={0.55} />
      <text
        x={x}
        y={46}
        textAnchor="middle"
        className={`font-mono select-none pointer-events-none transition-colors duration-300 ${
          isActive ? 'fill-juicy-orange' : 'fill-olive-green opacity-60'
        }`}
        style={{ fontSize: '9px', fontWeight: 700 }}
      >
        {label}
      </text>
    </g>
  );
};

export const LangSwitcher = () => {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <div className="flex items-center justify-center">
      <svg viewBox="0 0 80 48" className="w-[80px] h-[48px] overflow-visible">
        <LangBloom label="RU" lang="ru" x={22} side="left" gid={gid} />
        <LangBloom label="EN" lang="en" x={58} side="right" gid={gid} />
      </svg>
    </div>
  );
};

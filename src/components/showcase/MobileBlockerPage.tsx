import React from 'react';
import { Monitor } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

interface MobileBlockerPageProps {
  onForceDesktop: () => void;
}

export const MobileBlockerPage: React.FC<MobileBlockerPageProps> = ({ onForceDesktop }) => {
  const { state, lang } = usePortal();
  return (
    <div className="min-h-screen bg-[#07080C] text-[#F9F7F2] flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full surface-panel hairline-gold rounded-2xl p-8">
        <div className="w-16 h-16 mx-auto mb-5 rounded-full border border-[#D4AF37]/45 bg-[#0F121A] flex items-center justify-center">
          <Monitor className="w-7 h-7 text-[#D4AF37]" />
        </div>
        <div className="font-mono-tabular text-xs text-[#D4AF37] mb-2">
          {state.settings.brand_mark} · {state.settings.class_year}
        </div>
        <h1 className="font-display text-2xl font-bold mb-3">
          {lang === 'ar'
            ? 'تجربة الشاشات العملاقة والمسرح فقط'
            : 'Big-Screen & Auditorium Experience Only'}
        </h1>
        <p className="text-sm text-[#B4BDD0] leading-relaxed mb-6">
          {lang === 'ar'
            ? 'تم تصميم هذه المنصة برسوميات Three.js ثلاثية الأبعاد وحركات GSAP لشاشات الحاسوب و 1080p و 4K لضمان أداء 60 إطاراً دون إجهاد الهواتف.'
            : 'This showcase is engineered with Three.js WebGL and GSAP choreography for desktop, 1080p, and 4K auditorium screens so mobile devices never experience lag.'}
        </p>
        <button
          type="button"
          onClick={onForceDesktop}
          className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
        >
          {lang === 'ar' ? 'فتح المعاينة رغم ذلك' : 'Open Desktop Preview Anyway'}
        </button>
      </div>
    </div>
  );
};

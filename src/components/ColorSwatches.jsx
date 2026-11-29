import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { swatches } from '../data/swatches';
import { Palette, X, ArrowRight, Flame } from 'lucide-react';
import { getLocalizedField as resolveLocalizedField } from '../utils/localize';

export const ColorSwatches = ({ currentLang, t, onOpenLeadModalWithSwatch, swatchesList = [] }) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedSwatch, setSelectedSwatch] = useState(null);

  useEffect(() => {
    if (!selectedSwatch) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedSwatch(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSwatch]);

  const allSwatches = Array.isArray(swatchesList) ? swatchesList : swatches;

  const rawFiltered = activeCategory === 'all'
    ? allSwatches
    : activeCategory === 'bestseller'
    ? allSwatches.filter(item => item.isBestSeller)
    : allSwatches.filter(item => item.category === activeCategory);

  const BEST_SELLER_PRIORITY = ['ral-ivory', 'ral-white', 'ral-graphite', 'ral-black', 'ral-chocolate', 'met-anthracite'];
  const filteredSwatches = [...rawFiltered].sort((a, b) => {
    const bestDiff = Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller));
    if (bestDiff !== 0) return bestDiff;
    const idxA = BEST_SELLER_PRIORITY.indexOf(a.id);
    const idxB = BEST_SELLER_PRIORITY.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });

  const getSwatchName = (item) => resolveLocalizedField(item?.name, currentLang);
  const getLocalizedField = (field) => resolveLocalizedField(field, currentLang);

  const categories = [
    { id: 'all', label: t.swatches.all },
    { id: 'bestseller', label: t.swatches?.bestSellerTab || "Eng ko'p sotilgan" },
    { id: 'wood', label: t.swatches.wood },
    { id: 'metallic', label: t.swatches.metallic },
    { id: 'ral', label: t.swatches.ral },
    { id: 'special', label: t.swatches.special },
  ];

  return (
    <section id="swatches" className="py-24 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-red/10 border border-brand-red/30 text-brand-red text-xs font-bold uppercase tracking-wider mb-4">
            <Palette className="w-3.5 h-3.5" />
            <span>{t.swatches.badge}</span>
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-slate-900 dark:text-white tracking-tight mb-4">
            {t.swatches.title}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg">
            {t.swatches.subtitle}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-12">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeCategory === cat.id
                  ? 'bg-brand-red text-white shadow-glow-red font-bold'
                  : 'bg-slate-100 dark:bg-brand-surface/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-brand-card hover:text-brand-red border border-slate-200 dark:border-white/10'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Swatches Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredSwatches.length === 0 ? (
            <div className="col-span-full py-16 text-center glass-card rounded-3xl p-8 border border-white/10 max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red">
                <Palette className="w-8 h-8" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                {t.swatches?.emptyTitle || "Hozircha rang namunalari mavjud emas"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.swatches?.emptyDesc || "Tez orada ushbu bo'limga yangi rang va teksturalar qo'shiladi."}
              </p>
            </div>
          ) : (
            filteredSwatches.map((item) => {
              const name = getSwatchName(item);
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedSwatch(item)}
                  className={`glass-card rounded-2xl p-4 cursor-pointer group hover:scale-[1.03] transition-all flex flex-col justify-between hover:border-brand-red/50 ${
                    item.isBestSeller ? 'border-brand-red/35 dark:border-brand-red/40' : ''
                  }`}
                >
                  <div>
                    {/* Swatch Sample Box */}
                    <div 
                      className="w-full h-32 sm:h-36 rounded-xl shadow-inner mb-4 relative overflow-hidden border border-slate-200 dark:border-white/20 transition-transform group-hover:shadow-glow-red"
                      style={{ 
                        background: item.image 
                          ? `url(${item.image}) center/cover no-repeat` 
                          : (item.bgGradient || item.colorHex || '#444')
                      }}
                    >
                      {item.isBestSeller && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-brand-red text-white text-[10px] font-black tracking-wide shadow-md flex items-center gap-1">
                          <Flame className="w-3 h-3 fill-white/30 shrink-0" />
                          <span>{t.swatches?.bestSellerBadge || "Eng ko'p sotilgan"}</span>
                        </div>
                      )}
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/85 backdrop-blur-md text-[10px] font-bold text-white tracking-wider border border-white/20 shadow-sm">
                        {item.code}
                      </div>
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-brand-red transition-colors leading-snug mb-1">
                      {name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mb-3">
                      {getLocalizedField(item.texture)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{getLocalizedField(item.finish)}</span>
                    <span className="text-brand-red font-bold">{t?.swatches?.seeMore || "Ko'rish →"}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Swatch Detail Modal */}
      {selectedSwatch && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          data-modal="swatch"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedSwatch(null); }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-brand-dark/80 backdrop-blur-md animate-fadeIn overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/20 shadow-2xl relative my-auto"
          >
            
            {/* Close button */}
            <button
              onClick={() => setSelectedSwatch(null)}
              aria-label={t?.productModal?.closeAria || "Yopish"}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal swatch header */}
            <div 
              className="w-full h-44 rounded-2xl mb-6 relative overflow-hidden shadow-inner border border-slate-200 dark:border-white/20 flex items-end justify-between gap-2 p-4"
              style={{ 
                background: selectedSwatch.image 
                  ? `url(${selectedSwatch.image}) center/cover no-repeat` 
                  : (selectedSwatch.bgGradient || selectedSwatch.colorHex || '#444')
              }}
            >
              <div className="px-3 py-1 rounded-lg bg-slate-900/85 backdrop-blur-md text-xs font-bold text-white border border-white/20 shadow-sm">
                {selectedSwatch.code}
              </div>
              {selectedSwatch.isBestSeller && (
                <div className="px-3 py-1 rounded-lg bg-brand-red text-white text-xs font-black shadow-md flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 fill-white/30 shrink-0" />
                  <span>{t.swatches?.bestSellerBadge || "Eng ko'p sotilgan"}</span>
                </div>
              )}
            </div>

            <h3 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white mb-2">
              {getSwatchName(selectedSwatch)}
            </h3>

            {/* Specs Table */}
            <div className="space-y-3 mb-8 text-xs sm:text-sm">
              <div className="flex justify-between py-2 border-b border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300">
                <span>{t.swatches.ralCode}</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedSwatch.code}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300">
                <span>{t.swatches.coating}</span>
                <span className="font-bold text-slate-900 dark:text-white">{getLocalizedField(selectedSwatch.coating)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300">
                <span>{t?.swatches?.textureLabel || "Faktura / Yuzasi:"}</span>
                <span className="font-bold text-slate-900 dark:text-white">{getLocalizedField(selectedSwatch.finish)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300">
                <span>{t.swatches.application}</span>
                <span className="font-bold text-slate-900 dark:text-white text-right max-w-[240px]">{getLocalizedField(selectedSwatch.application)}</span>
              </div>
            </div>

            {/* Action CTA */}
            <button
              onClick={() => {
                const swatchName = getSwatchName(selectedSwatch);
                onOpenLeadModalWithSwatch(`${swatchName} (${selectedSwatch.code})`);
                setSelectedSwatch(null);
              }}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-brand-redLight via-brand-red to-brand-redHover text-white font-extrabold text-sm shadow-glow-red flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <span>{t?.swatches?.sampleBtn || "Ushbu rangda namuna so'rash"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

          </div>
        </div>,
        document.body
      )}
    </section>
  );
};

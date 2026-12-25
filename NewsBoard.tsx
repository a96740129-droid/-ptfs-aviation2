import { useEffect, useMemo, useState } from 'react';
import { Calendar, Newspaper, PlaneTakeoff, X, ZoomIn } from 'lucide-react';
import { NewsCategory, NewsItem } from '../types';

interface NewsBoardProps {
  newsItems: NewsItem[];
}

const CATEGORY_META: Record<
  NewsCategory,
  { label: string; badgeClass: string }
> = {
  news: {
    label: 'أخبار الاتحاد',
    badgeClass: 'border-[#0b1f3a]/20 bg-[#eef3f9] text-[#0b1f3a]',
  },
  update: {
    label: 'تحديثات اللعبة',
    badgeClass: 'border-[#c99a3e]/50 bg-[#fdf8ec] text-[#8a651d]',
  },
  event: {
    label: 'فعاليات الديسكورد',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

function formatArabicDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export default function NewsBoard({ newsItems }: NewsBoardProps) {
  const [filter, setFilter] = useState<'all' | NewsCategory>('all');
  const [lightboxItem, setLightboxItem] = useState<NewsItem | null>(null);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem]);

  const visibleItems = useMemo(() => {
    const sorted = [...newsItems].sort((a, b) => b.publishedAt - a.publishedAt);
    if (filter === 'all') return sorted;
    return sorted.filter((item) => item.category === filter);
  }, [newsItems, filter]);

  return (
    <section className="space-y-8">
      {/* Header & Category Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#9d7424]">
            الأخبار والفعاليات · IATA News & Events
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl [text-wrap:balance]">
            آخر أخبار الاتحاد وفعاليات PTFS
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            تابع أحدث أخبار اتحاد النقل الجوي، وتحديثات لعبة روبلوكس PTFS، وأحداث وبطولات سيرفر الديسكورد أولاً بأول.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-[#f1f5f9] p-1 self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'news', label: 'أخبار الاتحاد' },
              { id: 'update', label: 'تحديثات اللعبة' },
              { id: 'event', label: 'فعاليات الديسكورد' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0b1f3a] text-white'
                  : 'text-slate-600 hover:text-[#0b1f3a]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* News Cards Grid */}
      {visibleItems.length === 0 ? (
        <div className="clean-card rounded-2xl px-6 py-16 text-center space-y-2">
          <Newspaper className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="text-base font-bold text-[#0b1f3a]">
            {newsItems.length === 0
              ? 'لا توجد أخبار أو فعاليات منشورة حاليًا'
              : 'لا توجد منشورات ضمن هذا التصنيف حاليًا'}
          </p>
          <p className="text-xs text-slate-500">
            {newsItems.length === 0
              ? 'ستظهر هنا آخر أخبار الموقع وتحديثات اللعبة وأحداث سيرفر الديسكورد فور نشرها من إدارة الاتحاد.'
              : 'جرّب اختيار تصنيف «الكل» لعرض جميع المنشورات.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const meta = CATEGORY_META[item.category];
            return (
              <article
                key={item.id}
                className="clean-card group flex flex-col overflow-hidden rounded-2xl transition-all hover:border-[#0b1f3a]/30"
              >
                {/* Fixed-Height Uniform News Image Header */}
                <div className="p-2.5 pb-0">
                  <div className="relative h-[220px] sm:h-[280px] w-full overflow-hidden rounded-xl bg-[#0b1f3a]">
                    {item.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        aria-label={`معاينة صورة الخبر: ${item.title}`}
                        className="group/img relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99a3e] focus-visible:ring-inset"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover/img:scale-[1.03]"
                        />
                        <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-[#0b1f3a]/80 px-2.5 py-1 text-[11px] font-bold text-white opacity-0 backdrop-blur-sm transition-opacity group-hover/img:opacity-100 group-focus-visible/img:opacity-100">
                          <ZoomIn className="h-3.5 w-3.5 text-[#f0d18a]" aria-hidden="true" />
                          <span>تكبير الصورة</span>
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1f3a] to-[#16345c] text-[#e6c276]">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#c99a3e]/45 bg-[#c99a3e]/10">
                          <PlaneTakeoff className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[11px] font-bold tracking-widest text-slate-200 ltr">
                          IATA PTFS NEWS
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>

                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-[#b88a32]" aria-hidden="true" />
                      <span>{formatArabicDate(item.publishedAt)}</span>
                    </span>
                  </div>

                  <h2 className="text-lg font-bold leading-snug text-[#0b1f3a]">
                    {item.title}
                  </h2>

                  <p className="flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full-size Image Lightbox Preview */}
      {lightboxItem && lightboxItem.imageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة صورة الخبر: ${lightboxItem.title}`}
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#c99a3e]/40 bg-[#0b1f3a] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 text-white">
              <div className="min-w-0">
                <h3 className="truncate text-sm sm:text-base font-bold">
                  {lightboxItem.title}
                </h3>
                <p className="text-[11px] text-slate-300">
                  {formatArabicDate(lightboxItem.publishedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="إغلاق المعاينة"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>إغلاق</span>
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#071426] p-3 sm:p-5">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

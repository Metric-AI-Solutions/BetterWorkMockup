import { motion } from 'framer-motion';
import { familyColor, getResource, pagesOf } from '../data';
import { AuthorityBadge, FormatBadge } from './ui';
import { Visual } from './Visual';

/**
 * Renders a source page or slide the way it appears in the original file,
 * with the passage reused in the session highlighted.
 */
export function SourcePreview({ resourceId, locator, highlight = true, compact }: { resourceId: string; locator: string; highlight?: boolean; compact?: boolean }) {
  const r = getResource(resourceId);
  const page = pagesOf(resourceId).find((p) => p.locator === locator);
  if (!r || !page) return <p className="rounded-xl bg-rose-50 p-4 text-sm text-bad">Source page not found.</p>;
  const color = familyColor(resourceId);
  const isSlide = r.format === 'pptx';

  return (
    <motion.div
      key={`${resourceId}-${locator}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`overflow-hidden rounded-xl border border-line bg-white shadow-soft ${isSlide ? '' : ''}`}
    >
      <div className="flex items-center gap-2 border-b border-line bg-paper/70 px-3 py-2">
        <FormatBadge format={r.format} />
        <span className="truncate text-[11px] font-medium text-ink-2">{r.title}</span>
        <span className="ml-auto shrink-0 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">{page.locator}</span>
      </div>
      <div className={`${isSlide ? 'aspect-[16/10]' : ''} relative ${compact ? 'p-4' : 'p-5 sm:p-6'}`} style={isSlide ? { background: `linear-gradient(135deg, white 70%, ${color}12)` } : undefined}>
        {isSlide && <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} />}
        {page.context && <p className="mb-3 text-xs italic text-muted">{page.context}</p>}
        <h4 className={`${isSlide ? 'display text-2xl' : 'text-[15px] font-semibold'} leading-snug`} style={isSlide ? { color } : undefined}>
          {page.heading}
        </h4>
        <div className="mt-2 space-y-2">
          {page.paragraphs.map((p, i) => (
            <p key={i} className={`text-[13px] leading-relaxed ${i > 0 ? 'text-muted' : 'text-ink-2'}`}>
              {highlight && i === 0 ? (
                <motion.mark
                  initial={{ backgroundSize: '0% 100%' }}
                  animate={{ backgroundSize: '100% 100%' }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                  style={{ backgroundImage: `linear-gradient(${color}26, ${color}26)`, backgroundRepeat: 'no-repeat', color: 'inherit', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}
                  className="rounded-sm bg-transparent px-0.5"
                >
                  {p}
                </motion.mark>
              ) : (
                p
              )}
            </p>
          ))}
        </div>
        {page.visualId && !compact && <Visual id={page.visualId} className="mt-4" />}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-muted">
        <AuthorityBadge authority={r.authority} />
        <span>
          {r.country} · v{r.version}
        </span>
        <span className="ml-auto">Synthetic sample</span>
      </div>
    </motion.div>
  );
}

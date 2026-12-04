import { House, Search } from 'lucide-react';
import { LogoMark } from '@/components/icons/LogoMark';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { stateStyles } from '@/components/music/States';

/**
 * A wrong turn, as a MusoPhone page rather than a browser default.
 *
 * v2.5 left this as one sentence under a title, which read like a rendering
 * failure — the app's only surface that did not look like the product. It now
 * carries the mark, the same type scale as every other page-sized message, and
 * three real destinations: the two pages a listener is most likely to have
 * meant, and the extension page for links shared from an older build.
 */
export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <div className={stateStyles.state}>
        <span className={stateStyles.mark}>
          <LogoMark size={30} />
        </span>
        <p className={stateStyles.title}>We couldn’t find that page</p>
        <p className={stateStyles.detail}>
          The link may be from an older MusoPhone build, or the page may have moved. Nothing is broken — pick up
          somewhere else.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <PrefetchLink to="/home" className="ui-btn ui-btn-primary ui-btn-sm">
            <House size={14} strokeWidth={2} aria-hidden="true" />
            Go to Home
          </PrefetchLink>
          <PrefetchLink to="/search" className="ui-btn ui-btn-secondary ui-btn-sm">
            <Search size={14} strokeWidth={2} aria-hidden="true" />
            Search
          </PrefetchLink>
        </div>
        <PrefetchLink to="/extension" className="mt-1 text-[12px] text-secondary hover:text-primary hover:underline">
          Looking for the browser extension?
        </PrefetchLink>
      </div>
    </>
  );
}

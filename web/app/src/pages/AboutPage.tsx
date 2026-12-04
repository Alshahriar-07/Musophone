import { ArrowUpRight, Globe, Mail } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import type { ReactNode } from 'react';
import iconUrl from '@/assets/musophone-icon.png';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { config } from '@/config';

const GITHUB = 'https://github.com/Alshahriar-07/Musophone';
const WEBSITE = 'https://musophone.vercel.app/';

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="inline-flex items-center gap-1 text-primary underline decoration-hairline-strong underline-offset-2 transition-colors hover:decoration-primary focus-visible:decoration-primary"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {children}
      <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden="true" />
    </a>
  );
}

function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h2 className="mx-1 mb-2 text-[11px] font-semibold tracking-[0.1em] text-tertiary uppercase">{title}</h2>
      <div className="overflow-hidden rounded-[12px] border border-hairline bg-panel px-4">{children}</div>
    </section>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-hairline py-3 text-[12.5px] last:border-b-0">
      <span className="font-medium text-primary">{label}</span>
      <div className="min-w-0 text-right text-secondary">{children}</div>
    </div>
  );
}

function CreditItem({ name, description }: { name: string; description: ReactNode }) {
  return (
    <div className="border-b border-hairline py-3.5 last:border-b-0">
      <span className="block text-[13px] font-semibold text-primary">{name}</span>
      <p className="mt-1 text-[12px] leading-[18px] text-secondary">{description}</p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[880px] pb-16">
      <PageHeader title="About" />

      <div className="ui-page">
        {/* The product, plainly: its icon, its name, what it is and who made it. */}
        <div className="ui-hero relative overflow-hidden p-6 sm:p-8">
          <div
            className="pointer-events-none absolute inset-x-0 -top-24 h-56 bg-[radial-gradient(60%_100%_at_20%_0%,rgb(255_255_255/0.07),transparent_70%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
            <img
              src={iconUrl}
              alt="MusoPhone"
              className="size-[84px] shrink-0 rounded-[20px] border border-hairline shadow-[0_18px_40px_-20px_rgb(0_0_0/0.9)]"
              width={1024}
              height={1024}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.1em] text-tertiary uppercase">Eagox Studio</p>
              <h2 className="mt-1 text-[28px] font-bold leading-[1.1] tracking-[-0.035em] text-primary">MusoPhone</h2>
              <p className="mt-1 text-[14px] text-secondary">Play. Listen. Enjoy.</p>
              <p className="mt-3 max-w-[560px] text-[13px] leading-[20px] text-secondary">
                An independent, desktop-grade music experience for the web, Android and your browser — designed and
                developed by <strong className="font-medium text-primary">Al Shahriar Sowan</strong> at{' '}
                <strong className="font-medium text-primary">Eagox Studio</strong>.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <a className="ui-btn ui-btn-primary ui-btn-sm" href={WEBSITE} target="_blank" rel="noreferrer">
                  <Globe size={14} />
                  Website
                </a>
                <a className="ui-btn ui-btn-secondary ui-btn-sm" href={GITHUB} target="_blank" rel="noreferrer">
                  <FaGithub size={14} />
                  GitHub
                </a>
                <a className="ui-btn ui-btn-quiet ui-btn-sm" href={config.androidAppUrl} target="_blank" rel="noreferrer">
                  Android App
                  <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-x-8 lg:grid-cols-2">
          <SectionCard title="Project">
            <InfoRow label="Product">MusoPhone Web · v{config.version}</InfoRow>
            <InfoRow label="Creator & Developer">Al Shahriar Sowan</InfoRow>
            <InfoRow label="Publisher & Studio">Eagox Studio</InfoRow>
            <InfoRow label="Website">
              <ExternalLink href={WEBSITE}>musophone.vercel.app</ExternalLink>
            </InfoRow>
            <InfoRow label="Source Code">
              <ExternalLink href={GITHUB}>Alshahriar-07/Musophone</ExternalLink>
            </InfoRow>
            <InfoRow label="Contact">
              <a className="inline-flex items-center gap-1.5 text-primary hover:underline" href="mailto:eagoxstudio@gmail.com">
                <Mail size={13} />
                eagoxstudio@gmail.com
              </a>
            </InfoRow>
          </SectionCard>

          <SectionCard title="Licence & Legal">
            <InfoRow label="Licence">
              <ExternalLink href="https://www.gnu.org/licenses/gpl-3.0.html">GPL-3.0</ExternalLink>
            </InfoRow>
            <InfoRow label="Full Credits">
              <ExternalLink href={`${GITHUB}/blob/main/Credit.md`}>Credit.md</ExternalLink>
            </InfoRow>
            <InfoRow label="Licence Text">
              <ExternalLink href={`${GITHUB}/blob/main/LICENSE`}>LICENSE</ExternalLink>
            </InfoRow>
            <InfoRow label="Browser extension">
              <PrefetchLink to="/extension" className="text-primary hover:underline">
                MusoPhone Extension
              </PrefetchLink>
            </InfoRow>
          </SectionCard>
        </div>

        <SectionCard title="Credits & Acknowledgements">
          <CreditItem
            name="Al Shahriar Sowan · Eagox Studio"
            description="Product direction, brand identity, desktop UI design, Android and web development, integration and release engineering."
          />
          <CreditItem
            name="The MusoPhone Community"
            description={
              <>
                Everyone who reports bugs, suggests features, translates, tests releases and keeps the project honest. The full
                contributor list lives in <ExternalLink href={`${GITHUB}/blob/main/MAINTAINERS.md`}>MAINTAINERS.md</ExternalLink>.
              </>
            }
          />
          <CreditItem
            name="AI-Assisted Development"
            description="ChatGPT (OpenAI), Claude (Anthropic), Gemini (Google DeepMind), and DeepSeek supported planning, documentation and implementation. Product decisions, integration and code remain MusoPhone's own."
          />
        </SectionCard>

        <SectionCard title="Built on Open Source">
          <CreditItem
            name="BitChord · Kushagra Singh"
            description={
              <>
                MusoPhone's original codebase and core foundation for playback, library, and party sync. GPL-3.0.{' '}
                <ExternalLink href="https://github.com/kushagrasinghx/BitChord">Upstream repository</ExternalLink>.
              </>
            }
          />
          <CreditItem
            name="AutoMix · David Finnegan"
            description="The beat-matched transition engine that MusoPhone's Automix builds on. AGPL-3.0, combined under GPLv3 §13."
          />
          <CreditItem
            name="am-lyrics · binimum"
            description="The Apple-style animated lyric renderer used by the player."
          />
          <CreditItem
            name="Playback & Engines"
            description="youtubei.js, Shaka Player, hls.js, googlevideo, onnxruntime-web and Essentia.js."
          />
          <CreditItem
            name="Lyrics Providers"
            description="LRCLIB, BiniLyrics, BetterLyrics, PaxSenix, LyricsPlus, SimpMusic, Unison, lrc.red, KuGou, Musixmatch and Genius."
          />
        </SectionCard>

        <footer className="mx-1 mt-8 border-t border-hairline pt-5 text-[11.5px] leading-[18px] text-tertiary">
          <p>© 2026 Eagox Studio · MusoPhone</p>
          <p className="mt-1">
            Designed &amp; developed by Al Shahriar Sowan · <ExternalLink href={GITHUB}>Source on GitHub</ExternalLink> ·{' '}
            <PrefetchLink to="/extension" className="text-secondary hover:text-primary hover:underline">
              Browser extension
            </PrefetchLink>
          </p>
        </footer>
      </div>
    </div>
  );
}

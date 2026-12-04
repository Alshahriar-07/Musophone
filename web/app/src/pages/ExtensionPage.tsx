import { Check, ChevronRight, RefreshCw } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { FaChrome, FaFirefoxBrowser } from 'react-icons/fa';
import { SiDiscord, SiSpotify, SiYoutubemusic } from 'react-icons/si';
import type { Capability } from '@musophone/shared/bridge';
import { LogoMark } from '@/components/icons/LogoMark';
import { PageHeader } from '@/components/PageHeader';
import { config } from '@/config';
import { recheckExtension, useExtension, type ExtensionStatus } from '@/extension/useExtension';
import { downloadUrl, useExtensionUpdate, usePublishedExtension, type PublishedExtension } from '@/extension/useExtensionUpdate';
import { useYtAuth, type YtAuthStatus } from '@/extension/useYtAuth';
import { PrefetchLink } from '@/components/PrefetchLink';
import { DiscordIntegration, SpotifyIntegration } from './IntegrationSettings';
import { settingsUi } from './settingsStyles';

type Browser = 'chrome' | 'firefox';

interface Download {
  browser: Browser;
  title: string;
  detail: string;
  href: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
  steps: string[];
  updateSteps: string[];
}

/**
 * Downloads configured for Chrome/Chromium and Firefox with clear instructions.
 */
function downloadsFor(published: PublishedExtension | null): Download[] {
  const folder = (browser: Browser) => `musophone-extension-${browser}${published ? ` (${published.version})` : ''}`;
  return [
    {
      browser: 'chrome',
      title: 'Download for Chromium',
      detail: 'Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi',
      href: published ? downloadUrl(published.files.chrome) : config.extensionChromeUrl,
      Icon: FaChrome,
      steps: [
        `Extract the downloaded ZIP. It contains the extension folder: ${folder('chrome')}.`,
        'Open your browser extensions manager (e.g. chrome://extensions or edge://extensions) and enable "Developer mode".',
        'Click "Load unpacked" and select the extracted folder.',
        'Return to MusoPhone: the connection status immediately detects the extension via content script or direct messaging.',
      ],
      updateSteps: [
        `Extract the new ZIP archive containing ${folder('chrome')}.`,
        'In your extensions page, click "Load unpacked" and select the new folder (or click the reload icon on the existing extension).',
        'Delete the old folder, then return to this page: the active version updates automatically.',
      ],
    },
    {
      browser: 'firefox',
      title: 'Download for Firefox',
      detail: 'Firefox 128 or newer (Temporary Add-on)',
      href: published ? downloadUrl(published.files.firefox) : config.extensionFirefoxUrl,
      Icon: FaFirefoxBrowser,
      steps: [
        `Extract the ZIP archive. It contains ${folder('firefox')}.`,
        'Open about:debugging#/runtime/this-firefox in Firefox and click "Load Temporary Add-on".',
        'Select the manifest.json file inside the extracted folder.',
        'Return to MusoPhone: the status updates to Connected.',
      ],
      updateSteps: [
        `Extract the new ZIP archive containing ${folder('firefox')}.`,
        'In about:debugging, click "Load Temporary Add-on" and select the new manifest.json.',
        'Return to this page: the updated version will be detected.',
      ],
    },
  ];
}

const currentBrowser: Browser = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent) ? 'firefox' : 'chrome';

interface Integration {
  name: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
  capability: Capability;
  ready: string;
}

const INTEGRATIONS: Integration[] = [
  { name: 'YouTube Music', Icon: SiYoutubemusic, color: '#ff0033', capability: 'yt', ready: 'Playback ready · not signed in' },
  { name: 'Spotify', Icon: SiSpotify, color: '#1ed760', capability: 'spotify', ready: 'Not connected' },
  { name: 'Discord', Icon: SiDiscord, color: '#5865f2', capability: 'discord', ready: 'Off' },
];

function youtubeStatus(auth: YtAuthStatus): string | null {
  if (auth.state !== 'ready') return null;
  const { browserSignedIn, connected, active } = auth.auth;
  if (!browserSignedIn) return 'Playback ready · not signed in';
  if (!connected) return 'Disconnected';
  return active ? `Signed in as ${active.name}` : 'Signed in · no account read';
}

/**
 * Spotify-inspired Connection Status Card with real-time handshake diagnostics.
 */
function ConnectionCard({ status }: { status: ExtensionStatus }) {
  const [checking, setChecking] = useState(false);
  const diagnostics = status.diagnostics;
  const connected = status.state === 'present';

  const check = () => {
    setChecking(true);
    void recheckExtension().finally(() => setChecking(false));
  };

  return (
    <aside className="lg:sticky lg:top-6 lg:border-l lg:border-hairline lg:pl-7" aria-live="polite">
      <h2 className="text-[10.5px] font-semibold tracking-[0.11em] text-tertiary uppercase">Connection</h2>

      <div className="mt-2.5 flex items-center gap-2">
        <span
          className={`size-1.5 shrink-0 rounded-full ${
            connected ? 'bg-green' : status.state === 'checking' ? 'animate-pulse bg-[#e5a00d]' : 'bg-tertiary/70'
          }`}
          aria-hidden="true"
        />
        <span className="text-[13px] font-medium text-primary">
          {connected ? 'Connected' : status.state === 'checking' ? 'Checking…' : 'Not detected'}
        </span>
        <button
          className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-tertiary transition-colors hover:text-primary disabled:opacity-50"
          onClick={check}
          disabled={checking}
        >
          <RefreshCw size={11} className={checking ? 'animate-spin' : ''} />
          {checking ? 'Checking' : 'Check again'}
        </button>
      </div>

      <p className="mt-2 text-[11.5px] leading-[17px] text-tertiary">{diagnostics.hint}</p>

      <dl className="mt-5 flex flex-col text-[11.5px] leading-[16px]">
        {[
          {
            label: 'Website host',
            value: diagnostics.origin || 'unknown',
            mono: true,
          },
          {
            label: 'Browser family',
            value: diagnostics.browser === 'chromium' ? 'Chromium' : diagnostics.browser === 'firefox' ? 'Firefox' : 'Other',
          },
          {
            label: 'Extension runtime',
            value: diagnostics.runtimeExposed ? 'Available' : 'Content script relay only',
          },
          {
            label: 'Handshake',
            value: `${diagnostics.attempts} probe${diagnostics.attempts === 1 ? '' : 's'} · ${diagnostics.elapsedMs} ms`,
          },
          ...(connected
            ? [
                {
                  label: 'Transport',
                  value: status.extension.bridge.transport === 'external' ? 'Direct' : 'Page relay',
                },
              ]
            : []),
        ].map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-4 border-b border-hairline py-2 last:border-b-0">
            <dt className="shrink-0 text-tertiary">{item.label}</dt>
            <dd
              className={`min-w-0 text-right break-words text-secondary ${item.mono ? 'font-mono text-[10.5px]' : ''}`}
              title={item.mono ? item.value : undefined}
            >
              {item.value}
            </dd>
          </div>
        ))}

        {diagnostics.ids.length > 0 && (
          <div className="pt-2.5">
            <dt className="text-[10px] font-semibold tracking-[0.08em] text-tertiary uppercase">Probed IDs</dt>
            {diagnostics.ids.map((id) => (
              <dd key={id} className="mt-1.5 break-all font-mono text-[10.5px] leading-[15px] text-tertiary">
                {id}
              </dd>
            ))}
          </div>
        )}
      </dl>
    </aside>
  );
}

function integrationStatus(status: ExtensionStatus, integration: Integration, auth: YtAuthStatus): string {
  if (status.state === 'checking') return 'Checking…';
  if (status.state === 'missing') return 'Needs companion extension';
  if (!status.extension.info.capabilities.includes(integration.capability)) return 'Not available in this version';
  return (integration.capability === 'yt' && youtubeStatus(auth)) || integration.ready;
}

export default function ExtensionPage() {
  const status = useExtension();
  const update = useExtensionUpdate();
  const DOWNLOADS = downloadsFor(usePublishedExtension());
  const auth = useYtAuth();
  const [chosen, setChosen] = useState<Browser | null>(null);
  const [updating, setUpdating] = useState(false);
  const isDesktop =
    typeof window !== 'undefined' &&
    (!!(window as unknown as { musophoneDesktop?: unknown }).musophoneDesktop ||
      document.documentElement?.dataset?.musophoneDesktop === 'true');
  const downloads = [...DOWNLOADS].sort(
    (a, b) => Number(b.browser === currentBrowser) - Number(a.browser === currentBrowser),
  );
  const installedBrowser: Browser | null =
    status.state === 'present' ? (status.extension.info.browser === 'firefox' ? 'firefox' : 'chrome') : null;
  const forUpdate = DOWNLOADS.find((d) => d.browser === (installedBrowser ?? currentBrowser))!;
  const selectedDownload = DOWNLOADS.find((d) => d.browser === chosen);

  return (
    <div className="mx-auto w-full max-w-[calc(1080px+2*var(--body-gutter))]">
      <PageHeader title="Extension" />
      <div className="ui-page mt-1 mb-[120px]">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-10">
          <div className="flex min-w-0 flex-col">
            {/* Desktop Native Engine Banner */}
            {isDesktop && (
              <section className="flex gap-3 border-y border-hairline py-3">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-green" aria-hidden="true" />
                <div>
                  <p className="text-[12.5px] font-medium text-primary">Desktop engine active</p>
                  <p className="mt-0.5 text-[11.5px] leading-[17px] text-tertiary">
                    Streams, lyrics and Discord Rich Presence are handled natively. No browser extension is needed.
                  </p>
                </div>
              </section>
            )}

            {/* Identity and purpose, as an editorial lead — not a card. */}
            <section className="flex items-start gap-4 pt-1 pb-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-[9px] border border-hairline bg-raised">
                <LogoMark size={26} />
              </span>
              <div className="min-w-0 max-w-[560px]">
                <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-primary">MusoPhone Companion</h2>
                <p className="mt-1 text-[12px] leading-[18px] text-tertiary">
                  Connects the web player to YouTube Music, Spotify and Discord across Chrome, Edge, Brave and Firefox.
                </p>
              </div>
            </section>

            {/* Connection Overview Group */}
            <section className={settingsUi.group} aria-live="polite">
              <div className={settingsUi.row}>
                <span>Status</span>
                <span className={settingsUi.value}>
                  {status.state === 'checking' && 'Checking…'}
                  {status.state === 'missing' && (isDesktop ? 'Active (Desktop Engine)' : 'Not installed')}
                  {status.state === 'present' && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-green">
                      <Check size={14} strokeWidth={2.5} />
                      {isDesktop ? 'Connected · Native Desktop' : `Installed · v${status.extension.info.version}`}
                    </span>
                  )}
                </span>
              </div>
              {update.state !== 'unknown' && (
                <div className={settingsUi.row}>
                  <span>Latest Release</span>
                  <span className={settingsUi.value}>
                    v{update.latest.version}
                    {update.state === 'current' && ' · Up to date'}
                  </span>
                </div>
              )}
              {status.state === 'present' && (
                <div className={settingsUi.row}>
                  <span>Connection Transport</span>
                  <span className={settingsUi.value}>
                    {status.extension.bridge.transport === 'external' ? 'Direct Externally Connectable' : 'Page Relay'} ·{' '}
                    {status.extension.info.browser === 'firefox' ? 'Firefox' : 'Chromium'}
                  </span>
                </div>
              )}
            </section>

            {/* Update Available Banner */}
            {update.state === 'available' && (
              <div className="mt-3">
                <a
                  className={`${settingsUi.group} ${settingsUi.download}`}
                  href={forUpdate.href}
                  download={`musophone-extension-${forUpdate.browser}.zip`}
                  onClick={() => setUpdating(true)}
                >
                  <span className={settingsUi.updateDot} aria-hidden="true" />
                  <span className={settingsUi.downloadText}>
                    <span className={settingsUi.downloadTitle}>Update to v{update.latest.version}</span>
                    <span className={settingsUi.downloadDetail}>
                      You currently have v{update.installed}. Download the new {forUpdate.browser === 'firefox' ? 'Firefox' : 'Chromium'}{' '}
                      build and reload the extension.
                    </span>
                  </span>
                  <ChevronRight size={16} strokeWidth={2.4} className={settingsUi.chevron} />
                </a>
                {updating && (
                  <ol className="mt-3 space-y-2 border-l border-hairline pl-4 text-[12px] text-secondary">
                    {forUpdate.updateSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="grid size-5 flex-none place-items-center rounded-[5px] border border-hairline bg-raised text-[11px] font-semibold text-primary">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            <p className="mt-2 mb-1 max-w-[560px] text-[10.5px] leading-[15px] text-tertiary">
              The extension handles authenticated requests that browsers restrict under CORS policy.
            </p>

            {/* Downloads Section */}
            <h2 className={settingsUi.sectionHeader}>Get the extension</h2>
            <section className={settingsUi.group}>
              {downloads.map(({ browser, title, detail, href, Icon }) => (
                <div key={browser} className="border-b border-hairline last:border-b-0">
                  <div className="grid grid-cols-[20px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2.5 px-3.5 py-3 sm:grid-cols-[20px_minmax(0,1fr)_auto]">
                    <Icon size={17} className="text-secondary" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="truncate text-[12.5px] font-medium text-primary">{title}</h3>
                        {browser === currentBrowser && (
                          <span className="text-[9.5px] font-medium tracking-[0.06em] text-tertiary uppercase">This browser</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-[15px] text-tertiary">{detail}</p>
                    </div>
                    <div className="col-start-2 flex w-fit items-center gap-1.5 sm:col-start-3 sm:justify-self-end">
                      <button
                        className="h-7 rounded-[5px] px-2 text-[11px] font-medium text-tertiary transition-colors hover:bg-hover hover:text-primary"
                        onClick={() => setChosen(chosen === browser ? null : browser)}
                        aria-expanded={chosen === browser}
                      >
                        {chosen === browser ? 'Hide steps' : 'Instructions'}
                      </button>
                      <a
                        className="ui-btn ui-btn-primary ui-btn-sm"
                        href={href}
                        download={`musophone-extension-${browser}.zip`}
                        onClick={() => setChosen(browser)}
                      >
                        Download
                      </a>
                    </div>
                  </div>

                  {chosen === browser && selectedDownload && (
                    <div className="border-t border-hairline px-3.5 pt-3 pb-4 sm:pl-[48px]">
                      <h4 className="mb-2.5 text-[10px] font-semibold tracking-[0.1em] text-tertiary uppercase">
                        Installation steps
                      </h4>
                      <ol className="space-y-2 text-[12px] leading-[18px] text-secondary">
                        {selectedDownload.steps.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-px w-3.5 flex-none text-right text-[10.5px] tabular-nums text-tertiary">
                              {idx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              ))}
            </section>

            {/* Integrations Section */}
            <h2 className={settingsUi.sectionHeader}>Supported integrations</h2>
            <section className={settingsUi.group}>
              {INTEGRATIONS.map((integration) => (
                <div key={integration.name} className={settingsUi.integration}>
                  <span className={settingsUi.integrationIcon} style={{ backgroundColor: integration.color }}>
                    <integration.Icon size={14} />
                  </span>
                  <span className={settingsUi.integrationName}>{integration.name}</span>
                  {status.state === 'present' && integration.capability === 'spotify' ? (
                    <SpotifyIntegration />
                  ) : status.state === 'present' && integration.capability === 'discord' ? (
                    <DiscordIntegration />
                  ) : (
                    <span className={settingsUi.integrationValue}>{integrationStatus(status, integration, auth)}</span>
                  )}
                </div>
              ))}
            </section>

            <div className="mt-6 flex flex-col gap-1.5 border-t border-hairline pt-3.5 text-[10.5px] leading-[15px] text-tertiary">
              {auth.state === 'ready' && auth.auth.problem && (
                <p className="text-secondary">YouTube Music: {auth.auth.problem}.</p>
              )}
              <p>Credentials and session cookies stay inside the extension sandbox.</p>
              <p>
                Canvas, Discord Rich Presence and Listen Together are managed in{' '}
                <PrefetchLink to="/settings" className={settingsUi.inlineLink}>
                  Settings
                </PrefetchLink>
                .
              </p>
              <p>
                MusoPhone Extension by Al Shahriar Sowan · Eagox Studio.{' '}
                <PrefetchLink to="/about" className={settingsUi.inlineLink}>
                  About &amp; Credits
                </PrefetchLink>
              </p>
            </div>
          </div>

          <ConnectionCard status={status} />
        </div>
      </div>
    </div>
  );
}

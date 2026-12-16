/**
 * Styles for the floating music widget. They are a plain CSS string so the
 * same rules can be injected into the Document Picture-in-Picture window
 * (which has its own document) and into the main page for the inline fallback.
 * Nothing here depends on Tailwind being present in the target document.
 */
export const PIP_DOCUMENT_CSS = `
html, body {
  margin: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0a0b0d;
}
body.mpw-pip-body {
  user-select: none;
  -webkit-font-smoothing: antialiased;
}
#musophone-pip-root {
  width: 100%;
  height: 100%;
}
`;

export const INLINE_HOST_CSS = `
.mpw-inline-shell {
  position: fixed;
  right: 24px;
  bottom: 96px;
  z-index: 9940;
  width: min(380px, calc(100vw - 32px));
  height: 310px;
  min-width: 236px;
  min-height: 176px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 112px);
  resize: both;
  overflow: hidden;
  border-radius: 16px;
  box-shadow:
    0 26px 64px -26px rgb(0 0 0 / 0.86),
    0 2px 8px rgb(0 0 0 / 0.42);
}
.mpw-inline-shell > .mpw {
  border-radius: 16px;
}
@media (max-width: 600px) {
  .mpw-inline-shell {
    right: 12px;
    bottom: 82px;
    width: min(340px, calc(100vw - 24px));
    height: 270px;
    min-width: 236px;
    min-height: 200px;
    max-height: calc(100vh - 98px);
  }
}
`;

export const FLOATING_PLAYER_CSS = `
.mpw,
.mpw *,
.mpw *::before,
.mpw *::after {
  box-sizing: border-box;
}

.mpw {
  --mpw-accent: #e3ebf3;
  --mpw-text: rgb(250 251 253 / 0.96);
  --mpw-secondary: rgb(236 241 247 / 0.72);
  --mpw-tertiary: rgb(226 233 241 / 0.52);
  --mpw-hairline: rgb(255 255 255 / 0.10);
  --mpw-hairline-strong: rgb(255 255 255 / 0.16);
  --mpw-art: 88px;
  --mpw-art-radius: 10px;
  --mpw-title-size: 15.5px;
  --mpw-artist-size: 12.5px;
  --mpw-lyric-size: 14px;
  --mpw-gap: 12px;
  --mpw-pad: 14px;
  --mpw-topbar: 30px;
  --mpw-ctrl-gap: 10px;
  --mpw-icon-btn: 28px;
  --mpw-play-btn: 38px;
  --mpw-ctrl-icon: 15px;
  --mpw-play-icon: 19px;
  --mpw-queue-btn: 28px;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
  color: var(--mpw-text);
  font-family: var(--font-family, 'DM Sans', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif);
  font-size: 13px;
  line-height: 1.35;
  background: #0a0c10;
  user-select: none;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.mpw[data-shape="wide"][data-size="standard"] {
  --mpw-art: 80px;
}
.mpw[data-shape="wide"][data-size="expanded"] {
  --mpw-art: 112px;
}

.mpw[data-size="compact"] {
  --mpw-art: 56px;
  --mpw-art-radius: 8px;
  --mpw-title-size: 13.5px;
  --mpw-artist-size: 11.5px;
  --mpw-lyric-size: 12.5px;
  --mpw-gap: 8px;
  --mpw-pad: 11px;
  --mpw-topbar: 28px;
  --mpw-ctrl-gap: 5px;
  --mpw-icon-btn: 26px;
  --mpw-play-btn: 34px;
  --mpw-ctrl-icon: 14px;
  --mpw-play-icon: 16px;
  --mpw-queue-btn: 26px;
}
.mpw[data-shape="wide"][data-size="compact"] {
  --mpw-art: 52px;
}

.mpw[data-size="expanded"] {
  --mpw-art: 128px;
  --mpw-art-radius: 12px;
  --mpw-title-size: 20px;
  --mpw-artist-size: 13.5px;
  --mpw-lyric-size: 19px;
  --mpw-gap: 13px;
  --mpw-pad: 16px;
  --mpw-topbar: 32px;
  --mpw-ctrl-gap: 15px;
  --mpw-icon-btn: 32px;
  --mpw-play-btn: 46px;
  --mpw-ctrl-icon: 17px;
  --mpw-play-icon: 23px;
  --mpw-queue-btn: 32px;
}

.mpw[data-tight="true"] {
  --mpw-art: 40px;
  --mpw-art-radius: 7px;
  --mpw-title-size: 13px;
  --mpw-artist-size: 11px;
  --mpw-lyric-size: 11.5px;
  --mpw-gap: 5px;
  --mpw-pad: 8px;
  --mpw-topbar: 24px;
  --mpw-ctrl-gap: 3px;
  --mpw-icon-btn: 24px;
  --mpw-play-btn: 30px;
  --mpw-ctrl-icon: 13px;
  --mpw-play-icon: 15px;
  --mpw-queue-btn: 24px;
}

/* Ambient sleeve lighting — blurred cover and palette tint behind the glass. */
.mpw-ambient {
  position: absolute;
  inset: -34px;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(160deg, var(--mpw-tint, transparent), #0a0c10 72%);
}
.mpw-ambient img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.12);
  filter: blur(46px) saturate(1.35);
  opacity: 0.58;
}
.mpw-ambient::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(72% 66% at 92% 0%, color-mix(in srgb, var(--mpw-glow, transparent) 24%, transparent), transparent 68%),
    radial-gradient(76% 68% at 0% 100%, color-mix(in srgb, var(--mpw-glow, transparent) 14%, transparent), transparent 72%),
    linear-gradient(180deg, rgb(7 9 13 / 0.30) 0%, rgb(7 9 13 / 0.52) 46%, rgb(7 9 13 / 0.74) 100%);
}

/* Glass pane: translucent body, lit top edge, thin rim, shallow depth. */
.mpw-frame {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: inherit;
  border: 1px solid rgb(255 255 255 / 0.14);
  background:
    linear-gradient(152deg, rgb(255 255 255 / 0.125) 0%, rgb(255 255 255 / 0.035) 32%, rgb(255 255 255 / 0.018) 64%, rgb(255 255 255 / 0.06) 100%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.28),
    inset 0 0 0 1px rgb(255 255 255 / 0.035),
    inset 0 -1px 0 rgb(0 0 0 / 0.35);
  backdrop-filter: blur(8px) saturate(125%);
}
.mpw-frame::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(86% 46% at 50% -8%, rgb(255 255 255 / 0.11), transparent 62%);
  opacity: 0.65;
}

/* Top bar */
.mpw-topbar {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: var(--mpw-topbar);
  flex: none;
  padding: 0 7px 0 calc(var(--mpw-pad) - 2px);
  border-bottom: 1px solid var(--mpw-hairline);
}
.mpw-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.006em;
  color: var(--mpw-secondary);
  white-space: nowrap;
}
.mpw-status-dot {
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--mpw-accent);
  opacity: 0.9;
}
.mpw[data-playing="true"] .mpw-status-dot {
  animation: mpw-pulse 2.4s ease-in-out infinite;
}
.mpw[data-playing="false"] .mpw-status-dot {
  opacity: 0.35;
}

/* Shared icon buttons */
.mpw-iconbtn {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--mpw-icon-btn);
  height: var(--mpw-icon-btn);
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  appearance: none;
  background: transparent;
  color: var(--mpw-secondary);
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, transform 140ms ease;
}
.mpw-iconbtn:hover {
  background: rgb(255 255 255 / 0.11);
  color: var(--mpw-text);
}
.mpw-iconbtn:active {
  transform: scale(0.94);
}
.mpw-iconbtn svg {
  display: block;
  width: 15px;
  height: 15px;
}
.mpw-topbar .mpw-iconbtn {
  width: 26px;
  height: 26px;
}
.mpw-topbar .mpw-iconbtn svg {
  width: 14px;
  height: 14px;
}
.mpw[data-tight="true"] .mpw-topbar .mpw-iconbtn {
  width: 22px;
  height: 22px;
}
.mpw[data-tight="true"] .mpw-topbar .mpw-iconbtn svg {
  width: 12px;
  height: 12px;
}

.mpw-iconbtn:focus-visible,
.mpw-ctrl:focus-visible,
.mpw-queue-row:focus-visible {
  outline: 1.5px solid color-mix(in srgb, var(--mpw-accent) 68%, transparent);
  outline-offset: 1px;
}

.mpw-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--mpw-gap);
  padding: var(--mpw-pad);
}
.mpw[data-queue="true"] .mpw-body {
  visibility: hidden;
}

/* Track row */
.mpw-track {
  display: flex;
  align-items: center;
  gap: calc(var(--mpw-gap) + 1px);
  min-width: 0;
  flex: none;
}
.mpw-art {
  position: relative;
  width: var(--mpw-art);
  height: var(--mpw-art);
  flex: none;
  overflow: hidden;
  border-radius: var(--mpw-art-radius);
  background: rgb(255 255 255 / 0.06);
  box-shadow:
    0 10px 22px -14px rgb(0 0 0 / 0.85),
    0 0 0 1px rgb(255 255 255 / 0.08);
}
.mpw-art-bg {
  position: absolute;
  inset: -8%;
  width: 116%;
  height: 116%;
  max-width: none;
  object-fit: cover;
  filter: blur(10px) saturate(130%);
  opacity: 0.55;
}
.mpw-art .mpw-art-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}
.mpw-art .mpw-art-img img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 1 !important;
  transition: none !important;
}
.mpw-art-empty {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  color: var(--mpw-tertiary);
}
.mpw-art-empty svg {
  width: 36%;
  height: 36%;
}

.mpw-meta {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}
.mpw-title {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-display, 'MusoPhone SF Pro Display', 'DM Sans', system-ui, sans-serif);
  font-size: var(--mpw-title-size);
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.022em;
  color: var(--mpw-text);
}
.mpw-artist {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--mpw-artist-size);
  font-weight: 400;
  line-height: 1.3;
  color: var(--mpw-secondary);
}
.mpw-album {
  display: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 1px;
  font-size: 12px;
  line-height: 1.35;
  color: var(--mpw-tertiary);
}
.mpw[data-size="expanded"] .mpw-album {
  display: block;
}
.mpw[data-size="expanded"] .mpw-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  white-space: normal;
  overflow: hidden;
}
.mpw[data-tight="true"] .mpw-album {
  display: none;
}
.mpw[data-tight="true"] .mpw-title {
  display: block;
  white-space: nowrap;
  text-overflow: ellipsis;
  -webkit-line-clamp: unset;
}

.mpw-queue-btn {
  width: var(--mpw-queue-btn);
  height: var(--mpw-queue-btn);
  align-self: flex-start;
  margin-top: -2px;
}
.mpw-queue-btn[aria-pressed="true"] {
  background: rgb(255 255 255 / 0.12);
  color: var(--mpw-text);
}
.mpw-queue-btn svg {
  width: var(--mpw-ctrl-icon);
  height: var(--mpw-ctrl-icon);
}
.mpw-count {
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 7px;
  background: var(--mpw-accent);
  color: #12151b;
  font-family: var(--font-family, system-ui, sans-serif);
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.01em;
  box-shadow: 0 2px 5px rgb(0 0 0 / 0.35);
}
.mpw[data-size="compact"] .mpw-count,
.mpw[data-tight="true"] .mpw-count {
  display: none;
}

/* Transport */
.mpw-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--mpw-ctrl-gap);
  flex: none;
}
.mpw-ctrl {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--mpw-icon-btn);
  height: var(--mpw-icon-btn);
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  appearance: none;
  background: transparent;
  color: var(--mpw-secondary);
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, transform 140ms ease;
}
.mpw-ctrl:hover:not(:disabled) {
  background: rgb(255 255 255 / 0.10);
  color: var(--mpw-text);
}
.mpw-ctrl:active:not(:disabled) {
  transform: scale(0.92);
}
.mpw-ctrl:disabled {
  opacity: 0.35;
  cursor: default;
}
.mpw-ctrl svg {
  display: block;
  width: var(--mpw-ctrl-icon);
  height: var(--mpw-ctrl-icon);
}
.mpw-ctrl[aria-pressed="true"] {
  color: var(--mpw-accent);
}
.mpw-ctrl[aria-pressed="true"]::after {
  content: '';
  position: absolute;
  bottom: 1px;
  left: 50%;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  transform: translateX(-50%);
}
.mpw-ctrl--play {
  width: var(--mpw-play-btn);
  height: var(--mpw-play-btn);
  background: linear-gradient(180deg, #ffffff 0%, #e9edf2 100%);
  color: #0b0c0f;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.85),
    0 7px 18px -7px rgb(0 0 0 / 0.7);
}
.mpw-ctrl--play:hover:not(:disabled) {
  background: #ffffff;
  color: #07080a;
}
.mpw-ctrl--play svg {
  width: var(--mpw-play-icon);
  height: var(--mpw-play-icon);
}

/* Live lyric line */
.mpw-lyrics {
  position: relative;
  display: flex;
  flex: 0 1 auto;
  min-width: 0;
  min-height: calc(var(--mpw-lyric-size) * 1.35);
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  overflow: hidden;
  text-align: center;
}
.mpw-lyric-current {
  width: 100%;
  margin: 0;
  overflow: hidden;
  font-family: var(--font-display, 'MusoPhone SF Pro Display', 'DM Sans', system-ui, sans-serif);
  font-size: var(--mpw-lyric-size);
  font-weight: 600;
  line-height: 1.32;
  letter-spacing: -0.012em;
  color: var(--mpw-text);
  text-wrap: balance;
  animation: mpw-lyric-in 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.mpw-lyric-prev,
.mpw-lyric-next {
  display: none;
  width: 100%;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-family, system-ui, sans-serif);
  font-size: calc(var(--mpw-lyric-size) * 0.68);
  font-weight: 500;
  line-height: 1.35;
  letter-spacing: 0;
  color: var(--mpw-tertiary);
  animation: mpw-lyric-in 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.mpw-lyric-fallback {
  width: 100%;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-family, system-ui, sans-serif);
  font-size: calc(var(--mpw-lyric-size) * 0.86);
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0.002em;
  color: var(--mpw-tertiary);
  animation: mpw-lyric-in 300ms ease both;
}

.mpw[data-size="compact"] .mpw-lyric-current,
.mpw[data-tight="true"] .mpw-lyric-current {
  display: block;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.mpw[data-size="standard"] .mpw-lyric-current {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.mpw[data-size="expanded"] .mpw-lyric-current {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
.mpw[data-size="expanded"] .mpw-lyric-prev,
.mpw[data-size="expanded"] .mpw-lyric-next {
  display: block;
}
.mpw[data-tight="true"] .mpw-lyric-prev,
.mpw[data-tight="true"] .mpw-lyric-next {
  display: none;
}

/* Wide, short window: track + transport on the left, lyric window on the right. */
.mpw[data-shape="wide"] .mpw-body {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  grid-template-rows: auto auto;
  grid-template-areas:
    'track lyrics'
    'controls lyrics';
  align-content: center;
  align-items: center;
  gap: calc(var(--mpw-gap) * 0.7) calc(var(--mpw-gap) + 6px);
  padding: var(--mpw-pad);
}
.mpw[data-shape="wide"] .mpw-track {
  grid-area: track;
  align-self: end;
}
.mpw[data-shape="wide"] .mpw-controls {
  grid-area: controls;
  align-self: start;
  justify-content: flex-start;
}
.mpw[data-shape="wide"] .mpw-lyrics {
  grid-area: lyrics;
  align-self: stretch;
  align-items: flex-start;
  justify-content: center;
  padding-left: calc(var(--mpw-gap) + 4px);
  border-left: 1px solid var(--mpw-hairline);
  text-align: left;
}
.mpw[data-shape="wide"] .mpw-lyric-current {
  text-wrap: initial;
}
.mpw[data-shape="wide"][data-tight="true"] .mpw-lyrics {
  padding-left: 8px;
}
.mpw[data-shape="wide"] .mpw-queue-btn {
  align-self: center;
  margin-top: 0;
}

/* Up Next tray */
.mpw-queue {
  position: absolute;
  top: var(--mpw-topbar);
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  display: flex;
  min-height: 0;
  flex-direction: column;
  background: linear-gradient(180deg, rgb(12 15 20 / 0.82) 0%, rgb(9 11 15 / 0.94) 100%);
  backdrop-filter: blur(16px) saturate(130%);
  animation: mpw-panel-in 200ms ease both;
}
.mpw-queue[hidden] {
  display: none;
}
.mpw-queue-head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px var(--mpw-pad) 5px;
}
.mpw-queue-heading {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 7px;
}
.mpw-queue-title {
  margin: 0;
  font-family: var(--font-display, 'MusoPhone SF Pro Display', 'DM Sans', system-ui, sans-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.012em;
  color: var(--mpw-text);
  white-space: nowrap;
}
.mpw-queue-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11.5px;
  color: var(--mpw-tertiary);
}
.mpw-queue-list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0 6px 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
  scrollbar-width: thin;
  scrollbar-color: rgb(255 255 255 / 0.2) transparent;
}
.mpw-queue-list::-webkit-scrollbar {
  width: 5px;
}
.mpw-queue-list::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: rgb(255 255 255 / 0.18);
}
.mpw-queue-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 5px 7px;
  border: 0;
  border-radius: 8px;
  appearance: none;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms ease;
}
.mpw-queue-row:hover {
  background: rgb(255 255 255 / 0.08);
}
.mpw-queue-row:active {
  background: rgb(255 255 255 / 0.12);
}
.mpw-queue-art {
  position: relative;
  width: 36px;
  height: 36px;
  flex: none;
  overflow: hidden;
  border-radius: 6px;
  background: rgb(255 255 255 / 0.07);
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.06);
}
.mpw-queue-art img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.mpw-queue-info {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 1px;
}
.mpw-queue-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--mpw-text);
}
.mpw-queue-artist {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--mpw-secondary);
}
.mpw-queue-dur {
  flex: none;
  padding-right: 2px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--mpw-tertiary);
}
.mpw[data-size="compact"] .mpw-queue-dur,
.mpw[data-tight="true"] .mpw-queue-dur {
  display: none;
}
.mpw-queue-empty {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 14px;
  text-align: center;
  color: var(--mpw-secondary);
}
.mpw-queue-empty-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--mpw-text);
}
.mpw-queue-empty-detail {
  margin: 0;
  max-width: 240px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--mpw-tertiary);
}
.mpw[data-tight="true"] .mpw-queue-empty-detail {
  display: none;
}

@keyframes mpw-lyric-in {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes mpw-panel-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes mpw-pulse {
  0%, 100% { opacity: 0.9; }
  50% { opacity: 0.4; }
}

@media (prefers-reduced-motion: reduce) {
  .mpw *,
  .mpw *::before,
  .mpw *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

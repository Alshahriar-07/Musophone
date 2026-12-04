/*
 * Grouped inset rows, the app's settings idiom: one charcoal card per group,
 * one hairline between rows, no glass. Shared by Settings, Extension, Discord
 * and Listen Together.
 */

const row = 'relative flex min-h-[48px] items-center justify-between gap-4 px-4 py-3 text-[13px] leading-[18px] hairline-[16px]';
const integration = 'relative grid min-h-[48px] items-center gap-x-3 px-4 py-3 text-[13px] leading-[18px] hairline-[52px]';
const field =
  'ui-field h-8 w-[220px] flex-none rounded-[7px] px-2.5 text-[12.5px] text-primary disabled:opacity-60';

export const settingsUi = {
  /** The page title and its rows as one column, centred in the page. */
  centered: 'mx-auto w-full max-w-[calc(1020px+2*var(--body-gutter))]',
  body: 'ui-page mt-4 mb-[120px] max-w-[1020px]',
  /** A page whose content is one short column: it keeps a readable measure. */
  narrow: 'max-w-[680px]',
  /** Two columns of groups on a desktop, one on anything narrower. */
  split: 'grid gap-x-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start',
  column: 'flex min-w-0 flex-col',
  /** One group: a charcoal card, rows divided by a hairline. */
  group: 'overflow-hidden rounded-[12px] border border-hairline bg-panel',
  sectionHeader:
    'mx-1 mt-8 mb-2 text-[11px] font-semibold tracking-[0.1em] text-tertiary uppercase',
  footer: 'mx-1 mt-2.5 max-w-[560px] text-[11.5px] leading-[17px] text-tertiary',

  row,
  /** A row holding a switch, a select or a field: the whole row is its label. */
  controlRow: `${row} cursor-pointer gap-4`,
  rowText: 'flex flex-col gap-0.5',
  rowDetail: 'text-[11.5px] leading-[16px] text-tertiary',
  value: 'inline-flex items-center gap-1.5 text-right text-[12px] text-tertiary',
  /** A row's status/action: on a phone it moves under the name instead of overflowing beside it. */
  integrationValue:
    'inline-flex flex-wrap items-center gap-1.5 text-right text-[12px] text-tertiary max-sm:col-start-2 max-sm:row-start-2 max-sm:justify-self-start max-sm:text-left',
  dot: 'size-2 rounded-full bg-green',

  /** Download rows: browser logo, title and detail, chevron. */
  download:
    'relative grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 transition-colors hover:bg-white/[0.03] hairline-[52px]',
  updateDot: 'size-2 justify-self-center rounded-full bg-key',
  downloadText: 'flex min-w-0 flex-col gap-0.5',
  downloadTitle: 'text-[13px] font-semibold text-primary',
  downloadDetail: 'text-[12px] leading-[16px] text-secondary',
  chevron: 'text-tertiary',
  steps: 'mx-4 mt-2.5 list-decimal ps-[18px] text-[12px] leading-[18px] text-secondary [&>li+li]:mt-1.5',

  /** Integration rows: a coloured app-icon square, the name, the state. */
  // On a phone the state moves under the name, as integrationValue expects:
  // left in the grid's first column it would wrap inside the icon column.
  integration: `${integration} grid-cols-[22px_minmax(0,1fr)_auto] max-sm:grid-cols-[22px_minmax(0,1fr)] max-sm:gap-y-1 max-sm:[&>*:last-child]:col-start-2 max-sm:[&>*:last-child]:row-start-2 max-sm:[&>*:last-child]:justify-self-start`,
  /** An integration row without the icon square. */
  integrationPlain: `${integration} grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-1 max-sm:[&>*:last-child]:col-start-2 max-sm:[&>*:last-child]:row-start-2 max-sm:[&>*:last-child]:justify-self-start`,
  integrationIcon: 'grid size-[22px] place-items-center rounded-[5px] text-white',
  integrationName: 'min-w-0 text-[13px]',
  /** An integration row that opens a page of its own. */
  linkRow: 'w-full cursor-pointer text-start transition-colors hover:bg-white/[0.03]',
  /** A row's own action, after its status (Connect, Disconnect). */
  inlineButton:
    'ml-2 rounded-full border border-hairline-strong px-3 py-1 text-[11.5px] font-medium text-primary transition-colors hover:bg-white/[0.06] disabled:opacity-50',
  inlineLink: 'text-primary underline decoration-hairline-strong underline-offset-2 hover:decoration-primary',

  switch: [
    'relative h-5 w-9 flex-none cursor-pointer appearance-none rounded-full bg-white/[0.16] transition-[background-color] duration-200 checked:bg-[#30d158]',
    'after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgb(0_0_0/0.4)] after:transition-[translate] after:duration-200 checked:after:translate-x-4',
  ].join(' '),
  input: field,
};

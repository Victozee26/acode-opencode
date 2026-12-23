import {
  AppState,
  StateContext,
  UpdateInfo,
  UpdateStatus,
  HeaderActions,
  RuntimeVersions,
} from '../types';
import { BASE_URL } from '../config/server';
import { formatDiagnostics } from '../error';
import {
  HEADER_CONTAINER_ID,
  CONTENT_CONTAINER_ID,
  HEADER_LANDSCAPE_HIDDEN_CLASS,
  LANDSCAPE_MEDIA_QUERY,
} from '../config/ui';
import {
  createSpinner,
  SpinnerElement,
  createIframe,
  setIframeScale,
  createCustomHeader,
  createErrorDisplay,
  createDebugDisplay,
  FabAction,
  UpdateBannerConfig,
} from './components';
import { getIframeScale, getHideHeaderInLandscape } from '../settings';
import { createLogger } from '../logger';

export interface RenderActions {
  start: () => void;
  restart: () => void;
  stop: () => void;
  back: () => void;
  iframeUrl?: string;
  updateInfo?: UpdateInfo | null;
  updateStatus?: UpdateStatus | null;
  onUpdateClick?: () => void;
  onCancelUpdate?: () => void;
  onReinstall?: () => void;
  onDebug?: () => void;
}

const log = createLogger('ui');

let activeSpinner: SpinnerElement | null = null;
let activeIframe: HTMLIFrameElement | null = null;

// Mounted error diagnostics block plus the log tail it was built from, so the
// async runtime-version probe can fill the versions in without a re-render.
let activeErrorLog: HTMLPreElement | null = null;
let activeErrorLogTail = '';

let pageHeader: HTMLElement | null = null;
let pageContent: HTMLElement | null = null;
let previousState: AppState | null = null;

let stylesInitialized = false;
let pluginBaseUrl = '';

const STYLESHEETS = [
  'styles/base.css',
  'styles/container.css',
  'styles/idle.css',
  'styles/headerBar.css',
  'styles/spinner.css',
  'styles/errorDisplay.css',
  'styles/debugDisplay.css',
  'styles/iframe.css',
  'styles/ready.css',
  'styles/confirmModal.css',
];

let orientationMql: MediaQueryList | null = null;
let orientationHandler: (() => void) | null = null;
let orientationInitialized = false;

export function isLandscape(): boolean {
  try {
    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia(LANDSCAPE_MEDIA_QUERY);
      const byQuery = mql.matches;
      const bySize = window.innerWidth > window.innerHeight;
      return byQuery || bySize;
    }
  } catch {
    // ignore matchMedia errors — fall back to size check
  }
  return window.innerWidth > window.innerHeight;
}

export function applyHeaderVisibility(): void {
  const hide = getHideHeaderInLandscape();
  const landscape = isLandscape();
  const shouldHide = hide && landscape;
  if (shouldHide) {
    document.body.classList.add(HEADER_LANDSCAPE_HIDDEN_CLASS);
  } else {
    document.body.classList.remove(HEADER_LANDSCAPE_HIDDEN_CLASS);
  }
}

export function initOrientationListener(): void {
  if (orientationInitialized) return;
  orientationInitialized = true;
  orientationHandler = () => applyHeaderVisibility();
  applyHeaderVisibility();
  try {
    if (typeof window.matchMedia === 'function') {
      orientationMql = window.matchMedia(LANDSCAPE_MEDIA_QUERY);
      if (typeof orientationMql.addEventListener === 'function') {
        orientationMql.addEventListener('change', orientationHandler);
      } else if (typeof (orientationMql as any).addListener === 'function') {
        (orientationMql as any).addListener(orientationHandler);
      }
    }
  } catch {
    // matchMedia not available — window listeners still cover fallback
  }
  window.addEventListener('resize', orientationHandler);
  window.addEventListener('orientationchange', orientationHandler);
}

export function destroyOrientationListener(): void {
  if (!orientationInitialized) return;
  orientationInitialized = false;
  if (orientationMql && orientationHandler) {
    try {
      if (typeof orientationMql.removeEventListener === 'function') {
        orientationMql.removeEventListener('change', orientationHandler);
      } else if (typeof (orientationMql as any).removeListener === 'function') {
        (orientationMql as any).removeListener(orientationHandler);
      }
    } catch {
      // ignore removal errors
    }
  }
  if (orientationHandler) {
    window.removeEventListener('resize', orientationHandler);
    window.removeEventListener('orientationchange', orientationHandler);
  }
  orientationMql = null;
  orientationHandler = null;
  document.body.classList.remove(HEADER_LANDSCAPE_HIDDEN_CLASS);
}

export function initUiStyles(baseUrl: string): void {
  if (stylesInitialized) return;
  stylesInitialized = true;
  pluginBaseUrl = baseUrl;
  for (const href of STYLESHEETS) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = baseUrl + href;
    document.head.appendChild(link);
  }
}

export function initUiPage($page: Acode.WCPage): void {
  $page.body.innerHTML = '';
  $page.body.style.display = 'flex';
  $page.body.style.flexDirection = 'column';
  $page.body.style.height = '100%';
  $page.body.style.overflow = '';

  const header = document.createElement('div');
  header.id = HEADER_CONTAINER_ID;
  pageHeader = header;
  $page.body.appendChild(header);

  const content = document.createElement('div');
  content.id = CONTENT_CONTAINER_ID;
  content.style.flex = '1';
  content.style.display = 'flex';
  content.style.flexDirection = 'column';
  pageContent = content;
  $page.body.appendChild(content);

  initOrientationListener();
  applyHeaderVisibility();
}

const STATUS_MESSAGES: Record<string, string> = {
  [AppState.CheckingInstall]: 'Checking OpenCode installation\u2026',
  [AppState.Uninstalling]: 'Uninstalling OpenCode\u2026',
  [AppState.Installing]: 'Installing OpenCode\u2026',
  [AppState.CheckingServer]: 'Checking server status\u2026',
  [AppState.StartingServer]: 'Starting OpenCode server\u2026',
  [AppState.Debugging]: 'Running diagnostics\u2026',
};

/**
 * Reactive UI orchestrator. The plugin renders purely from state: the first
 * call creates the persistent header inside `pageHeader` (id=`HEADER_CONTAINER_ID`),
 * and subsequent calls only swap the content area (`pageContent`, id=`CONTENT_CONTAINER_ID`).
 * Same-state transitions short-circuit to only update the header in-place.
 */
export function render(
  state: AppState,
  context: StateContext,
  actions: RenderActions,
): void {
  log.debug(`render: ${state}`);
  activeIframe = null;
  if (activeSpinner) {
    activeSpinner.stop();
    activeSpinner = null;
  }

  if (state === previousState) {
    updateHeader(state, actions);
    applyHeaderVisibility();
    return;
  }

  const headerEl = pageHeader!.querySelector('.opencode-header');
  if (!headerEl) {
    const fabActions: FabAction[] = [
      { id: 'start', label: 'Start Server', onClick: actions.start },
      { id: 'restart', label: 'Restart Server', onClick: actions.restart },
      { id: 'stop', label: 'Stop Server', onClick: actions.stop },
      { id: 'debug', label: 'Run Diagnostics', onClick: () => actions.onDebug?.() },
      { id: 'reinstall', label: 'Reinstall OpenCode', onClick: () => actions.onReinstall?.() },
    ];
    const banner = buildUpdateBanner(actions);
    pageHeader!.appendChild(createCustomHeader(fabActions, state === AppState.Ready, pluginBaseUrl, actions.back, banner));
  }

  pageContent!.innerHTML = '';
  pageContent!.style.overflow = '';
  activeErrorLog = null;
  activeErrorLogTail = '';

  switch (state) {
    case AppState.Idle:
      renderIdle(pageContent!);
      break;

    case AppState.CheckingInstall:
    case AppState.Uninstalling:
    case AppState.Installing:
    case AppState.CheckingServer:
    case AppState.StartingServer:
    case AppState.Debugging:
      renderLoading(pageContent!, state);
      break;

    case AppState.Ready:
      renderReady(pageContent!, actions.iframeUrl ?? BASE_URL);
      break;

    case AppState.Error:
      renderError(pageContent!, context, actions);
      break;

    case AppState.Debug:
      renderDebug(pageContent!, context, actions);
      break;
  }

  pageContent!.style.animation = 'none';
  void pageContent!.offsetHeight;
  pageContent!.style.animation = '';
  pageContent!.classList.add('opencode-fade-in');

  updateHeader(state, actions);
  applyHeaderVisibility();
  previousState = state;
}

function renderIdle(container: HTMLElement): void {
  const el = document.createElement('div');
  el.style.flex = '1';
  el.style.display = 'flex';
  el.style.flexDirection = 'column';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';

  const icon = document.createElement('div');
  icon.textContent = '\u25B8';
  icon.className = 'opencode-idle-icon';
  el.appendChild(icon);

  const text = document.createElement('span');
  text.textContent = 'Tap the OpenCode icon to start';
  text.className = 'opencode-idle-text';
  el.appendChild(text);
  container.appendChild(el);
}

function renderLoading(container: HTMLElement, state: AppState): void {
  const statusText = STATUS_MESSAGES[state] ?? 'Loading\u2026';
  activeSpinner = createSpinner(statusText);
  container.appendChild(activeSpinner);
}

function renderReady(container: HTMLElement, src: string): void {
  container.style.overflow = 'hidden';
  const wrapper = document.createElement('div');
  wrapper.className = 'opencode-ready-wrapper';
  activeIframe = createIframe(src, getIframeScale());
  wrapper.appendChild(activeIframe);
  container.appendChild(wrapper);
}

export function updateIframeScale(scale: number): void {
  if (activeIframe) {
    setIframeScale(activeIframe, scale);
  }
}

/**
 * Stream real-time command output to the active spinner's progress label.
 * No-op when no spinner is rendered (e.g. not in a loading state).
 */
export function setSpinnerProgress(text: string): void {
  if (activeSpinner) {
    activeSpinner.setProgressText(text);
  }
}

function renderError(
  container: HTMLElement,
  context: StateContext,
  actions: RenderActions,
): void {
  activeErrorLogTail = context.error?.logTail ?? '';
  const display = createErrorDisplay(context, actions.start);
  activeErrorLog = display.querySelector<HTMLPreElement>('.opencode-error-log');
  container.appendChild(display);
}

function renderDebug(
  container: HTMLElement,
  context: StateContext,
  actions: RenderActions,
): void {
  const display = createDebugDisplay(context.debugOutput ?? '', () => actions.onDebug?.());
  container.appendChild(display);
}

/**
 * Fill the mounted error diagnostics block with the probed node/npm versions.
 * Called asynchronously from `main.ts` once `getRuntimeVersions()` answers —
 * the error view renders immediately with pending placeholders, and this swaps
 * in the real values (or `?`). No-op when no error view is mounted, so a probe
 * that finishes after the user recovered cannot touch a stale element.
 */
export function setErrorVersions(versions: RuntimeVersions): void {
  if (!activeErrorLog) return;
  activeErrorLog.textContent = formatDiagnostics(activeErrorLogTail, versions);
}

function buildUpdateBanner(actions: HeaderActions): UpdateBannerConfig | null {
  const info = actions.updateInfo;
  const status = actions.updateStatus;
  const onClick = actions.onUpdateClick;

  if (status === 'updated' && info) {
    return {
      label: `Updated to ${info.currentVersion}`,
      status: 'updated',
      onClick: () => {},
    };
  }

  if (!info && status !== 'error') return null;

  if (status === 'installing') {
    return {
      label: `Updating: ${info?.currentVersion ?? '?'} \u2192 ${info?.latestVersion ?? '?'}`,
      status: 'installing',
      onClick: onClick ?? (() => {}),
      onCancel: actions.onCancelUpdate,
    };
  }

  if (status === 'error') {
    return { label: 'Update failed \u2014 tap to retry', status: 'error', onClick: onClick ?? (() => {}) };
  }

  return {
    label: `Update: ${info!.currentVersion} \u2192 ${info!.latestVersion}`,
    status: null,
    onClick: onClick ?? (() => {}),
  };
}

export function updateHeader(state: AppState, actions: HeaderActions): void {
  applyHeaderVisibility();
  if (!pageHeader) return;

  const startItem = pageHeader.querySelector<HTMLElement>('[data-action-id="start"]');
  if (startItem) {
    startItem.style.display = state === AppState.Ready ? 'none' : '';
  }

  const existingBanner = pageHeader.querySelector('.opencode-header-update');
  const bannerConfig = buildUpdateBanner(actions);

  if (!bannerConfig && existingBanner) {
    existingBanner.remove();
  } else if (bannerConfig && !existingBanner) {
    const menu = pageHeader.querySelector('.opencode-header-menu');
    if (menu) {
      const firstItem = menu.querySelector('.opencode-fab-item');
      const newBanner = createUpdateBannerElement(bannerConfig);
      if (firstItem) {
        menu.insertBefore(newBanner, firstItem);
      } else {
        menu.appendChild(newBanner);
      }
    }
  } else if (bannerConfig && existingBanner) {
    const parent = existingBanner.parentNode;
    const ref = existingBanner.nextSibling;
    existingBanner.remove();
    const newBanner = createUpdateBannerElement(bannerConfig);
    if (parent) {
      if (ref) {
        parent.insertBefore(newBanner, ref);
      } else {
        parent.appendChild(newBanner);
      }
    }
  }
}

function createUpdateBannerElement(config: UpdateBannerConfig): HTMLElement {
  if (config.status === 'updated') {
    const banner = document.createElement('div');
    banner.className = 'opencode-header-update opencode-header-update--updated';
    banner.textContent = config.label;
    return banner;
  }

  const banner = document.createElement('button');
  banner.className = 'opencode-header-update';
  banner.textContent = config.label;

  if (config.status === 'installing') {
    banner.classList.add('opencode-header-update--installing');
    const closeBtn = document.createElement('span');
    closeBtn.textContent = '\u2715';
    closeBtn.className = 'opencode-header-update-close';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      config.onCancel?.();
    });
    banner.appendChild(closeBtn);
  } else if (config.status === 'error') {
    banner.classList.add('opencode-header-update--error');
  }

  if (config.status !== 'installing') {
    banner.addEventListener('click', (e) => {
      e.stopPropagation();
      config.onClick();
    });
  }

  return banner;
}

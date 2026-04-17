'use strict';

const PANEL_ID = 'chat-out-panel';
const TOAST_ID = 'chat-out-toast';
const STATUS_ID = 'chat-out-status';
const PRIMARY_BUTTON_ID = 'chat-out-save-word';
const SECONDARY_BUTTON_ID = 'chat-out-save-text';
const TERTIARY_BUTTON_ID = 'chat-out-save-md';
const TOGGLE_BUTTON_ID = 'chat-out-toggle';
const PANEL_COLLAPSED_KEY = 'panelCollapsed';

const CANDIDATE_SELECTOR = [
  'article',
  'main',
  '[role="main"]',
  '[itemprop="articleBody"]',
  '.article',
  '.article-body',
  '.post-content',
  '.entry-content',
  '.markdown',
  '.prose',
  '#content',
  '#main',
  '#search',
  '#mw-content-text',
  '.g',
  'section'
].join(', ');

const REMOVE_SELECTOR = [
  'script',
  'style',
  'noscript',
  'nav',
  'header',
  'footer',
  'aside',
  'form',
  'button',
  'svg',
  'img',
  'picture',
  'video',
  'audio',
  'canvas',
  'iframe',
  'figure',
  'figcaption',
  '[aria-hidden="true"]',
  '[role="navigation"]',
  '[role="complementary"]',
  '[role="banner"]',
  '[role="contentinfo"]',
  '.chat-out-panel',
  '.chat-out-toast',
  '.advertisement',
  '.ads',
  '.ad',
  '.promo',
  '.sidebar',
  '.cookie',
  '.newsletter'
].join(', ');

async function init() {
  if (window.top !== window.self) return;
  if (document.getElementById(PANEL_ID)) return;

  const collapsed = await loadPanelCollapsedState();
  createPanel(collapsed);
  setPanelCollapsed(collapsed);
  updatePanelStatus();
  document.addEventListener('selectionchange', debounce(updatePanelStatus, 120));
}

function createPanel(collapsed) {
  const panel = document.createElement('section');
  panel.id = PANEL_ID;
  panel.className = 'chat-out-panel';
  panel.setAttribute('aria-label', 'Chat Out');

  const header = document.createElement('div');
  header.className = 'chat-out-header';

  const badge = document.createElement('div');
  badge.className = 'chat-out-badge';
  badge.textContent = 'Chat Out';
  header.appendChild(badge);

  const toggle = document.createElement('button');
  toggle.id = TOGGLE_BUTTON_ID;
  toggle.type = 'button';
  toggle.className = 'chat-out-toggle';
  toggle.addEventListener('click', async event => {
    event.preventDefault();
    event.stopPropagation();
    await togglePanelCollapsed();
  });
  header.appendChild(toggle);

  panel.appendChild(header);

  const status = document.createElement('p');
  status.id = STATUS_ID;
  status.className = 'chat-out-status';
  status.textContent = 'Ready to save page text';
  panel.appendChild(status);

  const actions = document.createElement('div');
  actions.className = 'chat-out-actions';

  actions.appendChild(createButton(PRIMARY_BUTTON_ID, 'Save Word', 'accent', async () => {
    const payload = buildExportPayload();
    downloadWordDocument(payload);
    showToast(`Saved ${payload.sourceLabel} to Word.`);
  }));

  actions.appendChild(createButton(SECONDARY_BUTTON_ID, 'Save Text', 'default', async () => {
    const payload = buildExportPayload();
    downloadFile(`${payload.fileBase}.txt`, payload.plainText, 'text/plain;charset=utf-8');
    showToast(`Saved ${payload.sourceLabel} as text.`);
  }));

  actions.appendChild(createButton(TERTIARY_BUTTON_ID, 'Save MD', 'default', async () => {
    const payload = buildExportPayload();
    downloadFile(`${payload.fileBase}.md`, payload.markdownText, 'text/markdown;charset=utf-8');
    showToast(`Saved ${payload.sourceLabel} as Markdown.`);
  }));

  panel.appendChild(actions);
  document.documentElement.appendChild(panel);
  updateToggleButton(collapsed);
}

function createButton(id, label, variant, onClick) {
  const button = document.createElement('button');
  button.id = id;
  button.type = 'button';
  button.className = 'chat-out-button';
  button.textContent = label;
  if (variant === 'accent') {
    button.dataset.variant = 'accent';
  }

  button.addEventListener('click', async event => {
    event.preventDefault();
    event.stopPropagation();

    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Working...';

    try {
      await onClick();
    } catch (error) {
      console.error('Chat Out action failed', error);
      showToast('Could not find enough page text to save.');
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
      updatePanelStatus();
    }
  });

  return button;
}

function updatePanelStatus() {
  const panel = document.getElementById(PANEL_ID);
  if (panel && panel.classList.contains('is-collapsed')) return;

  const status = document.getElementById(STATUS_ID);
  if (!status) return;

  const selection = getSelectedText();
  if (selection) {
    status.textContent = `Using selected text (${selection.length} chars)`;
    return;
  }

  const root = findBestContentRoot();
  if (root) {
    const length = cleanInlineText(root.textContent).length;
    status.textContent = `Using page text (${length} chars detected)`;
    return;
  }

  status.textContent = 'No saveable text found yet';
}

async function togglePanelCollapsed() {
  const panel = document.getElementById(PANEL_ID);
  if (!panel) return;

  const collapsed = !panel.classList.contains('is-collapsed');
  setPanelCollapsed(collapsed);
  await savePanelCollapsedState(collapsed);
  if (!collapsed) updatePanelStatus();
}

function setPanelCollapsed(collapsed) {
  const panel = document.getElementById(PANEL_ID);
  if (!panel) return;

  panel.classList.toggle('is-collapsed', collapsed);
  updateToggleButton(collapsed);
}

function updateToggleButton(collapsed) {
  const toggle = document.getElementById(TOGGLE_BUTTON_ID);
  if (!toggle) return;

  toggle.textContent = collapsed ? 'CO' : 'x';
  toggle.setAttribute('aria-label', collapsed ? 'Expand Chat Out panel' : 'Collapse Chat Out panel');
  toggle.title = collapsed ? 'Open Chat Out' : 'Collapse Chat Out';
}

async function loadPanelCollapsedState() {
  try {
    if (!chrome?.storage?.local) return false;
    const result = await chrome.storage.local.get(PANEL_COLLAPSED_KEY);
    return result[PANEL_COLLAPSED_KEY] === true;
  } catch {
    return false;
  }
}

async function savePanelCollapsedState(collapsed) {
  try {
    if (!chrome?.storage?.local) return;
    await chrome.storage.local.set({ [PANEL_COLLAPSED_KEY]: collapsed });
  } catch {
    // Ignore storage failures and keep the in-memory state.
  }
}

function buildExportPayload() {
  const selectedText = getSelectedText();
  const sourceLabel = selectedText ? 'selected text' : 'page text';
  const title = deriveDocumentTitle();
  const plainTextBody = selectedText || extractPageText();

  if (!plainTextBody || plainTextBody.length < 20) {
    throw new Error('Not enough text to save');
  }

  const plainText = buildPlainTextDocument(title, plainTextBody);
  const markdownText = buildMarkdownDocument(title, plainTextBody);

  return {
    title,
    plainText,
    markdownText,
    fileBase: slugify(title) || 'chat-out-export',
    sourceLabel
  };
}

function getSelectedText() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return '';

  const text = normalizePlainText(cleanInlineText(selection.toString()));
  return text.length >= 20 ? text : '';
}

function extractPageText() {
  const root = findBestContentRoot();
  if (!root) return '';

  const clone = sanitizeClone(root);
  return extractPlainText(clone);
}

function findBestContentRoot() {
  const candidates = new Set();

  document.querySelectorAll(CANDIDATE_SELECTOR).forEach(node => {
    if (isViableCandidate(node)) candidates.add(node);
  });

  document.querySelectorAll('p').forEach(node => {
    const parent = node.parentElement;
    if (isViableCandidate(parent)) candidates.add(parent);
    const grandparent = parent && parent.parentElement;
    if (isViableCandidate(grandparent)) candidates.add(grandparent);
  });

  if (!candidates.size && document.body) {
    candidates.add(document.body);
  }

  let bestNode = null;
  let bestScore = -Infinity;

  candidates.forEach(node => {
    const score = scoreCandidate(node);
    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
    }
  });

  return bestScore > 180 ? bestNode : document.body;
}

function isViableCandidate(node) {
  if (!node || !(node instanceof HTMLElement)) return false;
  if (!node.isConnected) return false;

  const tag = node.tagName.toLowerCase();
  if (['nav', 'header', 'footer', 'aside', 'form'].includes(tag)) return false;
  if (node.closest(`#${PANEL_ID}`)) return false;

  const text = cleanInlineText(node.innerText || node.textContent || '');
  if (text.length < 120) return false;

  const style = window.getComputedStyle(node);
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  return true;
}

function scoreCandidate(node) {
  const text = cleanInlineText(node.innerText || node.textContent || '');
  const textLength = text.length;
  const paragraphCount = node.querySelectorAll('p').length;
  const headingCount = node.querySelectorAll('h1, h2, h3').length;
  const listItemCount = node.querySelectorAll('li').length;
  const linkTextLength = Array.from(node.querySelectorAll('a'))
    .map(link => cleanInlineText(link.textContent).length)
    .reduce((sum, length) => sum + length, 0);
  const linkDensity = textLength ? linkTextLength / textLength : 0;

  let score = textLength;
  score += paragraphCount * 140;
  score += headingCount * 100;
  score += listItemCount * 30;
  score -= Math.round(linkDensity * 700);

  const idAndClass = `${node.id} ${node.className}`.toLowerCase();
  if (/(article|content|main|entry|post|prose|markdown|body|search|wiki)/.test(idAndClass)) {
    score += 220;
  }
  if (/(comment|footer|header|nav|menu|sidebar|cookie|promo|share|related)/.test(idAndClass)) {
    score -= 260;
  }

  const rect = node.getBoundingClientRect();
  if (rect.width < 220 || rect.height < 120) score -= 200;

  return score;
}

function sanitizeClone(node) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll(REMOVE_SELECTOR).forEach(el => el.remove());

  Array.from(clone.querySelectorAll('*')).forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      if (attr.name === 'href' || attr.name === 'src') return;
      if (attr.name === 'alt') return;
      el.removeAttribute(attr.name);
    });
  });

  return clone;
}

function extractPlainText(root) {
  const lines = collectPlainText(Array.from(root.childNodes));
  return normalizePlainText(lines.join('\n'));
}

function collectPlainText(nodes) {
  const lines = [];

  nodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = cleanInlineText(node.textContent);
      if (text) lines.push(text);
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();

    if (tag === 'br' || tag === 'hr') {
      lines.push('');
      return;
    }

    if (/^h[1-6]$/.test(tag) || tag === 'p' || tag === 'blockquote') {
      const text = cleanInlineText(node.textContent);
      if (text) lines.push(text);
      lines.push('');
      return;
    }

    if (tag === 'pre' || tag === 'code') {
      const code = normalizeCodeText(node.textContent);
      if (code) lines.push(...code.split('\n'));
      lines.push('');
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      Array.from(node.children).forEach(item => {
        if (item.tagName && item.tagName.toLowerCase() === 'li') {
          const line = cleanInlineText(item.textContent);
          if (line) lines.push(line);
        }
      });
      lines.push('');
      return;
    }

    if (tag === 'table') {
      Array.from(node.querySelectorAll('tr')).forEach(row => {
        const cells = Array.from(row.children)
          .map(cell => cleanInlineText(cell.textContent))
          .filter(Boolean);
        if (cells.length) lines.push(cells.join(' | '));
      });
      lines.push('');
      return;
    }

    lines.push(...collectPlainText(Array.from(node.childNodes)));
  });

  return lines;
}

function cleanInlineText(text) {
  return collapseWhitespace(text || '')
    .replace(/[`*_#>~]+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\u200b/g, '')
    .trim();
}

function collapseWhitespace(text) {
  return text.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ');
}

function normalizeCodeText(text) {
  return (text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map(line => line.replace(/\t/g, '  ').replace(/\s+$/g, ''))
    .join('\n')
    .trim();
}

function normalizePlainText(text) {
  return (text || '')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function deriveDocumentTitle() {
  const heading = document.querySelector('main h1, article h1, h1');
  if (heading && cleanInlineText(heading.textContent)) {
    return truncateTitle(cleanInlineText(heading.textContent));
  }

  const title = document.title || 'Chat Out Export';
  return truncateTitle(cleanTitleSuffix(title));
}

function cleanTitleSuffix(title) {
  return title
    .replace(/\s*[|\-:]\s*[^|\-:]{0,40}$/g, '')
    .trim();
}

function truncateTitle(value) {
  return value.length > 72 ? `${value.slice(0, 69)}...` : value;
}

function buildPlainTextDocument(title, body) {
  const normalizedTitle = normalizeForComparison(title);
  const normalizedBody = normalizeForComparison(body);

  if (normalizedBody.startsWith(normalizedTitle)) {
    return body;
  }

  return `${title}\n\n${body}`.trim();
}

function buildMarkdownDocument(title, body) {
  const escapedTitle = escapeMarkdownText(title);
  const normalizedTitle = normalizeForComparison(title);
  const normalizedBody = normalizeForComparison(body);

  if (!normalizedBody.startsWith(normalizedTitle)) {
    return `# ${escapedTitle}\n\n${body}`.trim();
  }

  const lines = body.split('\n');
  const firstTextLineIndex = lines.findIndex(line => line.trim());
  if (firstTextLineIndex === -1) {
    return `# ${escapedTitle}`;
  }

  lines[firstTextLineIndex] = `# ${escapeMarkdownText(lines[firstTextLineIndex].trim())}`;
  return lines.join('\n').trim();
}

function normalizeForComparison(text) {
  return (text || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function downloadWordDocument(payload) {
  const htmlDocument = buildWordHtml(payload.title, payload.plainText);
  downloadFile(`${payload.fileBase}.doc`, htmlDocument, 'application/msword;charset=utf-8');
}

function buildWordHtml(title, plainText) {
  const bodyHtml = plainText
    .split('\n')
    .map(line => (line ? `<p>${escapeHtml(line)}</p>` : '<p>&nbsp;</p>'))
    .join('\n');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    body {
      font-family: Calibri, Arial, sans-serif;
      color: #111827;
      margin: 32px;
      line-height: 1.6;
      font-size: 11pt;
    }
    p {
      margin: 0 0 10px;
    }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeMarkdownText(value) {
  return String(value || '').replace(/([\\`*_{}[\]()#+.!-])/g, '\\$1');
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showToast(message) {
  let toast = document.getElementById(TOAST_ID);
  if (!toast) {
    toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.className = 'chat-out-toast';
    document.documentElement.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1800);
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function debounce(fn, waitMs) {
  let timeoutId = null;
  return () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(), waitMs);
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}

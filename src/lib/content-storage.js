import { base44 } from '@/api/base44Client';

// Entity string fields have a platform-enforced max size. Blog article HTML
// (especially with embedded images) can exceed it, so large content is
// offloaded to an uploaded .html file and the returned URL is stored in the
// field instead. Small content stays inline to keep rendering cheap.

const OFFLOAD_THRESHOLD = 20000; // 20 KB
const OFFLOAD_EXT = '.html';

// The entity field size limit is enforced by the platform and cannot be
// raised, so content on these entities is offloaded once it passes the
// threshold.
export const OFFLOAD_ENTITIES = ['BlogPost', 'NewsArticle', 'SiteContent'];

export function canOffload(entityType) {
  return OFFLOAD_ENTITIES.includes(entityType);
}

export function isOffloadedContent(value) {
  return typeof value === 'string' && value.startsWith('http') && value.endsWith(OFFLOAD_EXT);
}

/**
 * Resolves a stored content value back to its HTML for editing or rendering.
 * Inline HTML/Markdown passes through; an offloaded file URL is fetched.
 */
export async function loadContent(value) {
  if (!value) return '';
  if (isOffloadedContent(value)) {
    const res = await fetch(value);
    return await res.text();
  }
  return value;
}

/**
 * Returns a storage-safe value for the content field: the HTML inline when
 * small, or an uploaded file URL when it exceeds the field size limit.
 */
export async function saveContent(html) {
  if (!html || html.length <= OFFLOAD_THRESHOLD) return html;
  const blob = new Blob([html], { type: 'text/html' });
  const file = new File([blob], `content-${Date.now()}.html`, { type: 'text/html' });
  const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
  if (!file_url) throw new Error('Content storage did not return a file URL.');
  return file_url;
}
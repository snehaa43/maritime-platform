export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface EmailTemplateDefinition<TPayload> {
  id: string;
  render(payload: TPayload): RenderedEmailTemplate;
}

/**
 * Escapes HTML special characters in interpolated template strings.
 */
export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

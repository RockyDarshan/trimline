import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { IntakeBox } from '@/components/IntakeBox';
import { LineEditor } from '@/components/LineEditor';
import { HERO_HEADLINE, HERO_SUB, INTAKE_PRIVACY_NOTICE, PRIMARY_CTA } from '@/data/copy';
import { EXAMPLE_LINES, emptyFormLine } from '@/lib/form-state';

const words = (s: string) => s.trim().split(/\s+/).length;
const noop = () => undefined;

function render(line = emptyFormLine('t1'), errors = {}) {
  return renderToStaticMarkup(createElement(LineEditor, { line, index: 0, errors, canRemove: true, onChange: noop, onRemove: noop }));
}

describe('accessibility of the form', () => {
  it('gives every input and select a label that points at it', () => {
    const markup = render();
    const controls = [...markup.matchAll(/<(?:input|select)\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    expect(controls.length).toBeGreaterThanOrEqual(9);
    for (const id of controls) expect(markup).toContain(`for="${id}"`);
  });

  it('links error text to its field and marks it invalid', () => {
    const markup = render(emptyFormLine('t1'), { requestsPerMonth: 'Enter requests per month as a whole number.' });
    expect(markup).toMatch(/aria-invalid="true"/);
    expect(markup).toContain('id="t1-requests-err"');
    expect(markup).toMatch(/aria-describedby="[^"]*t1-requests-err/);
  });

  it('marks estimated values so they can be checked', () => {
    const line = { ...EXAMPLE_LINES[0]!, id: 't2', sources: { avgInputTokens: 'inferred' as const } };
    expect(render(line)).toContain('Estimated, please check');
    expect(render({ ...line, sources: {} })).not.toContain('Estimated, please check');
  });

  it('shows the AI privacy notice and a character counter next to the intake box', () => {
    const markup = renderToStaticMarkup(createElement(IntakeBox, { onResult: noop }));
    expect(markup).toContain('Gemini API (free tier)');
    expect(markup).toContain('manual form sends nothing to an AI');
    expect(markup).toContain('0 / 1000');
    expect(markup).toContain('for="intake-text"');
  });
});

describe('copy limits from the brief', () => {
  it('keeps the headline to 10 words and the subheadline to 25', () => {
    expect(words(HERO_HEADLINE)).toBeLessThanOrEqual(10);
    expect(words(HERO_SUB)).toBeLessThanOrEqual(25);
    expect(PRIMARY_CTA.length).toBeGreaterThan(0);
  });
  it('tells visitors the AI text goes to Google and that the manual form does not', () => {
    expect(INTAKE_PRIVACY_NOTICE).toMatch(/Google/);
    expect(INTAKE_PRIVACY_NOTICE).toMatch(/manual form sends nothing/i);
  });
});

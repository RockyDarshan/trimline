/** Share links built from the report address. Plain anchors, so they work without JavaScript. */
export function shareLinks(reportUrl: string, text: string) {
  const u = encodeURIComponent(reportUrl);
  return {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${u}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  };
}

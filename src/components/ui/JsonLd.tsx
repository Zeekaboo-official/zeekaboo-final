// Structured data for search engines. "<" is escaped so the JSON can never end the script element early.
export function JsonLd({ data, nonce }: { data?: Record<string, unknown>[]; nonce?: string }) {
  if (!data || !data.length) return null;
  return <>{data.map((d, i) => (
    <script key={i} type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
  ))}</>;
}

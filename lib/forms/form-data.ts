/**
 * Reading a `FormData` field the way a schema expects it.
 *
 * `FormData.get()` returns `null` for a field that is not in the submission — and
 * a field is absent whenever its control was not rendered, or was an unchecked
 * checkbox. Zod's `.optional()` accepts `undefined`, not `null`, so passing the
 * raw value makes an absent optional field look invalid.
 *
 * That is exactly how the booking form failed: it has no `microCircuitId` control,
 * so every submission carried `null` and was rejected before it reached the
 * database. `formText` normalises absent to `undefined` and leaves an empty string
 * as an empty string, which the schemas handle explicitly.
 */
export function formText(data: FormData, key: string): string | undefined {
  const value = data.get(key);
  return typeof value === "string" ? value : undefined;
}

/** A field that must be present; an absent field becomes an empty string. */
export function formTextOrEmpty(data: FormData, key: string): string {
  return formText(data, key) ?? "";
}

/** A checkbox: present when checked, absent otherwise. */
export function formChecked(data: FormData, key: string): boolean {
  const value = data.get(key);
  return value === "on" || value === "true";
}

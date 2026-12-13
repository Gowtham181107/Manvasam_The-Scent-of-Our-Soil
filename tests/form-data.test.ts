import assert from "node:assert/strict";
import test from "node:test";

import { formChecked, formText, formTextOrEmpty } from "../lib/forms/form-data";
import { bookingRequestSchema } from "../features/bookings/schemas";

/**
 * Regression cover for the defect that blocked the first real booking attempt:
 * the form has no `microCircuitId` control, so `FormData.get` returned `null`, and
 * the schema's `.optional()` rejected it — before the request ever reached the
 * database.
 */

function bookingFormData(overrides: Record<string, string> = {}): FormData {
  // Exactly the controls the booking form renders. Note the absence of
  // microCircuitId: there is no such input.
  const data = new FormData();
  data.set("villageId", "3f1c2b4a-0000-4000-8000-000000000001");
  data.set("idempotencyKey", "bk-form-r0new");
  data.set("arrivalDate", "2026-12-20");
  data.set("departureDate", "2026-12-22");
  data.set("visitorCount", "2");
  data.set("preferredLanguage", "en");
  data.set("accommodationId", "");
  data.set("dietaryNotes", "");
  data.set("specialRequests", "");
  for (const [key, value] of Object.entries(overrides)) data.set(key, value);
  return data;
}

test("formText turns an absent field into undefined, not null", () => {
  const data = new FormData();
  assert.equal(data.get("microCircuitId"), null, "FormData itself returns null");
  assert.equal(formText(data, "microCircuitId"), undefined);
});

test("formText preserves an empty string and a real value", () => {
  const data = new FormData();
  data.set("empty", "");
  data.set("value", "ta");
  assert.equal(formText(data, "empty"), "");
  assert.equal(formText(data, "value"), "ta");
});

test("formTextOrEmpty and formChecked behave for their cases", () => {
  const data = new FormData();
  assert.equal(formTextOrEmpty(data, "missing"), "");
  assert.equal(formChecked(data, "flag"), false);
  data.set("flag", "on");
  assert.equal(formChecked(data, "flag"), true);
});

test("the raw null really does fail the schema — this is why the helper exists", () => {
  const data = bookingFormData();
  const raw = bookingRequestSchema.safeParse({
    villageId: data.get("villageId"),
    farmerId: data.get("farmerId"),
    accommodationId: data.get("accommodationId"),
    microCircuitId: data.get("microCircuitId"),
    arrivalDate: data.get("arrivalDate"),
    departureDate: data.get("departureDate"),
    visitorCount: data.get("visitorCount"),
    preferredLanguage: "en",
    idempotencyKey: data.get("idempotencyKey"),
  });

  assert.equal(raw.success, false, "a null optional field must not validate");
  if (!raw.success) {
    assert.ok(
      raw.error.issues.some((issue) => issue.path.join(".") === "microCircuitId"),
      "the failure should name microCircuitId"
    );
  }
});

test("a real booking submission now validates end to end", () => {
  const data = bookingFormData();

  const parsed = bookingRequestSchema.safeParse({
    villageId: formText(data, "villageId"),
    farmerId: formText(data, "farmerId"),
    accommodationId: formText(data, "accommodationId"),
    microCircuitId: formText(data, "microCircuitId"),
    arrivalDate: formText(data, "arrivalDate"),
    departureDate: formText(data, "departureDate"),
    visitorCount: formText(data, "visitorCount"),
    preferredLanguage: formText(data, "preferredLanguage") ?? "en",
    languageAssistanceRequired: formText(data, "languageAssistanceRequired"),
    dietaryNotes: formText(data, "dietaryNotes"),
    specialRequests: formText(data, "specialRequests"),
    idempotencyKey: formText(data, "idempotencyKey"),
  });

  assert.equal(
    parsed.success,
    true,
    parsed.success ? "" : JSON.stringify(parsed.error.issues)
  );
  if (parsed.success) {
    assert.equal(parsed.data.visitorCount, 2);
    assert.equal(parsed.data.microCircuitId, undefined);
    assert.equal(parsed.data.idempotencyKey, "bk-form-r0new");
  }
});

test("a village with no custodians still validates, because the select is absent", () => {
  // Sitheri Hills and Raghunathapuram have no farmer profile yet, so the form does
  // not render the host select at all.
  const data = bookingFormData();
  const parsed = bookingRequestSchema.safeParse({
    villageId: formText(data, "villageId"),
    farmerId: formText(data, "farmerId"),
    accommodationId: formText(data, "accommodationId"),
    microCircuitId: formText(data, "microCircuitId"),
    arrivalDate: formText(data, "arrivalDate"),
    departureDate: formText(data, "departureDate"),
    visitorCount: formText(data, "visitorCount"),
    preferredLanguage: formText(data, "preferredLanguage") ?? "en",
    idempotencyKey: formText(data, "idempotencyKey"),
  });

  assert.equal(parsed.success, true);
});

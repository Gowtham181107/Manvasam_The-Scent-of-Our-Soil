# MANVASAM — Pilot field verification checklist

For MANVASAM field administrators and Mitras working with the three pilot
villages: **Kalrayan Hills**, **Sitheri Hills**, **Raghunathapuram**.

This is a working document. Nothing in it is a record of a completed visit, and
nothing in it may be filled in on someone's behalf. Every line marked **record**
is something a named person observed and can defend later.

---

## 0. Before the visit

- [ ] Confirm the purpose of the visit with the village contact, in Tamil, at least
      a week ahead.
- [ ] Agree who will be present: the farming family, any knowledge custodian, the
      Mitra, and whether the panchayat or a community group wants to attend.
- [ ] Carry printed copies of the consent sheet in Tamil, and this checklist.
- [ ] Agree photography in advance. If anyone is unsure, the default is no
      photographs.
- [ ] Do not promise a price, a visitor number, or a date for going live. Those are
      decided with the family and recorded afterwards.

**Record:** date, village, people present (roles only — no phone numbers or ID
numbers in the repository or the platform), and who is the responsible
administrator for this visit.

---

## 1. Village readiness

- [ ] Walk the settlement and the farm approach with a resident.
- [ ] Confirm the village's own name and its spelling in Tamil.
- [ ] Confirm the district and block. Note any boundary the community does not want
      published.
- [ ] Ask which places are **not** open to visitors: groves, shrines, burial
      grounds, private yards, water sources.
- [ ] Ask what the village wants visitors to understand about it — in their words,
      not ours.
- [ ] Confirm whether the village agrees to appear on the platform at all. A "not
      yet" is a valid outcome and is recorded as such.

**Record:** the village's own description (attributed), the places excluded from
tourism, and the consent position.

---

## 2. Visitor capacity

Capacity is the number of visitors the village is willing to host **on one day**,
across all hosts. It is not a target and not a marketing number.

- [ ] Ask the family and the community what number they are comfortable with on a
      normal day, and on a festival or harvest day.
- [ ] Ask what the constraint is: water, toilets, paths, the host's time, the
      fields, or the temple.
- [ ] Agree a number. Write down the reason in their terms.
- [ ] Agree who can raise or lower it later, and how that decision reaches
      MANVASAM.

**Record in the platform:** `/admin` → the village → *Daily visitor capacity* →
enter the number and the reason, then save. The change is audited with your name
and the reason. Do not enter a number the community has not agreed to; leave it
empty and the platform will refuse to confirm any booking for that village.

- [ ] Re-read the number back to the people who agreed it.

---

## 3. Farmer and host onboarding

For each family willing to host:

- [ ] Confirm the farm name they want shown publicly (or that they prefer to stay
      unnamed).
- [ ] Record the agricultural speciality in their words.
- [ ] Confirm the languages actually spoken with visitors.
- [ ] Agree the maximum visitors per session — usually smaller than the village
      daily figure.
- [ ] Agree which days are unavailable: sowing, harvest, festivals, family events.
- [ ] Confirm photography rules: allowed, not allowed, or only with permission.
- [ ] Confirm the price, or record that the price is still pending. A pending price
      is a legitimate state; an invented one is not.
- [ ] Explain in plain language what the family can refuse, and that refusing costs
      them nothing.
- [ ] Confirm the family understands they can withdraw at any time, and how.

**Record:** each of the above against the farmer profile, then verification state
`under_review`, not `verified`, until the profile is complete and re-checked.

---

## 4. Experience verification

For each experience proposed for the village:

- [ ] Watch or walk through it once, with the person who will lead it.
- [ ] Confirm what a visitor actually does, for how long, and in what season.
- [ ] Confirm the participant limit and whether children can take part.
- [ ] Confirm whether it needs a Mitra for language support.
- [ ] Confirm the price with the host, or mark it pending.
- [ ] Confirm photography and recording permission separately from participation.
- [ ] Check that nothing in the experience exposes sacred or restricted knowledge.

**Record:** verification `verified` only when all of the above are answered and the
host has seen the description that will be published. Otherwise `under_review`
with a note saying what is missing.

---

## 5. Knowledge and consent

Knowledge is published only at the level the custodian chooses. This is the part of
the platform most likely to cause harm if rushed.

- [ ] Explain the four levels in plain Tamil: public, attributed public, restricted,
      sacred/excluded.
- [ ] Ask, for each practice, which level the custodian chooses. Do not suggest the
      more open level.
- [ ] Read the consent sheet aloud. Let the custodian read it themselves if they
      prefer.
- [ ] Record the consent agreement in the platform **before** any entry is created.
      The database will refuse a public entry without one, and that refusal is the
      point.
- [ ] Confirm whether the custodian's name may be shown, or whether the entry should
      be unattributed.
- [ ] Explain withdrawal: one request, and the entry disappears from the public site.
- [ ] Never record sacred knowledge, even as a note, even "for later".

**Record:** consent agreement, permission level, attribution choice, and the date
the custodian can expect a follow-up.

---

## 6. Evidence collection

Keep evidence minimal and non-personal:

- [ ] Photographs only where permission was given, and never of identity documents,
      children, or private interiors without explicit consent.
- [ ] No phone numbers, Aadhaar numbers, bank details or GPS coordinates of private
      land in the repository or the platform.
- [ ] A signed consent sheet stays with the MANVASAM field file, not in git.
- [ ] For each verification decision, a one-line note of what you saw: "walked the
      upper field with the host, 40 minutes, millet and pulses, no photographs".

---

## 7. After the visit

- [ ] Enter capacity and verification states the same day, while the conversation
      is fresh.
- [ ] Send the village a short Tamil summary of what was recorded.
- [ ] Flag anything that needs a second visit rather than marking it verified.
- [ ] Tell the Mitra what changed, so the field brief they see matches reality.

---

## 8. When to stop

Stop and escalate rather than proceed if:

- the community is divided about participating;
- anyone is being pressured to agree;
- a price or a capacity figure is being set by someone outside the family;
- a custodian wants sacred knowledge published;
- you are asked to record something you did not personally observe.

A village that stays `pending_verification` is a correct outcome. A village marked
verified without a real visit is a failure of the platform's whole purpose.

const line = (it) =>
  Math.max(
    0,
    Number(it.quantity || 0) * Number(it.price || 0) - Number(it.discount || 0),
  );

const r2 = (n) => Math.round(n * 100) / 100;

export const peopleOf = (it, assignments = {}) => {
  if (assignments[it.id] !== undefined) return assignments[it.id] || [];

  if (Array.isArray(it.assigned_person_ids) && it.assigned_person_ids.length)
    return it.assigned_person_ids;

  return it.assigned_person_id ? [it.assigned_person_id] : [];
};

export function splitReceipt(items, participantIds, assignments = {}) {
  const out = Object.fromEntries(participantIds.map((id) => [id, 0]));

  if (!participantIds.length) return out;

  for (const it of items) {
    const who = peopleOf(it, assignments).filter((p) => p in out);
    const targets = who.length ? who : participantIds;
    const amt = line(it);
    targets.forEach((id) => {
      out[id] += amt / targets.length;
    });
  }

  Object.keys(out).forEach((k) => {
    out[k] = r2(out[k]);
  });

  return out;
}

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

export const lineTotal = line;

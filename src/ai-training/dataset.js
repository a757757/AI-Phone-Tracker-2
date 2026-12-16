
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

export function validateImages(files) {
  const results = {
    valid: [],
    rejected: []
  };

  for (const file of Array.from(files || [])) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      results.rejected.push({
        name: file.name,
        reason: "Unsupported image format"
      });
      continue;
    }

    if (file.size > 10 * 1024 * 1024) {
      results.rejected.push({
        name: file.name,
        reason: "Image exceeds 10 MB"
      });
      continue;
    }

    results.valid.push(file);
  }

  return results;
}

export function createDatasetEntry(file, label = null) {
  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    type: file.type,
    label,
    status: "unlabelled",
    createdAt: new Date().toISOString()
  };
}

export function organiseDataset(entries) {
  return {
    phones: entries.filter(
      item => item.label === "phone"
    ),
    calculators: entries.filter(
      item => item.label === "calculator"
    ),
    unlabelled: entries.filter(
      item => !item.label
    )
  };
}

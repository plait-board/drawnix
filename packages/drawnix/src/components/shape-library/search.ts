function normalize(value: string) {
  // Vietnamese đ does not decompose into d and a combining mark.
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export function createShapeMatcher(query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return (...fields: string[]) => {
    if (!terms.length) return true;
    const text = normalize(fields.join(' '));
    return terms.every((term) => text.includes(term));
  };
}

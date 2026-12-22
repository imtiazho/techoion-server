// Rules compare attributes across selected component types.
export function evaluateCompatibility(parts, rules) {
  const byType = new Map(parts.map(part => [part.componentType, part]));
  return rules.flatMap(rule => {
    const left = byType.get(rule.leftType)?.specifications?.[rule.leftKey];
    const right = byType.get(rule.rightType)?.specifications?.[rule.rightKey];
    if (!left || !right) return [];
    return String(left).toLowerCase() === String(right).toLowerCase()
      ? [] : [{ message: rule.label, left, right }];
  });
}

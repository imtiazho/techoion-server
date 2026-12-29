// Rules compare attributes across selected component types.
export function evaluateCompatibility(parts, rules) {
  const byType = new Map(parts.map(part => [part.componentType, part]));
  return rules.flatMap(rule => {
    const left = byType.get(rule.leftType)?.specifications?.[rule.leftKey];
    const right = byType.get(rule.rightType)?.specifications?.[rule.rightKey];
    if (!left || !right) return [];
    const leftValue = String(left).trim().toLowerCase();
    const rightValue = String(right).trim().toLowerCase();
    const leftOptions = leftValue.split(/[,;/]/).map(value => value.trim());
    const compatible = leftValue === rightValue || leftOptions.includes(rightValue) || rightValue.split(/[,;/]/).map(value => value.trim()).includes(leftValue);
    return compatible
      ? [] : [{ message: rule.label, left, right }];
  });
}

function cleanupDeletedPresetRefs(settings, deletedPresetId) {
  const current = settings || {};
  const rules = Array.isArray(current.appRules) ? current.appRules : [];
  const nextRules = rules.filter(r => r && r.presetId !== deletedPresetId);
  const removedRulesCount = rules.length - nextRules.length;
  const clearedDefault = Boolean(deletedPresetId && current.defaultPresetId === deletedPresetId);
  const changed = removedRulesCount > 0 || clearedDefault;

  const nextPartial = {};
  if (removedRulesCount > 0) nextPartial.appRules = nextRules;
  if (clearedDefault) nextPartial.defaultPresetId = '';

  return {
    changed,
    removedRulesCount,
    clearedDefault,
    nextPartial,
  };
}

module.exports = { cleanupDeletedPresetRefs };

// Los tokens emitidos antes de existir `tokenVersion` no traen el claim y se
// consideran versión 0. Cualquier valor ausente o inválido también es 0.
const normalizeTokenVersion = (value) =>
  Number.isInteger(value) && value >= 0 ? value : 0;

module.exports = { normalizeTokenVersion };

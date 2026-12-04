// Helpers de autorización.
// La identidad del usuario autenticado siempre proviene del token (req.user).
// Nunca se debe confiar en ids de autor enviados por el cliente.

const getAuthorId = (resource) => {
  if (!resource) return null;
  const author = resource.autor?._id ?? resource.autor;
  return author ?? null;
};

const isOwner = (resource, userId) => {
  const authorId = getAuthorId(resource);
  if (authorId == null || userId == null) return false;
  return String(authorId) === String(userId);
};

module.exports = { getAuthorId, isOwner };

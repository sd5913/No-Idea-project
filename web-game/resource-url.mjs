export function versionedResource(version, path) {
  if (!version || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const fragmentAt = path.indexOf('#');
  const fragment = fragmentAt < 0 ? '' : path.slice(fragmentAt);
  const target = fragmentAt < 0 ? path : path.slice(0, fragmentAt);
  const queryAt = target.indexOf('?');
  const pathname = queryAt < 0 ? target : target.slice(0, queryAt);
  const params = new URLSearchParams(queryAt < 0 ? '' : target.slice(queryAt + 1));
  params.set('v', version);
  return pathname + '?' + params + fragment;
}

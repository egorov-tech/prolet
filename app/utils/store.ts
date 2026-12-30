/** Хранилище демо: несколько вкладок делят данные, но не роль. Без Vue, чтобы проверять тестом. */
export interface Box { getItem(key: string): string | null; setItem(key: string, value: string): void }

export function createStore<S>(box: () => Box, key: string, seed: () => S, valid: (state: S | undefined) => boolean) {
  let seen: string | null = null
  const read = () => { try { return box().getItem(key) } catch { return null } }
  return {
    load(): S {
      seen = read()
      try {
        const saved = JSON.parse(seen ?? 'null') as { state?: S } | null
        if (valid(saved?.state)) return saved!.state!
      }
      catch { /* повреждённое сохранение: начинаем с исходных данных */ }
      return seed()
    },
    /** Другая вкладка записала изменения, которых эта ещё не видела. */
    stale: () => read() !== seen,
    save(state: S) {
      const raw = JSON.stringify({ state })
      try { box().setItem(key, raw); seen = raw } catch { /* хранилище закрыто: работаем до перезагрузки */ }
    },
  }
}

/** Роль у каждой вкладки своя. Новая вкладка начинает с последней выбранной. */
export function loadRole<R extends string>(key: string, legacyKey: string, roles: Record<R, string>, first: R): R {
  const known = (r: unknown): r is R => typeof r === 'string' && Object.hasOwn(roles, r)
  try {
    const own = sessionStorage.getItem(key) ?? localStorage.getItem(key)
    if (known(own)) return own
    const old = JSON.parse(localStorage.getItem(legacyKey) ?? 'null')?.role
    if (known(old)) return old
  }
  catch { /* хранилище закрыто или повреждено */ }
  return first
}
export function saveRole(key: string, role: string) {
  try { sessionStorage.setItem(key, role); localStorage.setItem(key, role) } catch { /* хранилище закрыто */ }
}

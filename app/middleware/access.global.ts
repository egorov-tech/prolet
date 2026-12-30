import { canOpen } from '~/utils/access'

/** Закрытый раздел не открывается и по прямой ссылке. */
export default defineNuxtRouteMiddleware((to) => {
  const { role, say } = useErp()
  if (canOpen(role.value, to.path)) return
  say(`Раздел закрыт для роли «${ROLES[role.value]}»`, true)
  return navigateTo('/')
})

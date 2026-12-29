export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  ssr: false,
  css: ['~/assets/main.css'],
  app: {
    baseURL: process.env.BASE_URL || '/',
    head: {
      title: 'Пролёт: ERP для завода металлоконструкций, демо',
      htmlAttrs: { lang: 'ru' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Демо ERP для производства: QR-бирки, операции цеха, контроль качества, склад, счета, отгрузка и акты. Данные вымышлены.' },
        { name: 'theme-color', content: '#EDF3F2' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: (process.env.BASE_URL || '/') + 'icon.svg' }],
    },
  },
  nitro: { prerender: { crawlLinks: false, routes: ['/', '/production', '/item', '/quality', '/journal', '/supply', '/stock', '/shipments', '/finance', '/reports'] } },
  typescript: { strict: true, tsConfig: { compilerOptions: { allowImportingTsExtensions: true, noEmit: true } } },
})

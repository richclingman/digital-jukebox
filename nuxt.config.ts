// https://nuxt.com/docs/api/configuration/nuxt-config
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

function copyCatalogToPublic() {
    const destination = resolve('public/data');
    mkdirSync(destination, { recursive: true });
    copyFileSync(resolve('static/data/songList.json'), resolve(destination, 'songList.json'));
    copyFileSync(resolve('static/data/unavailableYoutubeIds.json'), resolve(destination, 'unavailableYoutubeIds.json'));
}

copyCatalogToPublic();

export default defineNuxtConfig({
    hooks: {
        'build:before': copyCatalogToPublic,
        'nitro:build:before': copyCatalogToPublic,
    },

    modules: [
        // '@vite-pwa/nuxt',
        '@vueuse/nuxt',
        '@nuxt/content',
        "@nuxt/scripts"],

    // pwa: {
    //     manifest: {
    //         name: 'K0OZK, Rich Clingman',
    //         short_name: "K0OZK",
    //         description: "K0OZK in Ozark, Missouri, USA",
    //
    //         id: "/", // starting url
    //         icons: [
    //             {
    //                 src: "/icons/icon.svg",
    //                 sizes: "any",
    //             },
    //             {
    //                 src: "/icons/icon_192x192.png",
    //                 sizes: "192x192",
    //                 type: "image/png",
    //             },
    //         ]
    //     },
    //     workbox: {
    //         navigateFallback: '/',
    //     },
    //     devOptions: {
    //         enabled: true,
    //         type: "module",
    //     }
    // },
    devtools: { enabled: process.env.NODE_ENV === 'development' },

    runtimeConfig: {
        public: {
            stubYoutubePlayer: process.env.NUXT_PUBLIC_STUB_YOUTUBE_PLAYER === '1',
        },
    },

    // Keep static generate output stable locally and on Netlify.
    // Netlify's Nitro preset otherwise writes `nuxt generate` to `dist/`.
    nitro: {
        output: {
            dir: '.output',
            publicDir: '.output/public',
        },
        prerender: {
            crawlLinks: true,
            routes: ['/', '/about'],
            ignore: ['/jukebox', '/jukebox/'],
        },
    },

    // @ts-ignore
    css: [
        "@/assets/style/main.sass",
    ],

    postcss: {
        plugins: {
            tailwindcss: {},
            autoprefixer: {},
        },
    },

    vite: {
        css: {
            preprocessorOptions: {
                sass: {
                    // allows $primary, etc., to be used in any style/vue<style>
                    additionalData: '@use "@/assets/style/_colors.sass" as *\n'
                }
            }
        }
    },

    app: {
        head: {
            title: 'Digital Jukebox',
            meta: [
                {
                    name: 'viewport',
                    content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
                },
            ],
        },
    },

    routeRules: {
        '/jukebox': { redirect: { to: '/', statusCode: 301 } },
        '/jukebox/': { redirect: { to: '/', statusCode: 301 } },
    },

    compatibilityDate: "2024-07-19",
})

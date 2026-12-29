# Enola Data — Public Portfolio

Official portfolio hosted at [ptevsoh-alt.github.io/Enola-data-Portfolio](https://ptevsoh-alt.github.io/Enola-data-Portfolio/).

## Entry Points

- [Portfolio home (中文)](https://ptevsoh-alt.github.io/Enola-data-Portfolio/)
- [Integrated campaigns](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/imc)
- [M3 product marketing](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/pmm)
- [Brand communications](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/brand)
- [Social and community](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/social)
- [Exhibition production](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/expo)
- [Creative team and creators](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/team)
- [Team results](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/data)
- [Gallery](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/work)

## Analytics

- Baidu Tongji SPA route tracking uses `UrlChangeTracker` for hash/history route changes on the production Chinese portfolio root. Do not enable Baidu's separate SPA auto-tracking switch simultaneously, or page views may be duplicated.

## Deployment

Pushes to `main` run [`.github/workflows/deploy-preview.yml`](.github/workflows/deploy-preview.yml), which checks out the pinned release commit via a read-only deploy key (`secrets.ENOLA_DATA_DEPLOY_KEY`), runs `npm ci && npm test`, validates desktop (1440px) and mobile (390px) layouts in Chrome, runs `scripts/verify-public-root-release.cjs`, and deploys the `dist/` output to GitHub Pages.

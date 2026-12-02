# Enola Data — Public Portfolio

Official portfolio hosted at [ptevsoh-alt.github.io/Enola-data-Portfolio](https://ptevsoh-alt.github.io/Enola-data-Portfolio/).

## Entry Points

- [Portfolio home (中文)](https://ptevsoh-alt.github.io/Enola-data-Portfolio/)
- [Portfolio home (English)](https://ptevsoh-alt.github.io/Enola-data-Portfolio/en/)
- [Social Growth & Team Management](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/social/social-data-decisions)
- [Brand Positioning & PMM — M3](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/gtm/gtm-positioning-decision)
- [Campaign Strategy & Cross-Channel Execution](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/gtm/campaign-architecture)
- [Brand PR & Partnerships](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/brand/pr-project)
- [Brand / Video / Paid-Creative / Lifecycle Projects](https://ptevsoh-alt.github.io/Enola-data-Portfolio/#/case/creative/video-projects)
- [Recruiter Reading View](https://ptevsoh-alt.github.io/Enola-data-Portfolio/review/)

## Analytics

- Baidu Tongji SPA route tracking uses `UrlChangeTracker` for hash/history route changes on the production Chinese portfolio root. Do not enable Baidu's separate SPA auto-tracking switch simultaneously, or page views may be duplicated.

## Deployment

Pushes to `main` run [`.github/workflows/deploy-preview.yml`](.github/workflows/deploy-preview.yml), which checks out the pinned release commit via a read-only deploy key (`secrets.ENOLA_DATA_DEPLOY_KEY`), runs `npm ci && npm test`, validates desktop (1440px) and mobile (390px) layouts in Chrome, runs `scripts/verify-public-root-release.cjs`, and deploys the `site/` output to GitHub Pages.

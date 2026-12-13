# Browser journeys

Use the existing production preview at `http://127.0.0.1:3483`. The Playwright configuration reuses it. Run the landing, animation, portfolio and appearance checks with:

```sh
npm ci
npx playwright install chromium webkit
npm run test:journeys -- journeys/landing.spec.ts journeys/animation.spec.ts journeys/portfolio.spec.ts journeys/theme.spec.ts --workers=1
```

The test API stays on stable **Playwright 1.65.2**. Its bundled Firefox revision 1572 can crash when accessibility scans and role locators read ARIA label references in different script contexts. The upstream reproduction and browser fix are tracked in [Playwright issue 43967](https://github.com/microsoft/playwright/issues/43967) and [Firefox revision 1575](https://github.com/microsoft/playwright/pull/43982).

The exact `@playwright/browser-firefox` development dependency supplies an official fixed Firefox binary. Its approved install script downloads that browser during `npm ci`; the configuration resolves its executable through the package's own Playwright core. Chromium and WebKit keep the stable runner's browser versions. When a stable test release includes the Firefox fix, remove the browser-only dependency and executable override together, then rerun the journeys. All role locators and axe checks remain enabled. If installation scripts were deliberately disabled, run `npm rebuild @playwright/browser-firefox` before testing.

The landing journeys follow the house film: the opening picture, the board captions and the moment the main switch lights the page, each project over its own camera stop, the sharp still that replaces the film at rest, and a single smooth move after a flick. They also check the page without the film, for reduced motion, data saving, blocked media and no JavaScript.

The animation matrix covers seven viewport sizes, including 622×678, both themes, live motion preferences, rotation, enlarged text, forced colours, and the switchboard opening, moving in and reversing. The reduced-motion checks also confirm that the full project images fit the window. These checks emulate browser and viewport behaviour.

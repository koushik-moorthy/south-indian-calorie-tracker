# Unauthenticated `/` performance experiment

This report records the targeted experiment from commit `c494982`:

- render the sign-in form while the browser session check is pending; and
- move the authenticated application UI into one dynamically loaded client
  chunk (`AuthenticatedApp`) so it is not requested by the sign-in journey.

## Environment and method

- macOS, Node `v24.7.0`, Next.js `16.2.6`, Lighthouse `13.4.1`, Chrome `151`.
- Production build served by `next start -- -p 4173` on a free localhost port.
- Lighthouse performance-only runs, mobile emulation (360 × 640 CSS px, DPR 2),
  using the exact command below. Lighthouse's `--preset=perf` defaults were
  left unchanged so the run is comparable with the supplied baseline.
- The isolated benchmark build used `NEXT_PUBLIC_SUPABASE_URL=http://localhost:4173`
  and a non-secret placeholder publishable key. This lets the unauthenticated
  client initialize without a missing-environment exception; no user session
  or application data is present.

```bash
npm ci
NEXT_PUBLIC_SUPABASE_URL=http://localhost:4173 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_perf_experiment \
npm run build
NEXT_PUBLIC_SUPABASE_URL=http://localhost:4173 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_perf_experiment \
npm start -- -p 4173
npx --yes lighthouse http://127.0.0.1:4173/ --preset=perf \
  --form-factor=mobile --screenEmulation.mobile \
  --screenEmulation.width=360 --screenEmulation.height=640 \
  --screenEmulation.deviceScaleFactor=2 --only-categories=performance \
  --output=json --output-path=/tmp/lighthouse-after.json --quiet
```

## Lighthouse runs

The before values are the supplied baseline (three runs). The after values are
the three exact runs from this worktree; times are milliseconds, CLS is unitless,
and score is out of 100.

| Run    | Score before | Score after |   FCP before |    FCP after |   LCP before |    LCP after | TBT before |   TBT after |   CLS before | CLS after | SI before | SI after |
| ------ | -----------: | ----------: | -----------: | -----------: | -----------: | -----------: | ---------: | ----------: | -----------: | --------: | --------: | -------: |
| 1      |           90 |          96 |     1608.537 |     1592.609 |     3458.528 |     1592.609 |     48.591 |     186.220 |     0.019788 |         0 |      2694 |     1593 |
| 2      |           88 |         100 |     1415.376 |     1360.688 |     3532.027 |     1360.688 |    154.197 |      19.963 |     0.019788 |         0 |      2660 |     1359 |
| 3      |           92 |          99 |     1326.577 |     1364.301 |     3259.897 |     1364.301 |     40.476 |     114.596 |     0.019788 |         0 |      2458 |     1356 |
| Median |       **90** |      **99** | **1415.376** | **1364.301** | **3458.528** | **1364.301** | **48.591** | **114.596** | **0.019788** |     **0** |  **2660** | **1359** |

Median deltas (after − before): score **+9 points**, FCP **−51.075 ms**, LCP
**−2094.227 ms (60.5% faster)**, TBT **+66.005 ms**, CLS **−0.019788**, and
Speed Index **−1301 ms (48.9% faster)**.

The supplied baseline reported 244,610 B total transfer, 230,293 B scripts,
12 requests, and an estimated 123,147 B unused JavaScript. The after
`resource-summary` was identical across all three runs: **232,895 B total**,
**218,185 B scripts**, **13 requests**, and unused JavaScript of 108,174 B,
106,778 B, and 106,410 B (median **106,778 B**). Thus transfer fell by 11,715 B
overall and 12,108 B of scripts. The after run had **8 script requests** versus
**7** at baseline; that one extra request is code-split/runtime overhead, not
manifest/icon bookkeeping. The deferred `AuthenticatedApp` chunk itself was
absent from the unauthenticated login requests.

## LCP and bottleneck evidence

The baseline's LCP node was the unauthenticated sign-in helper text. It had
approximately 27 ms TTFB and 3,431 ms of element-render delay, because
`HomeClient` rendered `Loading…` until its `useEffect` session check completed.

After the change, the production document itself contains the complete sign-in
form before hydration (including “Sign in to track your daily calories”), so the
known unauthenticated content is no longer withheld by that effect. Lighthouse's
LCP breakdown selected the header tagline in these runs; its TTFB/element-render
delay pairs were **207.299/1385.310 ms**, **13.055/1347.633 ms**, and
**19.424/1344.877 ms**. The authenticated chunk was absent from all 13
unauthenticated network requests.

## Integrated workspace validation

The final workspace, including the concurrent UI redesign, was copied into a
fresh verification directory and tested again with the same production build
and Lighthouse command. Its three runs were:

| Run    |   Score |     FCP (ms) |     LCP (ms) |  TBT (ms) |   CLS | Speed Index (ms) |
| ------ | ------: | -----------: | -----------: | --------: | ----: | ---------------: |
| 1      |      99 |     1753.353 |     1753.353 |    20.255 |     0 |             1757 |
| 2      |     100 |     1346.717 |     1346.717 |     7.740 |     0 |             1387 |
| 3      |     100 |     1339.364 |     1339.365 |     7.930 |     0 |             1379 |
| Median | **100** | **1346.717** | **1346.717** | **7.930** | **0** |         **1387** |

All three integrated runs transferred 234,619 B total and 218,533 B of script
across 13 requests. Relative to the original median, integrated LCP improved by
2,111.811 ms (61.1%), Speed Index by 1,273 ms (47.9%), and script transfer by
11,760 B (5.1%). The 69,723 B `AuthenticatedApp` chunk was absent from every
unauthenticated run.

## Verification and limitations

`npm test` passed (13 files, 90 tests), `npm run typecheck` passed, and
`npm run build` passed. A production browser smoke check confirmed meaningful
sign-in content, no framework error overlay, and the expected email/password
controls. Raw Lighthouse JSON and command logs remain in `/tmp` and are not
committed.

The before resource totals and unused-JavaScript estimate were supplied as a
single baseline aggregate rather than per-run raw JSON, so only the after
resource rows can be confirmed per run. Lighthouse timings vary with local CPU
and server load; the median is the comparison point. This experiment does not
benchmark an authenticated session: its first view now pays one grouped dynamic
chunk load, which is intentionally deferred from the login journey.
An already signed-in user may also see the sign-in surface briefly while the
browser resolves the locally persisted session.

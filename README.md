# Vapor component listener getters on Vue 3.6.0-rc.20

Minimal reproduction for Vize Vapor component event listeners on Vue `3.6.0-rc.20`.

- Fork issue: https://github.com/Hebilicious/vize/issues/23
- Fork PR: https://github.com/Hebilicious/vize/pull/24

## Run

```bash
pnpm install
pnpm repro
```

To test a locally built `vize_ffi` native addon, pass `VIZE_NATIVE_PATH=/path/to/vize-vitrine.node pnpm repro`.

## Result

- On `@vizejs/native@1.0.0-alpha.4` (and `upstream/main` at `8bdcb688bf`): `<Child @hit="onHit" />` compiles to `{ onHit: () => (_ctx.onHit) }` without `[_listenerGetters]: true`. Clicking the button leaves the count at `0`, and the script fails.
- With the [fork PR](https://github.com/Hebilicious/vize/pull/24): `<Child @hit="onHit" />` compiles with `[_listenerGetters]: true`. Clicking the button increments the count to `1`, and the script passes.

import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Window } from "happy-dom";

const require = createRequire(import.meta.url);
const nativePath = process.env.VIZE_NATIVE_PATH || "@vizejs/native";
const { compileSfc } = require(nativePath);

const VUE_VAPOR = "vue/dist/vue.runtime-with-vapor.esm-browser.js";

const win = new Window();
for (const key of [
  "window",
  "document",
  "Node",
  "Element",
  "HTMLElement",
  "SVGElement",
  "Comment",
  "Text",
  "Event",
  "MouseEvent",
  "CustomEvent",
]) {
  if (key in win) globalThis[key] = win[key];
}

const childSource = `<script setup vapor>
const emit = defineEmits(['hit'])
</script>
<template>
  <button type="button" @click="emit('hit')">Hit</button>
</template>
`;

const appSource = `<script setup vapor>
import { ref } from '${VUE_VAPOR}'
import Child from './.compiled-child.mjs'

const hits = ref(0)
function onHit() {
  hits.value++
}
</script>
<template>
  <Child @hit="onHit" />
  <span id="count">{{ hits }}</span>
</template>
`;

const options = {
  vapor: true,
  vaporIndexedIf: true,
  runtimeModuleName: VUE_VAPOR,
};
const childResult = compileSfc(childSource, { ...options, filename: "Child.vue" });
const appResult = compileSfc(appSource, { ...options, filename: "App.vue" });

assert.deepEqual(childResult.errors, []);
assert.deepEqual(appResult.errors, []);

console.log("--- Compiled App.vue ---");
console.log(appResult.code.trim());
console.log("------------------------");

const dir = path.dirname(new URL(import.meta.url).pathname);
const childFile = path.join(dir, ".compiled-child.mjs");
const appFile = path.join(dir, ".compiled-app.mjs");

writeFileSync(childFile, childResult.code);
writeFileSync(appFile, appResult.code);

try {
  const { createVaporApp } = await import(VUE_VAPOR);
  const { default: App } = await import(pathToFileURL(appFile).href);

  const root = document.createElement("div");
  document.body.appendChild(root);

  const app = createVaporApp(App);
  app.mount(root);

  const button = root.querySelector("button");
  const count = root.querySelector("#count");
  assert.ok(button, "expected Child button to mount");
  assert.equal(count.textContent, "0");

  button.click();
  await Promise.resolve();

  console.log("Count after click:", count.textContent);
  assert.equal(
    count.textContent,
    "1",
    `expected @hit listener on <Child> to increment count to 1, got ${count.textContent}`,
  );
  app.unmount();
} finally {
  rmSync(childFile, { force: true });
  rmSync(appFile, { force: true });
}

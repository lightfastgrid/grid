import { createRequire } from 'node:module';
import Module from 'node:module';

import { LightFastGrid } from '@lightfastgrid/vue';

if (LightFastGrid === undefined) {
  throw new Error('ESM import of @lightfastgrid/vue did not yield LightFastGrid');
}

Module._extensions['.css'] = (module) => {
  module.exports = {};
};

const require = createRequire(import.meta.url);
const cjs = require('@lightfastgrid/vue');
if (cjs.LightFastGrid === undefined) {
  throw new Error('CJS require of @lightfastgrid/vue did not yield LightFastGrid');
}

console.log('ESM and CJS LightFastGrid exports resolved with CSS stubbed');

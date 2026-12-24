import { timingSafeEqual } from 'node:crypto';
import { createVendorDemo } from '../src/demo/vendorDemo.js';

export function createLocalDemo() {
  return createVendorDemo({ matches: (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b)) });
}

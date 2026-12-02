import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitSize, imageKey } from '../src/lib/image.js';

test('fitSize: 큰 가로 이미지 줄이기', () => assert.deepEqual(fitSize(3200, 1800), { width: 1600, height: 900 }));
test('fitSize: 작은 이미지는 그대로', () => assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 }));
test('fitSize: 세로 이미지는 긴 변 기준', () => assert.deepEqual(fitSize(1000, 4000), { width: 400, height: 1600 }));
test('imageKey: 연/월/uuid.webp', () => assert.equal(imageKey(new Date('2026-12-04T12:00:00Z'), 'u'), '2026/12/u.webp'));

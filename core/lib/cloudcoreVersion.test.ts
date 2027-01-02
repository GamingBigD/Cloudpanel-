import { describe, expect, it } from 'vitest';
import { compareVersions } from './cloudcoreVersion';

describe('compareVersions', () => {
    it('orders beta releases', () => {
        expect(compareVersions('8.0.0-beta.2', '8.0.0-beta.1')).toBeGreaterThan(0);
        expect(compareVersions('8.0.0-beta.2', '8.0.0-beta.2')).toBe(0);
        expect(compareVersions('8.0.0', '8.0.0-beta.2')).toBeGreaterThan(0);
        expect(compareVersions('v8.0.1-beta.1', '8.0.0')).toBeGreaterThan(0);
    });
});

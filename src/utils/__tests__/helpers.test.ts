// Utility Helper Tests

import { formatBytes } from '../helpers';

describe('formatBytes', () => {
  it('formats 0 bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
  });

  it('formats bytes', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('formats KB', () => {
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 500)).toBe('500 KB');
  });

  it('formats MB', () => {
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
    expect(formatBytes(1024 * 1024 * 2.5)).toBe('2.5 MB');
  });

  it('formats GB', () => {
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
    expect(formatBytes(1024 * 1024 * 1024 * 3.2)).toBe('3.2 GB');
  });

  it('formats TB', () => {
    expect(formatBytes(1024 * 1024 * 1024 * 1024)).toBe('1 TB');
  });
});

// Also test the full version used in storage settings
import { formatBytes as formatBytesFull } from '../helpers';

describe('formatBytesFull', () => {
  it('formats 0 bytes', () => {
    expect(formatBytesFull(0)).toBe('0 Bytes');
  });

  it('formats bytes', () => {
    expect(formatBytesFull(500)).toBe('500 Bytes');
  });

  it('formats KB', () => {
    expect(formatBytesFull(1024)).toBe('1 KB');
    expect(formatBytesFull(1536)).toBe('1.5 KB');
  });

  it('formats MB', () => {
    expect(formatBytesFull(1024 * 1024)).toBe('1 MB');
  });

  it('formats GB', () => {
    expect(formatBytesFull(1024 * 1024 * 1024)).toBe('1 GB');
  });

  it('formats TB', () => {
    expect(formatBytesFull(1024 * 1024 * 1024 * 1024)).toBe('1 TB');
  });
});
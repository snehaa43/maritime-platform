import { UI_PACKAGE_METADATA, cn } from './index';

describe('@maritime/ui foundation', () => {
  it('exposes BoardUI MIT metadata and class merge helper', () => {
    expect(UI_PACKAGE_METADATA.packageName).toBe('@maritime/ui');
    expect(UI_PACKAGE_METADATA.designStatus).toBe('phase-1-tokens-ready');
    expect(UI_PACKAGE_METADATA.componentSystem).toBe('boardui-mit');
    expect(cn('px-2 py-2', 'px-4')).toBe('py-2 px-4');
  });
});

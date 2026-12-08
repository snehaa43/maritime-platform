import { UI_PACKAGE_METADATA } from './index';

describe('@maritime/ui foundation', () => {
  it('exposes package metadata awaiting design assets', () => {
    expect(UI_PACKAGE_METADATA.packageName).toBe('@maritime/ui');
    expect(UI_PACKAGE_METADATA.designStatus).toBe('awaiting-design-files');
    expect(UI_PACKAGE_METADATA.componentSystem).toBe('boardui-mit');
  });
});

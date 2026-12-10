export * from './components/alert-banner';
export * from './components/badge';
export * from './components/button';
export * from './components/card';
export * from './components/checkbox-field';
export * from './components/maritime-auth-shell';
export * from './components/portal-header';
export * from './components/segmented-tabs';
export * from './components/select-field';
export * from './components/text-area-field';
export * from './components/text-field';
export * from './lib/cn';

export interface UiPackageMetadata {
  readonly packageName: '@maritime/ui';
  readonly designStatus: 'phase-1-tokens-ready';
  readonly componentSystem: 'boardui-mit';
}

export const UI_PACKAGE_METADATA: UiPackageMetadata = {
  packageName: '@maritime/ui',
  designStatus: 'phase-1-tokens-ready',
  componentSystem: 'boardui-mit',
};

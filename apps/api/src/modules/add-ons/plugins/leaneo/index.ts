import type { AddOnPlugin } from '../../add-ons.types';
import { perLine } from '../../convert-lines';
import { createExceptionConverter } from './exceptions.converter';
import { convertFrontendPerformanceLine } from './frontend-performance.converter';
import { LEANEO_MANIFEST, LeaneoConverter } from './leaneo.manifest';
import { convertQueryLine } from './queries.converter';
import { convertSlowApiLine } from './slow-api.converter';

const plugin: AddOnPlugin = {
  manifest: LEANEO_MANIFEST,
  converters: {
    [LeaneoConverter.SLOW_API]: perLine(convertSlowApiLine),
    [LeaneoConverter.EXCEPTIONS]: createExceptionConverter,
    [LeaneoConverter.FRONTEND_PERFORMANCE]: perLine(convertFrontendPerformanceLine),
    [LeaneoConverter.QUERIES]: perLine(convertQueryLine),
  },
};

export default plugin;

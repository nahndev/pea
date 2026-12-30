// electron-builder hook: adds the staged api and web app before the app is signed
import { cpSync } from 'node:fs';
import { join } from 'node:path';

export default function copyStage({ packager, appOutDir }) {
  cpSync(join(import.meta.dirname, '../stage'), packager.getResourcesDir(appOutDir), {
    recursive: true,
    verbatimSymlinks: true,
  });
}

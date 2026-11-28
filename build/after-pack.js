'use strict';
/**
 * Nach dem Packen für Windows: Programm-Symbol und Versionsinfos in FreeStation.exe schreiben.
 * Macht dasselbe wie rcedit, aber in reinem JavaScript (resedit). Dadurch lässt sich der
 * Windows-Installer auch unter Linux/macOS ohne Wine bauen.
 */
const fs = require('fs');
const path = require('path');
const ResEdit = require('resedit');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const info = context.packager.appInfo;
  const exePath = path.join(context.appOutDir, info.productFilename + '.exe');
  const icoPath = path.join(__dirname, 'icon.ico');
  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);

  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const id = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, iconFile.icons.map((i) => i.data));

  const [major, minor, patch] = info.version.split('.').map((n) => parseInt(n, 10) || 0);
  const vis = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = vis[0] || ResEdit.Resource.VersionInfo.createEmpty();
  vi.setFileVersion(major, minor, patch, 0, 1033);
  vi.setProductVersion(major, minor, patch, 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    ProductName: info.productName, FileDescription: info.productName, CompanyName: 'Lennard Pahl (FreeStation)',
    InternalName: info.productName, OriginalFilename: info.productFilename + '.exe',
    LegalCopyright: 'Copyright (c) 2026 Lennard Pahl (FreeStation), CC BY-NC 4.0', FileVersion: info.version, ProductVersion: info.version,
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('  • FreeStation.exe: Symbol und Versionsinfos gesetzt (' + info.version + ')');
};

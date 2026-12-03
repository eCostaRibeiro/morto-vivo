const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = __dirname;
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const version = manifest.version;

if (typeof version !== 'string' || !/^\d+(?:\.\d+){0,3}$/.test(version)) {
  throw new Error(`Versao invalida no manifest.json: ${version}`);
}

const distPath = path.join(root, 'dist');
const packagePath = path.join(distPath, version);
const zipPath = path.join(distPath, `${version}.zip`);
const rootFiles = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(?:html|css|js)$/i.test(entry.name))
  .map((entry) => entry.name);

fs.mkdirSync(distPath, { recursive: true });
fs.rmSync(packagePath, { recursive: true, force: true });
fs.mkdirSync(packagePath, { recursive: true });
fs.copyFileSync(manifestPath, path.join(packagePath, 'manifest.json'));

for (const file of rootFiles) {
  fs.copyFileSync(path.join(root, file), path.join(packagePath, file));
}

for (const directory of ['icons', 'lib']) {
  const source = path.join(root, directory);
  if (!fs.statSync(source).isDirectory()) {
    throw new Error(`Pasta necessaria para o pacote nao encontrada: ${directory}`);
  }
  fs.cpSync(source, path.join(packagePath, directory), { recursive: true });
}

fs.rmSync(zipPath, { force: true });
const quotePowerShell = (value) => `'${value.replace(/'/g, "''")}'`;
const command = `$ErrorActionPreference = "Stop"; Compress-Archive -Path ${
  quotePowerShell(path.join(packagePath, '*'))
} -DestinationPath ${quotePowerShell(zipPath)} -CompressionLevel Optimal`;

execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
  stdio: 'inherit',
});

console.log(`Pacote gerado: ${path.relative(root, zipPath)}`);

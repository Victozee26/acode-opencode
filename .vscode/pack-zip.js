const path = require('path');
const fs = require('fs');
const jszip = require('jszip');

const outDirName = process.argv[2] || 'dist';
const zipFileName = process.argv[3] || 'dist.zip';

const iconFile = path.join(__dirname, '../icon.png');
const pluginJSON = path.join(__dirname, '../plugin.json');
const distFolder = path.join(__dirname, '..', outDirName);
let readmeDotMd = path.join(__dirname, '../readme.md');
let changelogDotMd = path.join(__dirname, '../changelogs.md');

if (!fs.existsSync(readmeDotMd)) {
  readmeDotMd = path.join(__dirname, '../README.md');
}

// create zip file of the chosen dist folder
const zip = new jszip();

zip.file('icon.png', fs.readFileSync(iconFile));
zip.file('plugin.json', fs.readFileSync(pluginJSON));
zip.file('readme.md', fs.readFileSync(readmeDotMd));
zip.file('changelogs.md', fs.readFileSync(changelogDotMd));

loadFile('', distFolder);

zip
  .generateNodeStream({ type: 'nodebuffer', streamFiles: true })
  .pipe(fs.createWriteStream(path.join(__dirname, '..', zipFileName)))
  .on('finish', () => {
    console.log(`Plugin ${zipFileName} written.`);
  });

function loadFile(root, folder) {
  const distFiles = fs.readdirSync(folder);
  distFiles.forEach((file) => {
    const stat = fs.statSync(path.join(folder, file));

    if (stat.isDirectory()) {
      zip.folder(file);
      loadFile(path.join(root, file), path.join(folder, file));
      return;
    }

    if (!/LICENSE.txt/.test(file)) {
      zip.file(path.join(root, file), fs.readFileSync(path.join(folder, file)));
    }
  });
}

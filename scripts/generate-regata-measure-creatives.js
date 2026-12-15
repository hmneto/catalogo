const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const repo = '/home/honorio/codex/workspace/catalogo';
const outDir = '/home/honorio/OpenBot/Shared/Transfers/criativos-medidas-regatas-2026-12-15';
fs.mkdirSync(outDir, { recursive: true });

const rows = [
  ['R02', 'Regata Viscolycra com Alça Larga GG', 'regata-02-gg-simulacao.png', '88', '88', '52', '92'],
  ['R03', 'Regata Viscolycra com Cava Americana G', 'regata-03-g-simulacao.png', '82', '76', '54', '84'],
  ['R04', 'Regata Viscolycra P', 'regata-04-p.jpg', '70', '64', '48', '72'],
  ['R05', 'Regata Viscolycra com Alça Larga G', 'regata-05-g-simulacao.png', '86', '84', '55', '104'],
  ['R06', 'Regata com Decote Quadrado G', 'regata-06-g-simulacao.png', '90', '82', '49', '80'],
  ['R07', 'Regata de Poliamida com Alça Larga GG', 'regata-07-gg-simulacao.png', '92', '92', '57', '96'],
  ['R08', 'Regata Viscolycra P', 'regata-08-p.jpg', '76', '68', '45', '70'],
  ['R09', 'Regata com Decote V P', 'regata-09-p.jpg', '74', '62', '51', '76'],
  ['R10', 'Regata de Algodão com Elastano P', 'regata-10-p.jpg', '72', '68', '46', '70'],
  ['R11', 'Regata Cropped P', 'regata-11-p.jpg', '74', '70', '41', '70'],
  ['R12', 'Regata Viscolycra P', 'regata-12-p.jpg', '76', '68', '47', '68'],
  ['R13', 'Regata de Poliamida GG', 'regata-13-gg-simulacao.png', '96', '88', '56', '94'],
  ['R14', 'Regata de Poliamida GG', 'regata-14-gg-simulacao.png', '104', '94', '60', '100'],
  ['R15', 'Regata de Malha Fria G', 'regata-15-g-simulacao.png', '90', '86', '60', '100'],
];

const inputDir = path.join(repo, 'imagens', 'regatas');
const bold = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const regular = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';

function run(args) {
  const result = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || 'ffmpeg failed\n');
    process.exit(result.status || 1);
  }
}

for (const [code, name, file, bust, waist, length, hem] of rows) {
  const input = path.join(inputDir, file);
  const output = path.join(outDir, `criativo-medidas-${code.toLowerCase()}.png`);
  const title = `${name} - ${code}`;
  const filter = [
    `scale=1080:1350:force_original_aspect_ratio=increase`,
    `crop=1080:1350`,
    `drawbox=x=48:y=790:w=984:h=510:color=0xfbf7f0e8:t=fill`,
    `drawbox=x=48:y=790:w=984:h=510:color=0x7b8da8:t=4`,
    `drawtext=fontfile=${bold}:text='${title}':fontcolor=0x1f3b64:fontsize=34:x=82:y=842:line_spacing=8`,
    `drawtext=fontfile=${regular}:text='Medidas aproximadas - frente x 2 - comprimento mantido':fontcolor=0x5d5148:fontsize=26:x=82:y=900`,
    `drawtext=fontfile=${bold}:text='Busto':fontcolor=0x1f3b64:fontsize=30:x=92:y=965`,
    `drawtext=fontfile=${regular}:text='${bust} cm':fontcolor=0x1f3b64:fontsize=30:x=730:y=965`,
    `drawtext=fontfile=${regular}:text='Cintura':fontcolor=0x1f3b64:fontsize=30:x=92:y=1025`,
    `drawtext=fontfile=${regular}:text='${waist} cm':fontcolor=0x1f3b64:fontsize=30:x=730:y=1025`,
    `drawtext=fontfile=${regular}:text='Comprimento':fontcolor=0x1f3b64:fontsize=30:x=92:y=1085`,
    `drawtext=fontfile=${regular}:text='${length} cm':fontcolor=0x1f3b64:fontsize=30:x=730:y=1085`,
    `drawtext=fontfile=${regular}:text='Barra':fontcolor=0x1f3b64:fontsize=30:x=92:y=1145`,
    `drawtext=fontfile=${regular}:text='${hem} cm':fontcolor=0x1f3b64:fontsize=30:x=730:y=1145`,
    `drawtext=fontfile=${regular}:text='R$ 25,00 - Peça única':fontcolor=0x8d4e23:fontsize=27:x=82:y=1230`,
  ].join(',');
  run(['-y', '-i', input, '-vf', filter, '-frames:v', '1', '-c:v', 'png', output]);
}

console.log(JSON.stringify({ outputDir: outDir, created: rows.length, files: fs.readdirSync(outDir).filter(f => f.endsWith('.png')).sort() }, null, 2));

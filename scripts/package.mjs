import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const libraries = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource/ibm-plex-mono',
  '@fontsource-variable/space-grotesk',
]
const licenses = libraries
  .map((lib) => lib + '\n' + read('node_modules/' + lib + '/LICENSE'))
  .join('\n\n')
writeFileSync('dist/THIRD-PARTY.txt', licenses)
// Vite inlines the two font subsets. Embed the remaining script and style for offline review.
let html = read('dist/index.html')
html = html
  .replace(
    /<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/,
    (_, file) =>
      '<script type="module">' +
      read('dist/' + file).replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="\.\/([^"]+)">/,
    (_, file) => '<style>' + read('dist/' + file) + '</style>',
  )
  .replace(
    '</body>',
    '<template id="third-party-notices">' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
if (html.includes('./assets/')) throw Error('Unexpected external resources in offline build')
writeFileSync('dist/Circuit-Detective.html', html)

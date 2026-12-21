# Astronomy Engine

[astronomy.js](astronomy.js) bundles the Observer and SearchAltitude exports from Don Cross’s [Astronomy Engine](https://github.com/cosinekitty/astronomy/tree/v2.1.19/source/js), distributed under the MIT license included in the file. No external requests are needed to calculate twilight.

To reproduce the file, run these commands in a temporary directory and copy the resulting bundle into this directory.

```sh
npm pack astronomy-engine@2.1.19 --ignore-scripts
tar -xOf astronomy-engine-2.1.19.tgz package/esm/astronomy.js > astronomy.js
echo 'export { Observer, SearchAltitude } from "./astronomy.js"' > solar-entry.js
npx --yes esbuild@0.25.10 solar-entry.js --bundle --format=esm --minify --legal-comments=inline --outfile=bundle.js
```

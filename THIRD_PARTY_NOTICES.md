# Third-Party Notices

Sleeves: Dark Signal itself is proprietary (see `LICENSE`). It is built with
the open-source components below, which remain under their own licences.
Versions are the ranges declared in `package.json`; exact resolved versions
(including transitive dependencies) are pinned in `package-lock.json`, and
each package's full licence text ships inside its `node_modules` folder.

## Runtime dependencies

| Package | Declared version | Licence |
| --- | --- | --- |
| react | ^19.0.1 | MIT |
| react-dom | ^19.0.1 | MIT |
| three | ^0.187.0 | MIT |
| lucide-react | ^0.546.0 | ISC |

## Build-time dependencies

| Package | Declared version | Licence |
| --- | --- | --- |
| vite | ^8.3.0 | MIT |
| @vitejs/plugin-react | ^6.1.1 | MIT |
| @tailwindcss/vite | ^4.3.3 | MIT |
| tailwindcss | ^4.3.3 | MIT |
| esbuild | ^0.27.0 | MIT |
| typescript | ^7.0.2 | Apache-2.0 |
| @types/three | ^0.187.0 | MIT |
| @types/react | ^19.3.0 | MIT |
| @types/react-dom | ^19.3.0 | MIT |
| @types/node | ^22.14.0 | MIT |

## Content

No third-party artwork, music, sound effects, fonts, or other media assets
are bundled. The world and characters are original procedural Three.js
geometry, all audio is synthesised in code with WebAudio, and text uses
system font stacks. Icons are from Lucide (ISC, above).

## MakeHuman system assets (realistic character design lock, 2026-12-17)
MakeHuman system assets CC0 pack — **CC0 1.0**, commercial use, no credit
required (sha256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`).
Built with MPFB2/Blender as a build-time tool only; no MPFB (GPL) code is
copied into this repo. See the realistic design lock doc.

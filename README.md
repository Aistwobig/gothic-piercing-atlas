# pierce.w.seika · A Gothic Piercing Atlas

An interactive gothic piercing guide. A low-poly, anime-style 3D model you can spin 360°.
Pick any piercing (ear, face, mouth or body) and the camera glides to it, makes the jewelry glow,
and shows the placement, pain level, healing time, jewelry and a tip.

**23 piercings:** lobe, upper lobe, helix, forward helix, industrial, conch, rook, daith, tragus, anti-tragus,
snug, orbital, nostril, septum, bridge, eyebrow, dimple, labret, medusa, monroe, snake bites, navel, dermal.

## Run it locally
It's plain HTML, CSS and JavaScript (Three.js from a CDN), but browsers block ES modules opened as `file://`,
so serve the folder:

```bash
python -m http.server 5500
```
then open http://localhost:5500

## Files
| File | What it does |
|---|---|
| `index.html` | Page layout |
| `css/style.css` | Gothic theme, layout, animations, mobile layout |
| `js/data.js` | Every piercing: name, placement, pain, healing time, jewelry, tip |
| `js/model.js` | Builds the low-poly character and all jewelry in code (no model files) |
| `js/main.js` | 3D scene, 360° orbit camera, fly-to animation, menu, info card, click-to-select |

Link straight to a piercing with a hash, e.g. `index.html#daith`.

*Pain and healing times are typical ranges and differ for everyone. Always visit a licensed, reputable piercer.*

## Her 3D model (VRoid)

The atlas loads `models/seika.glb`, a low-poly version of the VRoid model. To update it after changing her in VRoid Studio:

1. In VRoid Studio: **Export → Export as VRM** (turn on polygon reduction, texture atlas 1024).
2. Run Blender in the background to make the low-poly `.glb` (arms down, fewer polygons, flat-shaded faces, smaller textures):
   ```
   "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P tools/make_lowpoly.py -- "path/to/her.vrm" models/seika.glb
   ```
3. Reload the site. The piercing spots are found on the model automatically (`js/seika.js`).

If `models/seika.glb` can't load (for example when `index.html` is opened without a local server), the site falls back to the built-in model.

# Icon attribution & licenses

## Interface glyphs
`js/icons.js` contains a registry (`RSIcons`) of stroke icons drawn for this project (24×24 grid, 1.6 px stroke, `currentColor`). They are original work distributed with the repository under the same license as the rest of the portal.

Design references: the **Icons8** free collection (<https://icons8.com/icons>, <https://icons8.com/license>), Microsoft Fluent System Icons, and Unity's editor design system iconography. No paid Icons8 assets, no Unity Editor icons and no proprietary icon font are redistributed here.

Legacy views still render a subset of glyphs through the Lucide CDN (`unpkg.com/lucide`, ISC license) via `<i data-lucide="…">`; this is retained so existing templates keep working during the migration.

## Technology & brand marks
Brand logos are rendered from **Simple Icons** (<https://simpleicons.org>, CC0 1.0) through `https://cdn.simpleicons.org/<slug>` with a monogram fallback if a request fails. Slugs used:

`unity`, `unrealengine`, `godotengine`, `blender`, `sharp`, `cplusplus`, `c`, `python`, `java`, `javascript`, `typescript`, `react`, `html5`, `css3`, `sass`, `markdown`, `adobephotoshop`, `git`, `github`, `supabase`, `discord`, `steam`, `itchdotio`, `visualstudio`, `visualstudiocode`, `rider`, `gimp`, `krita`, `audacity`, `flstudio`, `fmod`, `wwise`, `windows`, `linux`, `android`, `webgl`.

Trademark note: Unity, Unreal Engine, Godot, Blender, Adobe, JetBrains and all other marks belong to their owners. They are used only for factual identification of engines, file formats and tools used by the studio. Reptile Studio is **not** affiliated with, endorsed by or an official partner of Unity Technologies or any other vendor listed above. Unity Editor icon assets are **not** copied or redistributed.

## File-type mapping
`RSIcons.fileMeta(name)` maps extensions to a semantic icon plus a colour:

| Group | Extensions | Icon |
| --- | --- | --- |
| Code | `.cs` `.cpp` `.c` `.h` `.py` `.java` `.js` `.ts` `.html` `.css` `.json` `.xml` | `code` / `file` |
| Shaders | `.shader` `.hlsl` `.shadergraph` `.compute` | `sparkles` / `branch` |
| Unity | `.unity` `.unitypackage` `.prefab` `.asset` `.mat` `.anim` `.controller` | `layers` / `package` / `box` / `palette` / `video` / `branch` |
| 3D | `.fbx` `.obj` `.blend` `.glb` `.gltf` | `model` |
| Images | `.png` `.jpg` `.jpeg` `.webp` `.tga` `.hdr` `.exr` `.psd` | `image` |
| Audio / video | `.wav` `.mp3` `.ogg` `.flac` / `.mp4` `.webm` `.mov` | `audio` / `video` |
| Docs | `.pdf` `.docx` `.md` `.txt` `.xlsx` `.csv` | `file` / `table` |
| Archives | `.zip` `.rar` `.7z` | `archive` |
| Binary | `.exe` `.dll` | `package` |
| Unknown | anything else | `file` (grey) |

Classification also consults the MIME type so Markdown, plain text and source files served as `text/*` are never treated as 3D models.

## Adding icons
```js
RSIcons.icon('bug', 'w-4 h-4');                 // interface icon
RSIcons.fileIcon('PlayerController.cs');         // file-type icon
RSIcons.techIcon('unity', 16, 'Unity');          // brand mark + fallback
```
Add new paths to the `UI` map in `js/icons.js`; do not inline one-off SVG or remote image URLs in components.

# The handover pack

One top folder named `<Client> - Handover Pack`, zipped. Number the folders so they open in reading order.

| Folder | Contents |
|---|---|
| `1 Brand book` | The PDF and a copy of DESIGN.md |
| `2 Logo` | `SVG`, `PDF` and `PNG` folders, every version in each |
| `3 Icons` | Browser icon, `favicon.ico`, phone home-screen icon, square social avatar |
| `4 Colour` | All colours as CSS and JSON |
| `5 Type` | Type scale as CSS and JSON, font files or where to get them |
| `6 Interface` | Desktop screens, phone screens, components |
| `README.txt` | One page, plain text |

## Logo versions

Usual set: full colour on light, full colour on dark, on the main brand colour, all black, all white. Name files by the background they suit, because "logo-white" is ambiguous. PNGs are transparent.

For the avatar, keep the mark inside a circle, since most platforms crop to one.

## Fonts

Include a font only if its licence allows redistribution, such as the SIL Open Font License, and include the licence text beside it. Otherwise write a short text file with the official download page and the styles needed. "Free to use" is not the same as "free to pass on".

## Keep out

- Partner, customer and press logos, talent photos and film as separate files. They may appear inside screenshots of the product. Say in the README that those are for reference only.
- Source maps, system files, working files and anything with internal notes.
- Repo-only paths in the copied DESIGN.md that mean nothing to the client. If it has many, ship a trimmed copy.

## README.txt

What each folder holds, which logo to use on which background, which format for which job, that CMYK is approximate, whether a Pantone exists, what is reference only, font licences, and a contact the owner has confirmed. Mention that white logos look empty on a white background, because clients report that as a broken file.

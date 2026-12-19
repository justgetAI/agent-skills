---
name: design-handover
description: Turn a live site or app into a professional client design handover - one DESIGN.md, a brand book made in Paper and exported to PDF, and a zip with logos, icons, colours, type and interface references. Use whenever someone asks for a design handover, brand book, brand guidelines, style guide, logo pack, brand kit or "something to send the client" about how their product looks, even if they ask for only one of those pieces. For a design.md alone, use the design-md skill.
compatibility: Paper MCP for the book. Node with Playwright, Python 3, rsvg-convert, fontconfig, poppler and ImageMagick for the scripts.
metadata:
  author: justgetAI
  version: "1.0"
---

# Design handover

Document the brand as it is today, so another designer or developer can pick it up without asking questions. This is a record, not a redesign.

You deliver three things that agree with each other:

1. **DESIGN.md** in the repo, for developers and agents.
2. **Brand book** in Paper plus a PDF, for the client.
3. **Handover pack**, one zip with the usable files.

If asked for only one piece, make that piece with the same rules.

## Two rules that decide most questions

**The live product is the authority.** Guidelines drift, and the client recognises what is on screen. When a document and the live product disagree, record the live value and list the conflict for the owner.

**Look in-house before asking.** Logo sources, fonts and earlier decisions are usually already in the repo, its git history, the downloads folder or past threads. Asking the client for files you hold costs the owner credibility. The logo live in production is the master, even if it began as a trace. Do not redraw it, "clean it up", or propose a replacement. Only recolour it.

In the commands below, `$SKILL` is the folder this file is in. Set it to the full path first, and run the commands from the client's project.

## 1. Gather

- Read the current design docs, tokens, theme, font loading, and logo and icon files. Note which document claims to be current.
- Measure the live product, not the code's intentions:

  ```bash
  node "$SKILL/scripts/measure.mjs" https://example.com OUT_DIR / /about /contact
  ```

  Run it from a folder you trust that has Playwright installed, since it loads Playwright from there. It saves screenshots and `measure.json`: type, colours, control states and link-preview tags at 1440 and 390 wide. Pages that hijack scrolling, need a sign-in or open menus need extra captures by hand.
- Desktop and phone values often differ. Record both instead of averaging or assuming one scales to the other.
- Check each font weight against the font file. CSS can ask for a weight the file does not contain, and the book must name the one people actually see.
- Take motion timings from the code, then watch the live page to confirm they are what runs.
- Open the link-preview image. Retired taglines survive there longest.
- Check each font's licence at its source. This decides whether the pack may include the file.

## 2. Checkpoint with the owner

Build only these first: cover, logo page, colour page, type page and one interface page. Send screenshots with:

- a table of conflicts: what the document says, what is live, which you used
- at most four short questions, each with your recommendation. Usual ones: look of the book, logo clear space, tagline, contact details

Wait for the go before building the rest. A wrong look costs five pages here and twenty later.

## 3. Write DESIGN.md

Use the `design-md` skill if it is installed. It writes `design.md`; name the finished file `DESIGN.md` so the repo, book and pack all match. Keep exactly one full guide, and cut older ones down to a pointer to it, since two guides are how the drift started. Put this in a docs-only PR: a handover does not change the product.

## 4. Make the book

Read [references/book.md](references/book.md) for the page list, the Paper traps and how to write for a client.

## 5. Build the pack

Read [references/pack.md](references/pack.md) for the folders and what must stay out. Make the logo files from the master:

```bash
python3 "$SKILL/scripts/build_logos.py" public/logo.svg "PACK/2 Logo" --name acme \
  --version "full-colour-on-light=#141414,6:#E9601C" \
  --version "all-white=#FFFFFF"
```

The first colour fills every shape. `6:#E9601C` then recolours shape 6. Run with `--list` to see the shape numbers.

## 6. Check it as the client would

```bash
python3 "$SKILL/scripts/check_pack.py" "Acme - Handover Pack.zip" \
  --master public/logo.svg --book "Acme - Brand Book.pdf" \
  --forbid "TICKET-PREFIX-" --forbid "retired tagline"
```

It unzips to a fresh folder, opens every file, compares every SVG in the Logo folder with the master, confirms the zipped book is the approved one, and searches the text for words that must not ship. It searches for a planted word first, so a clean result means the search ran.

The script cannot judge design or read words inside images, so also:

- Look at every screenshot for internal text, such as ticket numbers, test data or private names.
- Look at every page of the exported PDF at full size for clipping, overlaps, stranded words and broken line breaks.
- Compare every printed colour, size and timing with your measurements.
- Open each logo on the background it is named for.

## 7. Hand back

Give the owner the PDF, zip, Paper link and PR, what you checked, and any conflict still open, such as an old tagline in the live link preview. The owner sends it to the client. Do not send it, share the Paper file or merge the PR unless told to.

## Never invent

Leave a gap or ask instead of making up a Pantone match, a brand story, a contact, a slogan or a logo rule the owner has not agreed. Label CMYK values approximate. Label mock applications such as cards or posters as examples.

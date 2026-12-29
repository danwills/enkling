# Enkling

**Live site: https://danwills.github.io/enkling/**

The source for Enkling, Dan Wills's freelance services site. It covers:

- **Services:** Houdini setups and tools, pipeline tooling, shaders and
  generative art, interactive web pieces, Android apps, and tutoring.
- **Experience:** more than twenty years at Rising Sun Pictures, now as
  Pipeline TD and Houdini Educator.
- **Personal projects:** UltraIterator, RDUI, Enki Shader Editor, the OpenMPT
  Houdini importer and more.
- **Contact:** how to get in touch.

The background is a live WebGL shader: slow, dark, domain-warped noise that
scrolls with the page.

## Files

- `index.html`: the page content
- `style.css`: layout and colours
- `main.js`: the background shader, and the email link

## Running it

Plain static HTML, CSS and JavaScript with no build step, served by GitHub Pages
from the root of the `main` branch. To preview locally:

    python -m http.server 8000

then open http://localhost:8000.

# jQuery PDF Compare

A jQuery plugin to visually compare two PDF files in the browser. It displays two PDFs side-by-side or stacked within `<iframe>` elements, offering features like linked scrolling, CSS-based zooming, and layout swapping.

## Features

-   **PDF Sources**: Load PDFs from URLs or base64 encoded strings.
-   **Layouts**: Switch between `side-by-side` and `stacked` views.
-   **Scrolling**: Supports synchronized scrolling for both PDFs or independent scrolling.
-   **Toolbar**: Integrated control bar for common actions (zoom, layout, swap, etc.).
-   **Public API**: Control the comparator programmatically.
-   **Responsive**: Automatically switches to stacked layout on smaller viewports.
-   **Memory Safe**: Properly handles and revokes temporary Blob URLs created from base64 data.

## Getting Started

### 1. Include Files

Link to jQuery, the plugin's CSS, and the plugin's JavaScript file in your HTML.

```html
<link rel="stylesheet" href="dist/pdfCompare.css" />

<div id="pdf-comparator"></div>

<script src="https://code.jquery.com/jquery-3.6.4.min.js"></script>
<script src="dist/jquery.pdfCompare.js"></script>
```

### 2. Initialize the Plugin

```javascript
// A dummy short base64 PDF for testing
const dummy_pdf_b64 = 'JVBERi0xLjcgCiXi48/TIAoxIDAgb2JqIAo8PCAKL1R5cGUgL0NhdGFsb2cgCi9QYWdlcyAyIDAgUiAKPj4gCmVuZG9iaiAKMiAwIG9iaiAKPDwgCi9UeXBlIC9QYWdlcyAKL0tpZHMgWzMgMCBSIF0gCi9Db3VudCAxIAovTWVkaWFCb3ggWzAgMCAzMDAgMTQwXSAKPj4gCmVuZG9iaiAKMyAwIG9iaiAKPDwgCi9UeXBlIC9QYWdlIAovUGFyZW50IDIgMCBSIAovUmVzb3VyY2VzIDw8IAovRm9udCA8PAgKL0YxIDQgMCBSIAo+PiAKPj4gCi9Db250ZW50cyA1IDAgUiAKPj4gCmVuZG9iaiAKNCAwIG9iaiAKPDwgCi9UeXBlIC9Gb250IAovU3VidHlwZSAvVHlwZTEgCi9CYXNlRm9udCAvVGltZXMtUm9tYW4gCj4+IAplbmRvYmogCjUgMCBvYmogCjw8IC9MZW5ndGggNTIgPj4gCnN0cmVhbSAKQkQgCjAuMSB3Ci9GMSAxMiBUZiAKQVQgCjEwIDgwIFRkIChIZWxsbyB3b3JsZCkgVGoKRVQKZW5kc3RyZWFtIAplbmRvYmogCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwMDY0IDAwMDAwIG4gCjAwMDAwMDAxNDIgMDAwMDAgbiAKMDAwMDAwMDI1MyAwMDAwMCBuIAowMDAwMDAwMzE4IDAwMDAwIG4gCnRyYWlsZXIgCjw8IAovU2l6ZSA2IAovUm9vdCAxIDAgUiAKPj4gCnN0YXJ0eHJlZgo0MTQKJSVFT0Yg';

$('#pdf-comparator').pdfCompare({
  left:  { src: 'https://raw.githubusercontent.com/mozilla/pdf.js-sample-files/main/helloworld.pdf', type: 'url' },
  right: { src: dummy_pdf_b64, type: 'base64' },
  linked: true,
  layout: 'side-by-side'
});
```

## Options

The plugin accepts a configuration object during initialization. See `src/jquery.pdfCompare.js` for the full list of default options.

## Public Methods

You can call methods on an initialized instance:

```javascript
const $comparator = $('#pdf-comparator');

// Switch to stacked layout
$comparator.pdfCompare('setLayout', 'stacked');

// Disable linked scrolling
$comparator.pdfCompare('setLinked', false);

// Zoom in
$comparator.pdfCompare('zoomIn');

// Swap PDF panels
$comparator.pdfCompare('swap');

// Clean up the plugin instance
$comparator.pdfCompare('destroy');
```

## Building from Source

To create the minified JavaScript file (`dist/jquery.pdfCompare.min.js`), run the build script.

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Run the build:**
    ```bash
    npm run build
    ```

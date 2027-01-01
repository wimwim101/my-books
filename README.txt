MY BOOKS — Android PWA starter
================================

WHAT WORKS
- Installable home-screen web app (when hosted on HTTPS).
- Import PDF files.
- Extract selectable PDF text and reflow it into adjustable reading pages.
- Detect likely scanned/image-only PDFs and offer OCR (English OCR in this starter).
- Store imported book text and reading progress in this device's IndexedDB.
- Page forward/back, swipe navigation, keyboard navigation.
- Font size, typeface, line spacing, warm/white/night themes.
- Speech playback using voices exposed by the device/browser, with speed control.

IMPORTANT VOICE NOTE
This build uses the browser/device SpeechSynthesis engine. Android may expose natural-sounding
network or enhanced voices in its installed text-to-speech engine, but availability varies.
A true third-party cloud AI voice is NOT connected yet: that requires a secure backend and
a chosen provider/API key. Never put a private API key in app.js or any browser code.

PDF/OCR NOTE
- Text-based PDFs reflow well.
- Scanned PDFs are rendered page-by-page and recognized using Tesseract.js (English model).
- OCR accuracy depends on scan quality. Complex columns, tables, handwriting, and unusual
  fonts may need correction. Tesseract.js is an image OCR engine; PDF.js renders PDF pages
  to images before OCR.
- External libraries are loaded from CDNs, so first use and OCR need an internet connection.

HOW TO INSTALL ON YOUR ANDROID PHONE
1. Extract this ZIP on a computer or phone.
2. Upload the contents of the my_books_app folder to a static HTTPS host (for example,
   a private GitHub Pages repo or another static hosting provider).
3. Open the hosted HTTPS URL in Chrome on your Galaxy S26 Ultra.
4. Chrome menu (⋮) > Add to Home screen / Install app.
5. Open My Books from the new home-screen icon.

This is a working starter, not a Play Store APK. A hosted HTTPS address is required for
service-worker/PWA installation. No account or server-side book storage is included.

TECH REFERENCES
- PDF.js: https://github.com/mozilla/pdf.js
- Tesseract.js: https://github.com/naptha/tesseract.js
- Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API

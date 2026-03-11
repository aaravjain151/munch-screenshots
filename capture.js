const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

// App Store screenshot sizes (width x height in px)
const SIZES = {
  '6.9in':  { width: 1320, height: 2868 },   // iPhone 16 Pro Max
  '6.5in':  { width: 1284, height: 2778 },   // iPhone 14 Plus / 15 Plus
  '6.3in':  { width: 1206, height: 2622 },   // iPhone 16 Pro
  '6.1in':  { width: 1179, height: 2556 },   // iPhone 16 / 15
  '15promax': { width: 1290, height: 2796 }, // iPhone 15 Pro Max (primary)
};

const SCREENS = [
  { id: 1, file: 'screen1.html', name: 'scan-pantry' },
  { id: 2, file: 'screen2.html', name: 'cook-what-you-have' },
  { id: 3, file: 'screen3.html', name: 'personalized-recs' },
  { id: 4, file: 'screen4.html', name: 'save-favorites' },
  { id: 5, file: 'screen5.html', name: 'smart-pantry' },
  { id: 6, file: 'screen6.html', name: 'dinner-decided' },
];

async function captureScreenshots() {
  const browser = await chromium.launch();

  for (const [sizeName, { width, height }] of Object.entries(SIZES)) {
    const sizeDir = path.join(__dirname, 'output', sizeName);
    fs.mkdirSync(sizeDir, { recursive: true });

    console.log(`\n📐 Capturing ${sizeName} (${width}x${height})`);

    for (const screen of SCREENS) {
      const page = await browser.newPage();
      await page.setViewportSize({ width, height });

      const filePath = path.join(__dirname, 'src', screen.file);
      await page.goto(`file://${filePath}`);

      // Scale the 1290-wide design to fit target width
      const baseWidth = 1290;
      const baseHeight = 2796;
      const scale = width / baseWidth;

      await page.evaluate(({ scale, targetWidth, targetHeight, baseWidth, baseHeight }) => {
        document.body.style.width = baseWidth + 'px';
        document.body.style.height = baseHeight + 'px';
        document.body.style.transform = `scale(${scale})`;
        document.body.style.transformOrigin = 'top left';
        document.documentElement.style.width = targetWidth + 'px';
        document.documentElement.style.height = targetHeight + 'px';
        document.documentElement.style.overflow = 'hidden';
        const ss = document.querySelector('.screenshot');
        if (ss) {
          ss.style.width = baseWidth + 'px';
          ss.style.height = baseHeight + 'px';
        }
      }, { scale, targetWidth: width, targetHeight: height, baseWidth, baseHeight });

      await page.waitForTimeout(600);

      const outputPath = path.join(sizeDir, `${String(screen.id).padStart(2,'0')}-${screen.name}.png`);
      await page.screenshot({ path: outputPath, clip: { x: 0, y: 0, width, height } });

      console.log(`  ✓ Screen ${screen.id}: ${screen.name}`);
      await page.close();
    }
  }

  await browser.close();
  console.log('\n✅ All screenshots captured!');
  console.log(`📁 Output: ${path.join(__dirname, 'output')}`);
}

captureScreenshots().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});

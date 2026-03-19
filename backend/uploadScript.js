const fs = require('fs');
const path = require('path');

// Usage:
// 1) Start backend: `node index.js` (or your normal start command)
// 2) Run: `node uploadScript.js`
//
// Optional env vars:
// - ASSETS_DIR: folder containing category subfolders with images
// - API_BASE_URL: backend base url (default http://localhost:4000)
//
// Example:
// ASSETS_DIR="D:\WATCH\PROJECT ASSETS" API_BASE_URL="http://localhost:4000" node uploadScript.js

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:4000';
const ASSETS_DIR = process.env.ASSETS_DIR || 'd:\\WATCH\\PROJECT ASSETS';

// Map folder names -> categories used by your frontend routes/filters
const CATEGORY_MAP = {
  amoled: 'Amoled',
  dail: 'dial',
  squar: 'smartwatch',
};

function isImageFile(filename) {
  return /\.(jpg|jpeg|png|webp)$/i.test(filename);
}

function contentTypeFor(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

async function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    throw new Error(`ASSETS_DIR not found: ${ASSETS_DIR}`);
  }

  const categoryDirs = fs
    .readdirSync(ASSETS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  if (categoryDirs.length === 0) {
    console.log(`No category folders found inside: ${ASSETS_DIR}`);
    return;
  }

  for (const category of categoryDirs) {
    const mappedCategory = CATEGORY_MAP[category] || category;
    const dirPath = path.join(ASSETS_DIR, category);
    const files = fs.readdirSync(dirPath).filter(isImageFile);
    console.log(`Found ${files.length} images in folder: ${category} -> category: ${mappedCategory}`);

    for (const file of files) {
      const filePath = path.join(dirPath, file);

      try {
        const fileBuffer = fs.readFileSync(filePath);
        const blob = new Blob([fileBuffer], { type: contentTypeFor(file) });
        const formData = new FormData();
        // Node's FormData supports passing filename as the 3rd arg.
        formData.append('product', blob, file);

        const uploadRes = await fetch(`${API_BASE_URL}/upload`, {
          method: 'POST',
          body: formData,
        });

        const uploadContentType = uploadRes.headers.get('content-type') || '';
        if (!uploadContentType.includes('application/json')) {
          const text = await uploadRes.text();
          console.error(`Failed to upload (non-JSON). file=${file} response=`, text.substring(0, 200));
          continue;
        }

        const uploadData = await uploadRes.json();
        if (!uploadData?.success) {
          console.error(`Failed to upload image. file=${file} response=`, uploadData);
          continue;
        }

        const imageUrl = uploadData.image_url;

        // Basic metadata from filename (you can replace with your own pricing/details)
        const oldPrice = Math.floor(Math.random() * 50) + 1000;
        const newPrice = Math.max(1, oldPrice - (Math.floor(Math.random() * 200) + 100));
        const niceName = file
          .replace(/\.(jpeg|jpg|png|webp)$/i, '')
          .replace(/[_-]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 80);

        const addProductBody = {
          name: niceName,
          image: imageUrl,
          category: mappedCategory,
          new_price: newPrice,
          old_price: oldPrice,
        };

        const addRes = await fetch(`${API_BASE_URL}/addproduct`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(addProductBody),
        });

        const addContentType = addRes.headers.get('content-type') || '';
        const addData = addContentType.includes('application/json') ? await addRes.json() : { success: false };

        if (addData?.success) {
          console.log(`Added product: ${niceName} (${mappedCategory})`);
        } else {
          const text = addContentType.includes('application/json') ? JSON.stringify(addData) : await addRes.text();
          console.error(`Failed to add product: ${niceName} (${mappedCategory}). response=`, text.substring(0, 200));
        }
      } catch (err) {
        console.error(`Error processing ${file} (${mappedCategory}):`, err?.message || err);
      }
    }
  }
}

main().catch(console.error);

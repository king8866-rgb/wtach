const mongoose = require('mongoose');

// Matches your backend `index.js`
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/abdullah';

const Product = mongoose.model(
  'Product',
  new mongoose.Schema(
    {
      id: { type: Number, required: true },
      name: { type: String, required: true },
      image: { type: String, required: true },
      category: { type: String, required: true },
      new_price: { type: Number },
      old_price: { type: Number },
      date: { type: Date, default: Date.now },
      avilable: { type: Boolean, default: true },
    },
    { collection: 'products' }
  )
);

const CATEGORY_MAP = {
  amoled: 'Amoled',
  dail: 'dial',
  squar: 'smartwatch',
};

async function main() {
  await mongoose.connect(MONGO_URI);

  const ops = Object.entries(CATEGORY_MAP);
  for (const [from, to] of ops) {
    const res = await Product.updateMany({ category: from }, { $set: { category: to } });
    console.log(`Updated category ${from} -> ${to}: matched=${res.matchedCount} modified=${res.modifiedCount}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});


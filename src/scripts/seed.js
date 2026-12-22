import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import CompatibilityRule from '../models/CompatibilityRule.js';
import StorefrontContent from '../models/StorefrontContent.js';
import Article from '../models/Article.js';
import StoreSettings from '../models/StoreSettings.js';
import Coupon from '../models/Coupon.js';

// Illustrative catalog for local development. Prices and specifications are examples.
const categories = [
  ['Laptop', 'laptop'], ['Desktop', 'desktop'], ['Components', 'components'],
  ['Accessories', 'accessories'], ['Monitor', 'monitor'], ['Gaming', 'gaming'],
  ['Phone & Tablet', 'phone-tablet'], ['Networking', 'networking'],
  ['Office Equipment', 'office-equipment'], ['Gadgets', 'gadgets'],
  ['Cameras', 'cameras'], ['TV & Sound', 'audio'], ['Power', 'power'],
  ['Security', 'security'], ['Appliances', 'appliances'], ['Software', 'software'], ['Servers', 'servers']
];
const attributes = {
  laptop: [
    { key: 'RAM', label: 'Memory', type: 'select', options: ['16 GB', '32 GB'] },
    { key: 'Display', label: 'Display', type: 'select', options: ['14 inch', '16 inch'] }
  ],
  monitor: [
    { key: 'Panel', label: 'Panel', type: 'select', options: ['IPS'] },
    { key: 'Refresh rate', label: 'Refresh rate', type: 'select', options: ['100 Hz', '165 Hz'] }
  ],
  components: [{ key: 'Socket', label: 'Socket', type: 'select', options: ['AM5', 'LGA1700'] }]
};
const products = [
  ['AeroBook 14 Pro', 'aerobook-14-pro', 'NB-1401', 'Aero', 'laptop', 'laptop', 98500, 89900, 12, true, true, { Processor: 'Core Ultra 5', RAM: '16 GB', Storage: '512 GB SSD', Display: '14 inch' }],
  ['Vision 27 QHD Monitor', 'vision-27-qhd', 'MN-2701', 'Vision', 'monitor', 'monitor', 36500, 32900, 18, true, true, { Resolution: '2560 × 1440', 'Refresh rate': '165 Hz', Panel: 'IPS' }],
  ['Studio Wireless Headphones', 'studio-wireless-headphones', 'AU-1101', 'Studio', 'accessories', 'headphones', 12900, 10900, 24, true, true, { Connectivity: 'Bluetooth', Battery: '40 hours' }],
  ['Pulse TKL Mechanical Keyboard', 'pulse-tkl-keyboard', 'KB-8101', 'Pulse', 'gaming', 'keyboard', 8900, 7900, 30, true, true, { Layout: 'TKL', Switch: 'Mechanical', Connectivity: 'USB' }],
  ['Forge Gaming Desktop', 'forge-gaming-desktop', 'DT-3101', 'Forge', 'desktop', 'desktop', 145000, 134500, 8, true, false, { Processor: 'Ryzen 7', RAM: '32 GB', Storage: '1 TB SSD' }],
  ['AeroBook 16 Creator', 'aerobook-16-creator', 'NB-1602', 'Aero', 'laptop', 'laptop', 149000, 139000, 7, false, true, { Processor: 'Core Ultra 7', RAM: '32 GB', Display: '16 inch' }],
  ['Vision 24 Office Monitor', 'vision-24-office', 'MN-2402', 'Vision', 'monitor', 'monitor', 19800, 18500, 16, false, false, { Resolution: '1920 × 1080', 'Refresh rate': '100 Hz', Panel: 'IPS' }],
  ['Pulse Wireless Keyboard', 'pulse-wireless-keyboard', 'KB-6102', 'Pulse', 'accessories', 'keyboard', 6500, 5900, 20, false, true, { Layout: 'Full size', Connectivity: 'Bluetooth' }],
  ['Studio Air Headset', 'studio-air-headset', 'AU-1102', 'Studio', 'gaming', 'headphones', 8500, 8500, 11, false, false, { Connectivity: 'USB', Microphone: 'Detachable' }],
  ['Forge Compact Desktop', 'forge-compact-desktop', 'DT-3102', 'Forge', 'desktop', 'desktop', 79500, 74500, 6, false, false, { Processor: 'Ryzen 5', RAM: '16 GB', Storage: '512 GB SSD' }],
  ['Core 5 Desktop Processor', 'core-5-processor', 'CPU-5101', 'Core', 'components', 'cpu', 26500, 24900, 15, false, false, { Socket: 'LGA1700', Cores: '14' }, 'cpu'],
  ['Atlas B760 Motherboard', 'atlas-b760-motherboard', 'MB-7601', 'Atlas', 'components', 'motherboard', 22100, 20900, 12, false, false, { Socket: 'LGA1700', 'Memory type': 'DDR5' }, 'motherboard'],
  ['Ryzen 5 Desktop Processor', 'ryzen-5-processor', 'CPU-5202', 'Ryzen', 'components', 'cpu', 23800, 22800, 13, false, false, { Socket: 'AM5', Cores: '6' }, 'cpu'],
  ['Atlas B650 Motherboard', 'atlas-b650-motherboard', 'MB-6501', 'Atlas', 'components', 'motherboard', 24900, 23500, 10, false, false, { Socket: 'AM5', 'Memory type': 'DDR5' }, 'motherboard'],
  ['Atlas DDR5 16 GB Kit', 'atlas-ddr5-kit', 'RAM-1601', 'Atlas', 'components', 'memory', 7800, 7200, 22, false, false, { 'Memory type': 'DDR5', Capacity: '16 GB' }, 'memory']
];

try {
  await connectDatabase();
  const categoryIds = {};
  for (const [position, [name, slug]] of categories.entries()) {
    const category = await Category.findOneAndUpdate({ slug }, { $setOnInsert: { name, slug, position, active: true, attributes: attributes[slug] || [] } }, { upsert: true, new: true });
    categoryIds[slug] = category._id;
  }
  for (const [title, slug, sku, brand, category, image, regularPrice, sellingPrice, stock, featured, bestSeller, specifications, componentType] of products) {
    await Product.updateOne({ sku }, { $setOnInsert: {
      title, slug, sku, brand, category: categoryIds[category],
      images: ['/images/' + image + '.svg'], regularPrice, sellingPrice, stock,
      featured, bestSeller, active: true, specifications, componentType,
      warranty: '1 year', description: title + ' for everyday computing and entertainment.'
    } }, { upsert: true });
  }
  for (const rule of [
    { leftType: 'cpu', rightType: 'motherboard', leftKey: 'Socket', rightKey: 'Socket', label: 'Processor and motherboard sockets must match.' },
    { leftType: 'memory', rightType: 'motherboard', leftKey: 'Memory type', rightKey: 'Memory type', label: 'Memory and motherboard types must match.' }
  ]) {
    await CompatibilityRule.updateOne({ leftType: rule.leftType, rightType: rule.rightType }, { $setOnInsert: rule }, { upsert: true });
  }
  await StorefrontContent.updateOne({ key: 'home' }, { $setOnInsert: {
    key: 'home',
    hero: { eyebrow: 'THE TECHORION EDIT', title: 'Power your\nnext move.', description: 'Discover laptops, components and accessories built for every kind of setup.', linkLabel: 'Shop laptops', link: '/products?category=laptop', image: '/images/laptop.svg' },
    sections: [
      { title: 'Featured products', subtitle: 'CURATED PICKS', source: 'featured', enabled: true },
      { title: 'Best sellers', subtitle: 'POPULAR CHOICES', source: 'bestSeller', enabled: true },
      { title: 'Special offers', subtitle: 'ON DISCOUNT', source: 'discount', enabled: true },
      { title: 'New arrivals', subtitle: 'LATEST IN STORE', source: 'newest', enabled: true }
    ]
  } }, { upsert: true });
  await Article.updateOne({ slug: 'choosing-a-monitor' }, { $setOnInsert: {
    title: 'Choosing a monitor', slug: 'choosing-a-monitor', kind: 'blog', published: true, publishedAt: new Date(),
    summary: 'A quick guide to resolution, refresh rate and panel types.',
    body: 'Start with your workspace and the distance from your screen. A higher resolution can provide more room for documents and creative work.\n\nRefresh rate describes how often the display updates each second. Consider your applications and graphics hardware when choosing a rate.\n\nPanel types differ in viewing angles, contrast and response characteristics.'
  } }, { upsert: true });
  await StoreSettings.updateOne({ key: 'store' }, { $setOnInsert: { key: 'store', deliveryCharge: 80 } }, { upsert: true });
  await Coupon.updateOne({ code: 'TECH10' }, { $setOnInsert: { code: 'TECH10', type: 'percent', value: 10, minimumSubtotal: 5000, active: true } }, { upsert: true });
  console.log('Illustrative catalog seeded. Existing records were preserved.');
} finally {
  await mongoose.disconnect();
}

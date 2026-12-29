import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import CompatibilityRule from '../models/CompatibilityRule.js';

// Sample catalog data for local PC Builder development. Replace with verified
// supplier listings and current prices before using this as a live shop catalog.
const products = [
  { title: 'Atlas DDR5 32 GB Memory Kit', slug: 'atlas-ddr5-32gb-memory-kit', sku: 'BUILD-RAM-3201', brand: 'Atlas', componentType: 'memory', regularPrice: 14500, sellingPrice: 13200, specifications: { 'Memory type': 'DDR5', Capacity: '32 GB', 'Memory speed': '6000 MT/s', Form: 'DIMM' } },
  { title: 'Atlas DDR4 16 GB Memory Kit', slug: 'atlas-ddr4-16gb-memory-kit', sku: 'BUILD-RAM-1602', brand: 'Atlas', componentType: 'memory', regularPrice: 6900, sellingPrice: 6200, specifications: { 'Memory type': 'DDR4', Capacity: '16 GB', 'Memory speed': '3200 MT/s', Form: 'DIMM' } },
  { title: 'Forge Radeon RX 7600 8 GB Graphics Card', slug: 'forge-radeon-rx-7600-8gb', sku: 'BUILD-GPU-7601', brand: 'Forge', componentType: 'gpu', regularPrice: 46500, sellingPrice: 43900, specifications: { GPU: 'Radeon RX 7600', 'Memory': '8 GB GDDR6', Interface: 'PCIe 4.0 x8', 'Recommended PSU': '550 W', Length: '270 mm' } },
  { title: 'Forge GeForce RTX 4060 8 GB Graphics Card', slug: 'forge-geforce-rtx-4060-8gb', sku: 'BUILD-GPU-4061', brand: 'Forge', componentType: 'gpu', regularPrice: 52500, sellingPrice: 49900, specifications: { GPU: 'GeForce RTX 4060', 'Memory': '8 GB GDDR6', Interface: 'PCIe 4.0 x8', 'Recommended PSU': '550 W', Length: '250 mm' } },
  { title: 'Atlas 1 TB NVMe Gen4 SSD', slug: 'atlas-1tb-nvme-gen4-ssd', sku: 'BUILD-SSD-1001', brand: 'Atlas', componentType: 'storage', regularPrice: 11500, sellingPrice: 10200, specifications: { Capacity: '1 TB', Type: 'NVMe SSD', Interface: 'PCIe 4.0 x4', 'Form factor': 'M.2 2280' } },
  { title: 'Atlas 2 TB NVMe Gen4 SSD', slug: 'atlas-2tb-nvme-gen4-ssd', sku: 'BUILD-SSD-2001', brand: 'Atlas', componentType: 'storage', regularPrice: 19800, sellingPrice: 17900, specifications: { Capacity: '2 TB', Type: 'NVMe SSD', Interface: 'PCIe 4.0 x4', 'Form factor': 'M.2 2280' } },
  { title: 'Volt 650 W 80 Plus Bronze Power Supply', slug: 'volt-650w-bronze-power-supply', sku: 'BUILD-PSU-6501', brand: 'Volt', componentType: 'psu', regularPrice: 9800, sellingPrice: 8900, specifications: { Wattage: '650 W', Efficiency: '80 Plus Bronze', Modular: 'Non-modular', 'Form factor': 'ATX' } },
  { title: 'Volt 750 W 80 Plus Gold Power Supply', slug: 'volt-750w-gold-power-supply', sku: 'BUILD-PSU-7501', brand: 'Volt', componentType: 'psu', regularPrice: 15900, sellingPrice: 14500, specifications: { Wattage: '750 W', Efficiency: '80 Plus Gold', Modular: 'Semi-modular', 'Form factor': 'ATX' } },
  { title: 'Forge Airflow ATX Mid Tower Case', slug: 'forge-airflow-atx-mid-tower-case', sku: 'BUILD-CASE-ATX1', brand: 'Forge', componentType: 'case', regularPrice: 12500, sellingPrice: 11200, specifications: { 'Form factor': 'Mid tower', 'Motherboard support': 'ATX, Micro-ATX, Mini-ITX', 'GPU clearance': '340 mm', 'Cooler clearance': '165 mm', 'Included fans': '3' } },
  { title: 'Forge Compact Micro-ATX Case', slug: 'forge-compact-matx-case', sku: 'BUILD-CASE-MATX1', brand: 'Forge', componentType: 'case', regularPrice: 7900, sellingPrice: 7100, specifications: { 'Form factor': 'Micro-ATX tower', 'Motherboard support': 'Micro-ATX, Mini-ITX', 'GPU clearance': '300 mm', 'Cooler clearance': '160 mm', 'Included fans': '2' } },
  { title: 'Core Tower Air CPU Cooler', slug: 'core-tower-air-cpu-cooler', sku: 'BUILD-COOLER-AIR1', brand: 'Core', componentType: 'cooler', regularPrice: 5200, sellingPrice: 4600, specifications: { Type: 'Air cooler', Sockets: 'AM5, AM4, LGA1700', Height: '155 mm', TDP: '180 W' } },
  { title: 'Core 240 mm Liquid CPU Cooler', slug: 'core-240mm-liquid-cpu-cooler', sku: 'BUILD-COOLER-AIO1', brand: 'Core', componentType: 'cooler', regularPrice: 12900, sellingPrice: 11700, specifications: { Type: '240 mm liquid cooler', Sockets: 'AM5, AM4, LGA1700', Radiator: '240 mm', TDP: '250 W' } }
];

try {
  await connectDatabase();
  const category = await Category.findOne({ slug: 'components', active: true });
  if (!category) throw new Error('Missing active components category. Run npm run seed first.');
  let inserted = 0;
  for (const product of products) {
    const result = await Product.updateOne({ sku: product.sku }, { $setOnInsert: {
      ...product, category: category._id, images: ['/images/cpu.svg'], regularPrice: product.regularPrice,
      stock: 10, active: true, featured: false, bestSeller: false, warranty: '1 year',
      description: `Illustrative demo listing for ${product.title}. Verify the specifications, availability and price against a supplier before publishing.`
    } }, { upsert: true });
    inserted += result.upsertedCount;
  }
  const rules = [
    { leftType: 'case', rightType: 'motherboard', leftKey: 'Motherboard support', rightKey: 'General | Form Factor', label: 'The case must support the motherboard form factor.' },
    { leftType: 'cooler', rightType: 'cpu', leftKey: 'Sockets', rightKey: 'Socket', label: 'The CPU cooler must support the processor socket.' }
  ];
  for (const rule of rules) await CompatibilityRule.updateOne({ leftType: rule.leftType, rightType: rule.rightType }, { $setOnInsert: rule }, { upsert: true });
  console.log(`PC Builder sample parts inserted: ${inserted}; checked: ${products.length}`);
} catch (error) {
  console.error('PC Builder seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

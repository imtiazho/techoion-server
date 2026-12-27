import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { generateDemoImage } from './demoImages.js';

const richProducts = [
  {
    title: 'AeroBook Creator 16 Detailed Demo', slug: 'aerobook-creator-16-rich-demo', sku: 'RICH-LAPTOP-001', brand: 'Aero', category: 'laptop', type: 'laptop',
    regularPrice: 158000, sellingPrice: 149000, stock: 8, warranty: '2 years',
    specifications: {
      Processor: 'Core Ultra 7 155H', RAM: '32 GB LPDDR5X', Storage: '1 TB NVMe SSD', Display: '16 inch 2.5K OLED',
      'General | Model': 'Creator 16 R1', 'General | Operating System': 'Windows 11 Home', 'General | Color': 'Space Gray',
      'Processor | CPU Model': 'Intel Core Ultra 7 155H', 'Processor | Cores / Threads': '16 cores / 22 threads', 'Processor | Max Frequency': '4.8 GHz',
      'Memory | Memory Type': 'LPDDR5X', 'Memory | Memory Speed': '7467 MT/s', 'Memory | Maximum Memory': '32 GB',
      'Storage | Drive Interface': 'PCIe 4.0 NVMe', 'Storage | Expansion Slot': '1 × M.2',
      'Display | Screen Size': '16 inch', 'Display | Resolution': '2560 × 1600', 'Display | Panel Type': 'OLED', 'Display | Refresh Rate': '120 Hz', 'Display | Brightness': '400 nits', 'Display | Color Coverage': '100% DCI-P3',
      'Graphics | Graphics Type': 'Integrated Arc Graphics', 'Camera & Audio | Webcam': '1080p with dual microphones',
      'Connectivity | Wi-Fi': 'Wi-Fi 6E', 'Connectivity | Bluetooth': 'Bluetooth 5.3', 'Connectivity | Ports': '2 × USB-C, 2 × USB-A, HDMI, audio jack',
      'Battery & Power | Battery': '76 Wh', 'Battery & Power | Adapter': '100 W USB-C', 'Physical | Weight': '1.85 kg', 'Physical | Dimensions': '354 × 246 × 18 mm'
    }, highlights: ['16-inch 2.5K OLED display', 'Intel Core Ultra 7 processor', '32 GB LPDDR5X memory', '1 TB NVMe storage']
  },
  {
    title: 'Vision UltraWide 34 QHD Detailed Demo', slug: 'vision-ultrawide-34-rich-demo', sku: 'RICH-MONITOR-001', brand: 'Vision', category: 'monitor', type: 'monitor',
    regularPrice: 78000, sellingPrice: 69900, stock: 9, warranty: '3 years',
    specifications: {
      Panel: 'VA', Resolution: '3440 × 1440 (UWQHD)', 'Refresh rate': '144 Hz', Display: '34 inch curved',
      'General | Model': 'UltraWide 34 QHD', 'General | Color': 'Matte Black', 'Display | Screen Size': '34 inch', 'Display | Aspect Ratio': '21:9', 'Display | Curvature': '1800R', 'Display | Panel Type': 'VA', 'Display | Resolution': '3440 × 1440', 'Display | Refresh Rate': '144 Hz', 'Display | Response Time': '5 ms GTG', 'Display | Brightness': '300 cd/m²', 'Display | Contrast Ratio': '4000:1', 'Display | Color Gamut': '99% sRGB', 'Display | HDR': 'HDR10',
      'Video Features | Adaptive Sync': 'FreeSync Premium', 'Video Features | Picture Modes': 'Standard, Game, Cinema, Reader',
      'Connectivity | HDMI': '2 × HDMI 2.0', 'Connectivity | DisplayPort': '1 × DisplayPort 1.4', 'Connectivity | USB-C': 'USB-C data and 65 W power delivery', 'Connectivity | Audio Out': '3.5 mm headphone jack',
      'Stand & Mount | Tilt': '-5° to 20°', 'Stand & Mount | VESA': '100 × 100 mm', 'Power | Adapter': 'External power adapter', 'Physical | Weight': '7.8 kg with stand', 'Physical | Color': 'Black'
    }, highlights: ['34-inch UWQHD curved panel', '144 Hz refresh rate', '99% sRGB color coverage', 'USB-C with 65 W power delivery']
  },
  {
    title: 'Forge Gaming Desktop Detailed Demo', slug: 'forge-gaming-desktop-rich-demo', sku: 'RICH-DESKTOP-001', brand: 'Forge', category: 'desktop', type: 'desktop',
    regularPrice: 189000, sellingPrice: 179000, stock: 5, warranty: '1 year',
    specifications: {
      Processor: 'Ryzen 7 7700', RAM: '32 GB DDR5', Storage: '1 TB NVMe SSD',
      'General | System Type': 'Gaming desktop tower', 'General | Operating System': 'Windows 11 Home', 'General | Case Color': 'Black',
      'Processor | Model': 'AMD Ryzen 7 7700', 'Processor | Cores / Threads': '8 cores / 16 threads', 'Processor | Base / Boost': '3.8 / 5.3 GHz',
      'Motherboard | Chipset': 'B650', 'Motherboard | Socket': 'AM5', 'Motherboard | Memory Support': 'DDR5',
      'Memory | Capacity': '32 GB (2 × 16 GB)', 'Memory | Type / Speed': 'DDR5 6000 MT/s', 'Memory | Upgrade Slots': '2 DIMM slots available',
      'Graphics | GPU': 'GeForce RTX 5070 12 GB', 'Graphics | Outputs': '3 × DisplayPort, 1 × HDMI',
      'Storage | Primary Drive': '1 TB PCIe 4.0 NVMe SSD', 'Storage | Additional Bays': '2 × M.2, 2 × SATA',
      'Cooling | CPU Cooler': 'Tower air cooler', 'Cooling | Case Fans': '4 × 120 mm',
      'Power | PSU': '750 W 80 Plus Gold', 'Connectivity | LAN': '2.5 Gigabit Ethernet', 'Connectivity | Wi-Fi': 'Wi-Fi 6E', 'Connectivity | Bluetooth': 'Bluetooth 5.3',
      'Front I/O | Ports': '2 × USB-A, 1 × USB-C, audio', 'Rear I/O | Ports': 'USB, HDMI, DisplayPort, LAN, audio', 'Physical | Dimensions': '460 × 230 × 450 mm'
    }, highlights: ['Ryzen 7 8-core processor', 'GeForce RTX graphics', '32 GB DDR5 memory', '750 W 80 Plus Gold power supply']
  },
  {
    title: 'Atlas B650 Creator Motherboard Detailed Demo', slug: 'atlas-b650-creator-rich-demo', sku: 'RICH-MOTHERBOARD-001', brand: 'Atlas', category: 'components', type: 'motherboard', componentType: 'motherboard',
    regularPrice: 28500, sellingPrice: 26900, stock: 12, warranty: '3 years',
    specifications: {
      Socket: 'AM5', 'Memory type': 'DDR5',
      'General | Model': 'B650 Creator WiFi', 'General | Form Factor': 'ATX', 'General | Chipset': 'AMD B650',
      'Processor | CPU Socket': 'AMD AM5', 'Processor | Supported Series': 'Ryzen 7000 / 8000 / 9000 Series',
      'Memory | Memory Type': 'DDR5', 'Memory | DIMM Slots': '4', 'Memory | Maximum Capacity': '192 GB', 'Memory | Supported Speed': 'Up to 7600 MT/s (OC)',
      'Expansion | PCIe x16': '1 × PCIe 4.0 x16', 'Expansion | PCIe x1': '2 × PCIe 3.0 x1',
      'Storage | M2 Slots': '3 × M.2', 'Storage | SATA Ports': '4 × SATA 6 Gb/s',
      'Connectivity | Wi-Fi': 'Wi-Fi 6E', 'Connectivity | Bluetooth': 'Bluetooth 5.3', 'Connectivity | LAN': '2.5 Gb Ethernet',
      'Rear I/O | USB': '1 × USB-C, 7 × USB-A', 'Rear I/O | Display Outputs': 'HDMI, DisplayPort', 'Rear I/O | Audio': '3 × audio jacks',
      'Internal I/O | Headers': 'USB 3.2, USB 2.0, RGB, fan headers', 'Physical | Dimensions': '305 × 244 mm', 'Warranty | Coverage': '3 years'
    }, highlights: ['AMD AM5 socket', 'Four DDR5 memory slots', 'Three M.2 storage slots', 'Wi-Fi 6E and 2.5 Gb Ethernet']
  },
  {
    title: 'Pulse Mechanical Keyboard Pro Detailed Demo', slug: 'pulse-mechanical-keyboard-pro-rich-demo', sku: 'RICH-KEYBOARD-001', brand: 'Pulse', category: 'accessories', type: 'keyboard',
    regularPrice: 11900, sellingPrice: 9990, stock: 18, warranty: '1 year',
    specifications: {
      Connectivity: 'USB-C wired', Layout: 'TKL', Switch: 'Hot-swappable mechanical',
      'General | Model': 'Mechanical Keyboard Pro', 'General | Layout': 'Tenkeyless 87-key', 'General | Color': 'Graphite',
      'Keys | Switch Type': 'Hot-swappable linear mechanical', 'Keys | Switch Life': 'Up to 50 million presses', 'Keys | Keycaps': 'Double-shot PBT', 'Keys | N-Key Rollover': 'Full N-key rollover',
      'Connectivity | Connection': 'USB-C wired', 'Connectivity | Cable': 'Detachable 1.8 m cable', 'Connectivity | Polling Rate': '1000 Hz',
      'Lighting | Backlight': 'Per-key RGB', 'Lighting | Effects': 'Multiple onboard effects',
      'Compatibility | Operating Systems': 'Windows, macOS, Linux', 'Compatibility | Software': 'Optional desktop configuration utility',
      'Physical | Dimensions': '360 × 135 × 38 mm', 'Physical | Weight': '780 g', 'Warranty | Coverage': '1 year'
    }, highlights: ['87-key tenkeyless layout', 'Hot-swappable switches', 'Per-key RGB backlight', 'Detachable USB-C cable']
  }
];

try {
  await connectDatabase();
  const categories = await Category.find({ slug: { $in: [...new Set(richProducts.map(item => item.category))] }, active: true }).lean();
  const categoryIds = new Map(categories.map(category => [category.slug, category._id]));
  const missing = [...new Set(richProducts.map(item => item.category))].filter(slug => !categoryIds.has(slug));
  if (missing.length) throw new Error('Missing categories: ' + missing.join(', '));
  let inserted = 0;
  for (const [index, item] of richProducts.entries()) {
    const image = await generateDemoImage(item, index);
    const fields = { ...item, category: categoryIds.get(item.category), images: [image], featured: false, bestSeller: false, active: true,
      description: `Illustrative demo listing for ${item.title}. Product specifications and prices are sample values for local catalog development.` };
    const result = await Product.updateOne({ sku: item.sku }, { $setOnInsert: fields }, { upsert: true });
    inserted += result.upsertedCount;
  }
  console.log(`Rich-spec demo products added: ${inserted}; rich products checked: ${richProducts.length}`);
} catch (error) {
  console.error('Rich specification seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

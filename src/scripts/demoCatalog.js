// Illustrative products for local storefront demonstrations.
const definitions = {
  laptop: {
    brands: ['Aero', 'Nova', 'Vertex'], type: 'laptop', price: 42000,
    models: ['Air 13', 'Studio 14', 'Book 15', 'Creator 16', 'Lite 14', 'Pro 15', 'Flex 13', 'Vision 16', 'Note 14', 'Edge 15'],
    specs: { Processor: ['Core 3', 'Ryzen 5', 'Core Ultra 5'], RAM: ['8 GB', '16 GB', '32 GB'], Storage: ['256 GB SSD', '512 GB SSD', '1 TB SSD'], Display: ['13 inch', '14 inch', '15.6 inch'] }
  },
  desktop: {
    brands: ['Forge', 'Nova', 'Vertex'], type: 'desktop', price: 38000,
    models: ['Compact S', 'Office Tower', 'Gaming One', 'Creator Tower', 'Mini Station', 'Studio PC', 'Performance X', 'Home Tower', 'Workstation R', 'Gaming Pro'],
    specs: { Processor: ['Core 5', 'Ryzen 5', 'Core 7'], RAM: ['16 GB', '32 GB', '64 GB'], Storage: ['512 GB SSD', '1 TB SSD', '2 TB SSD'] }
  },
  components: {
    brands: ['Atlas', 'Core', 'Forge'], type: 'cpu', price: 6500,
    models: ['CPU 6 Core', 'B650 Board', 'DDR5 32 GB Kit', 'CPU 8 Core', 'B760 Board', 'DDR5 64 GB Kit', 'CPU 12 Core', 'X670 Board', 'DDR5 16 GB Kit', 'CPU 4 Core'],
    visuals: ['cpu', 'motherboard', 'memory'], components: ['cpu', 'motherboard', 'memory'],
    specs: { Socket: ['AM5', 'LGA1700', 'AM5'], 'Memory type': ['DDR5'], Capacity: ['16 GB', '32 GB', '64 GB'] }
  },
  accessories: {
    brands: ['Pulse', 'Studio', 'Atlas'], type: 'mouse', price: 1200,
    models: ['Silent Mouse', 'Wireless Keyboard', 'USB Headset', 'Precision Mouse', 'Compact Keyboard', 'Audio Headphones', 'Travel Mouse', 'Desk Keyboard', 'Studio Headset', 'Office Mouse'],
    visuals: ['mouse', 'keyboard', 'headphones'],
    specs: { Connectivity: ['USB', 'Bluetooth', '2.4 GHz'], Color: ['Graphite', 'Silver', 'White'], Warranty: ['1 year', '2 years'] }
  },
  monitor: {
    brands: ['Vision', 'Pixel', 'Vertex'], type: 'monitor', price: 12500,
    models: ['Screen 22', 'Office 24', 'Gaming 27', 'Creator 32', 'UltraWide 29', 'QHD 27', 'Studio 24', 'Display 34', 'Gaming 24', 'Pro 32'],
    specs: { Panel: ['IPS', 'VA'], Resolution: ['1920 × 1080', '2560 × 1440', '3840 × 2160'], 'Refresh rate': ['100 Hz', '165 Hz', '75 Hz'] }
  },
  gaming: {
    brands: ['Pulse', 'Forge', 'Arc'], type: 'gamepad', price: 2800,
    models: ['Wireless Pad', 'RGB Keyboard', 'Gaming Headset', 'Pro Controller', 'TKL Keyboard', 'Arena Headset', 'Classic Pad', 'Mechanical Board', 'Surround Headset', 'Bluetooth Pad'],
    visuals: ['gamepad', 'keyboard', 'headphones'],
    specs: { Connectivity: ['Bluetooth', 'USB', '2.4 GHz'], Platform: ['PC', 'PC and mobile', 'Console'], Color: ['Graphite', 'White', 'Blue'] }
  },
  'phone-tablet': {
    brands: ['Nova', 'Pixel', 'Aero'], type: 'phone', price: 12500,
    models: ['Phone A1', 'Phone S2', 'Tab 10', 'Phone Pro 5G', 'Tab Air 11', 'Phone Mini', 'Phone Z3', 'Tab 12', 'Phone Max', 'Phone Neo'],
    visuals: ['phone', 'phone', 'tablet', 'phone', 'tablet', 'phone', 'phone', 'tablet', 'phone', 'phone'],
    specs: { RAM: ['6 GB', '8 GB', '12 GB'], Storage: ['128 GB', '256 GB', '512 GB'], Display: ['6.5 inch', '6.8 inch', '10.1 inch'] }
  },
  networking: {
    brands: ['Linkway', 'Atlas', 'Nova'], type: 'router', price: 2200,
    models: ['Home AX1800', 'Dual Band AC1200', 'Mesh M2', 'Gigabit 8 Port', 'Home AX3000', 'Mesh M3', 'Office 16 Port', 'Travel WiFi', 'Dual Band AX5400', 'Gigabit 5 Port'],
    visuals: ['router', 'router', 'mesh', 'switch', 'router', 'mesh', 'switch', 'router', 'router', 'switch'],
    specs: { Speed: ['1200 Mbps', '1800 Mbps', '3000 Mbps'], Connectivity: ['Dual band', 'Gigabit Ethernet', 'Mesh'], Ports: ['4', '8', '16'] }
  },
  'office-equipment': {
    brands: ['Paperline', 'OfficePro', 'Atlas'], type: 'printer', price: 8500,
    models: ['Ink 100', 'Laser 220', 'Scan Flat 10', 'Ink Tank 300', 'Laser 410', 'Scan Pro 20', 'Office MFP 500', 'Label 120', 'Laser 620', 'Ink Tank 700'],
    visuals: ['printer', 'printer', 'scanner'],
    specs: { Function: ['Print', 'Print and scan', 'Scan'], Connectivity: ['USB', 'Wi-Fi', 'Ethernet'], Format: ['A4', 'A4', 'A3'] }
  },
  gadgets: {
    brands: ['Orbit', 'Nova', 'Studio'], type: 'watch', price: 2500,
    models: ['Watch S1', 'Pocket Speaker', 'Fit Band 2', 'Watch Pro', 'Mini Speaker', 'Fit Band 3', 'Watch Active', 'Travel Speaker', 'Watch Lite', 'Fit Band Max'],
    visuals: ['watch', 'speaker', 'watch'],
    specs: { Connectivity: ['Bluetooth'], Battery: ['7 days', '5 days', '12 days'], Color: ['Graphite', 'Silver', 'Blue'] }
  },
  cameras: {
    brands: ['Focus', 'Pixel', 'Vertex'], type: 'camera', price: 6500,
    models: ['Webcam FHD', 'Camera C20', 'Mirrorless M1', 'Webcam 2K', 'Camera C40', 'Action Cam A1', 'Webcam 4K', 'Mirrorless M2', 'Action Cam A2', 'Camera C60'],
    visuals: ['webcam', 'camera', 'camera'],
    specs: { Resolution: ['1080p', '4K', '2K'], Connectivity: ['USB', 'Wi-Fi', 'USB-C'], Color: ['Graphite', 'Silver'] }
  },
  audio: {
    brands: ['Studio', 'Wave', 'Orbit'], type: 'speaker', price: 3500,
    models: ['Sound Bar 100', 'Bookshelf S2', 'Portable Beat', 'Sound Bar 200', 'Studio Monitor 5', 'Party Speaker', 'Mini Beat', 'Bookshelf S4', 'Sound Bar 300', 'Portable Pro'],
    visuals: ['soundbar', 'speaker', 'speaker'],
    specs: { Output: ['20 W', '40 W', '60 W'], Connectivity: ['Bluetooth', 'AUX', 'USB'], Channels: ['2.0', '2.1', '5.1'] }
  },
  power: {
    brands: ['Volt', 'Atlas', 'Orbit'], type: 'charger', price: 950,
    models: ['USB-C 20W', 'UPS 650', 'Power Bank 10K', 'USB-C 45W', 'UPS 1000', 'Power Bank 20K', 'GaN 65W', 'UPS 1500', 'Power Bank 30K', 'USB-C 100W'],
    visuals: ['charger', 'ups', 'powerbank'],
    specs: { Type: ['Charger', 'UPS', 'Power bank'], Capacity: ['20 W', '650 VA', '10000 mAh'], Ports: ['1', '2', '3'] }
  },
  security: {
    brands: ['HomeView', 'Vision', 'Orbit'], type: 'homecamera', price: 2200,
    models: ['Indoor Cam 1', 'Video Doorbell', 'Home Sensor 2', 'Indoor Cam 2', 'Doorbell Plus', 'Home Sensor 3', 'Indoor Cam Pro', 'Doorbell Mini', 'Home Sensor Max', 'Indoor Cam Lite'],
    visuals: ['homecamera', 'doorbell', 'sensor'],
    specs: { Type: ['Indoor camera', 'Doorbell', 'Home sensor'], Connectivity: ['Wi-Fi', 'Bluetooth'], Color: ['White', 'Graphite'] }
  },
  appliances: {
    brands: ['HomeEase', 'Nova', 'Orbit'], type: 'kettle', price: 2600,
    models: ['Kettle 1.5L', 'Desk Fan 8', 'Air Purifier S', 'Kettle 1.8L', 'Desk Fan 12', 'Air Purifier M', 'Kettle Pro', 'Desk Fan 16', 'Air Purifier L', 'Kettle Mini'],
    visuals: ['kettle', 'fan', 'purifier'],
    specs: { Type: ['Kettle', 'Fan', 'Air purifier'], Power: ['800 W', '1200 W', '1500 W'], Color: ['White', 'Graphite', 'Silver'] }
  },
  software: {
    brands: ['StudioWorks', 'OfficePro', 'Nova'], type: 'software', price: 1800,
    models: ['Office Annual', 'Design Annual', 'Media Annual', 'Office Plus', 'Design Studio', 'Media Pro', 'Office Team', 'Design Team', 'Media Team', 'Office Personal'],
    specs: { License: ['Annual', 'Personal', 'Team'], Platform: ['Windows', 'macOS', 'Windows and macOS'], Seats: ['1', '3', '5'] }
  },
  servers: {
    brands: ['Vertex', 'Atlas', 'Forge'], type: 'server', price: 85000,
    models: ['Rack 1U', 'Rack 2U', 'Storage NAS 4', 'Tower S', 'Rack 4U', 'Storage NAS 6', 'Tower Pro', 'Rack 1U Plus', 'Storage NAS 8', 'Rack 2U Plus'],
    visuals: ['server', 'server', 'nas'],
    specs: { Form: ['1U', '2U', 'Tower'], RAM: ['32 GB', '64 GB', '128 GB'], Storage: ['1 TB SSD', '2 TB SSD', '4 TB SSD'] }
  }
};

export function getDemoProducts() {
  return Object.entries(definitions).flatMap(([category, definition], categoryIndex) =>
    definition.models.map((model, index) => {
      const brand = definition.brands[index % definition.brands.length];
      const type = definition.visuals ? definition.visuals[index % definition.visuals.length] : definition.type;
      const componentType = definition.components?.[index % definition.components.length];
      const sku = 'DEMO-' + String(categoryIndex + 1).padStart(2, '0') + '-' + String(index + 1).padStart(2, '0');
      const slug = (brand + '-' + model + '-' + sku).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
      const sellingPrice = Math.round(definition.price * (1 + index * 0.12) / 100) * 100;
      const regularPrice = index % 3 === 0 ? sellingPrice : Math.round(sellingPrice * 1.1 / 100) * 100;
      const specifications = Object.fromEntries(Object.entries(definition.specs).map(([key, values]) => [key, values[index % values.length]]));
      if (category === 'components') {
        if (componentType === 'cpu') {
          specifications.Socket = model.includes('B760') ? 'LGA1700' : 'AM5';
          delete specifications['Memory type']; delete specifications.Capacity;
          specifications.Cores = String(4 + index * 2);
        } else if (componentType === 'motherboard') {
          specifications.Socket = index % 2 ? 'LGA1700' : 'AM5';
          delete specifications.Capacity;
        } else {
          delete specifications.Socket;
        }
      }
      return { title: brand + ' ' + model, brand, category, sku, slug, type, componentType,
        regularPrice, sellingPrice, stock: 5 + (index * 3 + categoryIndex) % 24,
        featured: index === 1, bestSeller: index === 2 || index === 5, active: true,
        warranty: category === 'software' ? 'License support for 1 year' : '1 year',
        specifications, description: 'Illustrative demo listing for ' + brand + ' ' + model + '. Specifications and prices are sample values.' };
    })
  );
}

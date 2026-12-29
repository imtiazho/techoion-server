import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import Article from '../models/Article.js';

const articles = [
  {
    title: 'A Practical Guide to Building Your First PC',
    slug: 'building-your-first-pc',
    coverImage: '/images/journal/pc-build.svg',
    summary: 'Learn the core parts of a desktop PC and how to plan a balanced build before you buy.',
    body: `A first PC build gets easier when you plan around what you want to do. Gaming, schoolwork, creative applications and general home use can call for different balances of processor and graphics performance. Set a budget first, and leave room for the parts that matter most to your workload.\n\nThe core parts are a processor, a compatible motherboard, memory, storage, a power supply and a case. A dedicated graphics card is useful for many games and creative workloads. A cooler may be included with some processors, but check before ordering.\n\nCheck compatibility before you buy. The processor socket must match the motherboard, and the memory generation must be supported by the board. Confirm that the case supports the motherboard size, the graphics card fits inside the case, and the power supply has enough capacity and the right connectors.\n\nBuild on a clear, well-lit table. Follow the manuals, avoid forcing connectors, and check every cable before powering on. After the system starts, install the operating system, drivers and updates.`,
    kind: 'blog'
  },
  {
    title: 'How Much Memory Does Your PC Need?',
    slug: 'how-much-pc-memory-do-you-need',
    coverImage: '/images/journal/memory.svg',
    summary: 'A simple way to choose RAM capacity for everyday work, gaming and heavier creative tasks.',
    body: `Memory helps your computer keep active apps and data ready to use. The right amount depends on the programs you run together, so think about your actual workload rather than choosing a number in isolation.\n\nFor everyday browsing, documents and streaming, a modest capacity can be enough. Gaming and multitasking often benefit from more room. Large creative projects, virtual machines and specialist workloads may need still more. Check the software maker’s requirements when you have a specific app in mind.\n\nBefore buying, confirm the memory type supported by your motherboard. DDR4 and DDR5 are different generations and are not interchangeable. Check the board’s supported capacity and speed, and consider a matched kit when you want two modules.\n\nMore memory cannot fix every slowdown. A full storage drive, an older processor or a demanding graphics workload can also be the cause.`,
    kind: 'blog'
  },
  {
    title: 'SSD Basics: Capacity, Form Factor and Interface',
    slug: 'ssd-capacity-form-factor-interface',
    coverImage: '/images/journal/storage.svg',
    summary: 'What to check when choosing an SSD for a new PC or an upgrade.',
    body: `An SSD stores your operating system, apps and files. Capacity is the first practical choice: estimate what you already use, then leave headroom for new software and projects. A second drive can be added later if your motherboard and case have room.\n\nMany modern desktop SSDs use the M.2 form factor. M.2 describes the physical card shape, while NVMe and SATA describe how the drive communicates. An M.2 slot may support one or both interfaces, so check the motherboard manual before ordering.\n\nPCIe generation and drive speed can matter for large file transfers and some professional tasks. For everyday use, capacity, reliability, warranty and a compatible interface may be more useful buying factors than headline speed alone.\n\nBack up important files. An SSD is convenient storage, but no single drive should be the only copy of work you cannot replace.`,
    kind: 'blog'
  },
  {
    title: 'Choosing a Monitor for Work and Play',
    slug: 'choosing-a-monitor-for-work-and-play',
    coverImage: '/images/journal/monitor.svg',
    summary: 'Match screen size, resolution, refresh rate and connectivity to your desk and daily use.',
    body: `Start with the space on your desk and how far you sit from the screen. A larger display can make windows easier to arrange, while a higher resolution can show more detail. Make sure your computer can drive the resolution and refresh rate you choose.\n\nRefresh rate describes how often the display updates. A higher rate can make motion look smoother, especially in games, but the computer also needs to produce enough frames to take advantage of it. For office tasks, comfort, text clarity and adjustability may matter more.\n\nCheck the ports on both the monitor and computer. HDMI and DisplayPort versions can affect available resolution and refresh rate. If you plan to connect a laptop with one cable, verify that the monitor’s USB-C port supports the video and charging features you need.\n\nIf possible, compare screens in person. Brightness, reflections, viewing angle and stand adjustment all affect how comfortable a monitor feels in your room.`,
    kind: 'blog'
  },
  {
    title: 'A Quieter, Cooler Desktop Starts with Airflow',
    slug: 'desktop-airflow-and-cooling-basics',
    coverImage: '/images/journal/cooling.svg',
    summary: 'Understand the basics of case airflow, cooler clearance and sensible fan placement.',
    body: `Good airflow gives warm air a clear path out of the case and brings cooler air toward the parts that need it. A common layout brings air in at the front and sends it out at the rear or top, but the best arrangement depends on the case and its included fans.\n\nCheck the case’s fan mounts and the cooler height limit before choosing parts. A large air cooler or graphics card needs physical clearance. Radiators also need a supported mounting position and enough space for their fans.\n\nMore fans do not automatically mean a quieter computer. Fan size, quality, speed and placement all matter. Keep cables tidy enough that they do not block the main airflow path, and clean dust filters as part of regular maintenance.\n\nIf temperatures or noise seem unusual, check that fans are connected and oriented correctly. Use the motherboard or fan maker’s instructions to set a gradual fan curve that responds to temperature.`,
    kind: 'blog'
  }
];

try {
  await connectDatabase();
  let inserted = 0;
  for (const article of articles) {
    const { coverImage, ...content } = article;
    const result = await Article.updateOne({ slug: article.slug }, {
      $set: { coverImage },
      $setOnInsert: { ...content, published: true, publishedAt: new Date() }
    }, { upsert: true });
    inserted += result.upsertedCount;
  }
  console.log(`Journal sample articles inserted: ${inserted}; checked: ${articles.length}`);
} catch (error) {
  console.error('Journal seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

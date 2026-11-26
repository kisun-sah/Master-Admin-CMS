import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { PortfolioItem } from '../models/PortfolioItem.js';
import { PortfolioCategory } from '../models/PortfolioCategory.js';

export const DEMO_PROJECTS = [
  {
    itemType: 'project',
    title: 'Voyage — Travel Booking and Tourism Platform',
    slug: 'demo-voyage-travel-booking-platform',
    category: 'Website Development',
    subcategory: 'Travel & Hospitality Platform',
    shortDescription:
      '[DEMO] End-to-end travel discovery, itinerary planning, and real-time booking platform for global tour operators.',
    fullDescription:
      '<h2>Voyage Platform Overview</h2><p>Voyage unifies multi-destination search, curated tour packages, dynamic seasonal pricing, and instant reservation confirmations inside a responsive customer portal.</p><ul><li>Real-time availability calendar and multi-currency checkout</li><li>Interactive itinerary builder with verified local guides</li><li>Integrated admin operations dashboard</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: true,
    order: 1,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Smart Itinerary Builder', description: 'Drag-and-drop multi-day travel schedules with instant pricing.', icon: 'Compass', order: 1 },
      { title: 'Instant Booking Engine', description: 'Real-time slot reservation and automated confirmation emails.', icon: 'CheckCircle', order: 2 },
    ],
    faqs: [
      { question: 'Does Voyage support multi-currency bookings?', answer: 'Yes, travelers can browse and confirm packages across multiple supported currencies.', order: 1, isActive: true },
    ],
    technicalDetails: {
      techStack: ['React.js', 'Node.js', 'Express.js', 'MongoDB'],
      hostingProvider: 'Cloud Platform',
      developmentDuration: '14 Weeks',
      clientName: 'Voyage Tours Ltd. (Demo)',
      clientIndustry: 'Travel & Tourism',
      developmentStatus: 'live',
    },
    seo: {
      metaTitle: 'Voyage — Travel Booking & Tourism Platform',
      metaDescription: 'Modern travel discovery, itinerary management, and tour reservation platform.',
      focusKeywords: ['demo', 'travel', 'booking', 'tourism'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'project',
    title: 'ShopSphere — Modern Ecommerce Platform',
    slug: 'demo-shopsphere-modern-ecommerce-platform',
    category: 'E-commerce Solutions',
    subcategory: 'Multi-Vendor E-commerce Storefront',
    shortDescription:
      '[DEMO] High-conversion omnichannel storefront featuring faceted product search, smart cart, and order tracking.',
    fullDescription:
      '<h2>ShopSphere Architecture</h2><p>Built for modern retail teams requiring fast catalog browsing, variant inventory control, promotional coupons, and streamlined fulfillment pipelines.</p><ul><li>Sub-second product filtering across attributes</li><li>Persistent cart and checkout workflow</li><li>Role-scoped merchant operations portal</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: true,
    order: 2,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Faceted Catalog Search', description: 'Filter by price, rating, category, and stock availability instantly.', icon: 'Search', order: 1 },
      { title: 'Inventory & Order Sync', description: 'Real-time SKU stock reservation during checkout.', icon: 'ShoppingBag', order: 2 },
    ],
    faqs: [
      { question: 'Can merchants manage product variants?', answer: 'Yes, size, color, and SKU inventory levels are supported natively.', order: 1, isActive: true },
    ],
    technicalDetails: {
      techStack: ['React.js', 'Tailwind CSS', 'Node.js', 'MongoDB'],
      hostingProvider: 'Cloud Platform',
      developmentDuration: '16 Weeks',
      clientName: 'ShopSphere Retail (Demo)',
      clientIndustry: 'Retail & E-commerce',
      developmentStatus: 'live',
    },
    seo: {
      metaTitle: 'ShopSphere — Modern Ecommerce Platform',
      metaDescription: 'Scalable omnichannel ecommerce storefront and fulfillment control plane.',
      focusKeywords: ['demo', 'ecommerce', 'retail', 'storefront'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'project',
    title: 'MediCare Plus — Healthcare Appointment Management',
    slug: 'demo-medicare-plus-healthcare-appointments',
    category: 'Custom ERP & CRM',
    subcategory: 'Healthcare & Clinic Scheduling Portal',
    shortDescription:
      '[DEMO] Patient-centric clinic scheduling, doctor availability calendars, and digital visit queue management.',
    fullDescription:
      '<h2>MediCare Plus System</h2><p>Simplifies outpatient scheduling across multi-specialty clinics with automated slot management, department routing, and patient reminders.</p><ul><li>Doctor roster and slot allocation engine</li><li>Patient check-in and queue status updates</li><li>Department-level analytics overview</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: false,
    order: 3,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Doctor Roster Scheduling', description: 'Manage specialist shifts, holidays, and consultation durations.', icon: 'Calendar', order: 1 },
      { title: 'Automated Visit Reminders', description: 'Reduce no-shows with timely appointment confirmations.', icon: 'Bell', order: 2 },
    ],
    faqs: [
      { question: 'Does it support multiple clinic branches?', answer: 'Yes, schedules and specialists can be segmented by location.', order: 1, isActive: true },
    ],
    technicalDetails: {
      techStack: ['React.js', 'Node.js', 'PostgreSQL'],
      hostingProvider: 'Private Cloud',
      developmentDuration: '12 Weeks',
      clientName: 'MediCare Health Network (Demo)',
      clientIndustry: 'Healthcare',
      developmentStatus: 'live',
    },
    seo: {
      metaTitle: 'MediCare Plus — Healthcare Appointment Management',
      metaDescription: 'Streamlined patient booking and doctor roster scheduling platform.',
      focusKeywords: ['demo', 'healthcare', 'appointments', 'clinic'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'project',
    title: 'EduSmart — Online Learning Management Platform',
    slug: 'demo-edusmart-online-learning-platform',
    category: 'Website Development',
    subcategory: 'EdTech & LMS Portal',
    shortDescription:
      '[DEMO] Structured course delivery, student progress tracking, quizzes, and digital certification portal.',
    fullDescription:
      '<h2>EduSmart LMS</h2><p>Empowers instructors and training academies to organize video lessons, downloadable study guides, graded assessments, and completion certificates.</p><ul><li>Modular curriculum and lesson progression tracking</li><li>Interactive quizzes with instant scoring</li><li>Instructor analytics and cohort dashboard</li></ul>',
    featuredImage: '',
    status: 'completed',
    isFeatured: false,
    order: 4,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Curriculum Builder', description: 'Organize modules, lessons, and downloadable worksheets cleanly.', icon: 'BookOpen', order: 1 },
      { title: 'Progress & Certificates', description: 'Automatic completion badges and verified certificates.', icon: 'Award', order: 2 },
    ],
    faqs: [
      { question: 'Are cohort quizzes graded automatically?', answer: 'Multiple-choice and structured assessments calculate scores automatically.', order: 1, isActive: true },
    ],
    technicalDetails: {
      techStack: ['Next.js', 'Node.js', 'MongoDB'],
      hostingProvider: 'Cloud Platform',
      developmentDuration: '10 Weeks',
      clientName: 'EduSmart Academy (Demo)',
      clientIndustry: 'Education Technology',
      developmentStatus: 'completed',
    },
    seo: {
      metaTitle: 'EduSmart — Online Learning Management Platform',
      metaDescription: 'Modern LMS portal for structured courses, quizzes, and learner progress.',
      focusKeywords: ['demo', 'edtech', 'lms', 'education'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'project',
    title: 'BuildPro — Construction and Architecture Portfolio',
    slug: 'demo-buildpro-construction-architecture-portfolio',
    category: 'Website Development',
    subcategory: 'Corporate & Engineering Showcase',
    shortDescription:
      '[DEMO] Architectural project showcase, blueprint case studies, structural specs, and client tender inquiries.',
    fullDescription:
      '<h2>BuildPro Digital Showcase</h2><p>Designed for civil engineering and architecture firms to present commercial builds, structural milestones, material specifications, and consultation requests.</p><ul><li>Before-and-after milestone gallery</li><li>Categorized residential, commercial, and infrastructure builds</li><li>Direct RFP & consultation inquiry capture</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: false,
    order: 5,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Project Blueprint Gallery', description: 'Showcase site progress, renders, and completed builds cleanly.', icon: 'Layers', order: 1 },
      { title: 'Quote & RFP Intake', description: 'Capture structured project inquiries from prospective clients.', icon: 'Inbox', order: 2 },
    ],
    faqs: [
      { question: 'Can projects be filtered by commercial vs residential?', answer: 'Yes, visitors can filter showcase case studies by category.', order: 1, isActive: true },
    ],
    technicalDetails: {
      techStack: ['React.js', 'Tailwind CSS', 'Express.js', 'MongoDB'],
      hostingProvider: 'Cloud Platform',
      developmentDuration: '8 Weeks',
      clientName: 'BuildPro Constructors (Demo)',
      clientIndustry: 'Construction & Architecture',
      developmentStatus: 'live',
    },
    seo: {
      metaTitle: 'BuildPro — Construction & Architecture Portfolio',
      metaDescription: 'Showcase website for commercial construction and architectural engineering.',
      focusKeywords: ['demo', 'construction', 'architecture', 'portfolio'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
];

export const DEMO_PRODUCTS = [
  {
    itemType: 'product',
    title: 'AquaPure — Premium Water Storage Tank',
    slug: 'demo-aquapure-premium-water-storage-tank',
    category: 'Industrial & Water Solutions',
    subcategory: 'Water Storage Systems',
    shortDescription:
      '[DEMO] Multi-layer UV-stabilized food-grade water storage tank engineered for hygienic residential and commercial storage.',
    fullDescription:
      '<h2>AquaPure Multi-Layer Storage Tank</h2><p>Engineered with virgin food-grade polyethylene, UV-shielded outer layer, and anti-microbial inner lining to keep stored water clean and odor-free across extreme climates.</p><ul><li>Multi-layer thermal & UV insulation</li><li>Leak-proof threaded inspection lid</li><li>Available in 500L to 10,000L capacities</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: true,
    order: 1,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Food-Grade Inner Layer', description: 'BPA-free virgin polymer safe for potable drinking water.', icon: 'ShieldCheck', order: 1 },
      { title: 'UV & Heat Resistant', description: 'Multi-layer wall reduces algae growth and thermal transfer.', icon: 'Sun', order: 2 },
    ],
    faqs: [
      { question: 'What capacities are available?', answer: 'Available from 500 liters up to 10,000 liters.', order: 1, isActive: true },
    ],
    technicalDetails: {
      productType: 'Water Storage Tank',
      productVersion: 'Series-IV',
      supportedPlatforms: ['Residential', 'Commercial', 'Agricultural'],
      pricingModel: 'One-time',
      price: 185,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
    },
    seo: {
      metaTitle: 'AquaPure — Premium Water Storage Tank',
      metaDescription: 'Durable UV-stabilized multi-layer water storage tank for safe potable water.',
      focusKeywords: ['demo', 'aquapure', 'water tank', 'storage'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'product',
    title: 'FlowMax — CPVC Hot and Cold Water Pipe',
    slug: 'demo-flowmax-cpvc-hot-cold-water-pipe',
    category: 'Industrial & Water Solutions',
    subcategory: 'Plumbing & Piping Systems',
    shortDescription:
      '[DEMO] High-temperature corrosion-resistant CPVC plumbing pipe designed for residential and commercial hot/cold distribution.',
    fullDescription:
      '<h2>FlowMax CPVC Piping</h2><p>Manufactured to strict dimensional tolerances for leak-free solvent-welded joints, high pressure resistance, and zero scale buildup over decades of service.</p><ul><li>Rated for continuous hot and cold water delivery</li><li>Fire-retardant and corrosion-proof material</li><li>Low thermal expansion and quiet flow</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: true,
    order: 2,
    internalVisibility: 'internal-only',
    features: [
      { title: 'High Thermal Tolerance', description: 'Handles hot water supply reliably without deformation.', icon: 'Flame', order: 1 },
      { title: 'Zero Scale & Rust', description: 'Smooth inner bore preserves water flow and pressure.', icon: 'Droplet', order: 2 },
    ],
    faqs: [
      { question: 'Are matching CPVC fittings supported?', answer: 'Yes, compatible with standard SDR-11 and SDR-13.5 CPVC fittings.', order: 1, isActive: true },
    ],
    technicalDetails: {
      productType: 'CPVC Pipe',
      productVersion: 'SDR-11',
      supportedPlatforms: ['Residential Plumbing', 'Commercial Buildings'],
      pricingModel: 'One-time',
      price: 18,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
    },
    seo: {
      metaTitle: 'FlowMax — CPVC Hot and Cold Water Pipe',
      metaDescription: 'Corrosion-free CPVC hot and cold plumbing pipe built for long-term reliability.',
      focusKeywords: ['demo', 'flowmax', 'cpvc', 'water pipe'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'product',
    title: 'EcoFlow — HDPE Water Distribution Pipe',
    slug: 'demo-ecoflow-hdpe-water-distribution-pipe',
    category: 'Industrial & Water Solutions',
    subcategory: 'Infrastructure & Irrigation',
    shortDescription:
      '[DEMO] Flexible high-density polyethylene (HDPE) distribution pipe for municipal water lines and agricultural irrigation.',
    fullDescription:
      '<h2>EcoFlow HDPE Pipeline</h2><p>Built from PE-100 grade high-density polyethylene delivering exceptional impact strength, trenchless bend flexibility, and butt-fusion joint integrity.</p><ul><li>Chemical and soil-corrosion resistance</li><li>Lightweight coils reduce jointing labor</li><li>Long service life under underground pressure</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: false,
    order: 3,
    internalVisibility: 'internal-only',
    features: [
      { title: 'PE-100 Pressure Grade', description: 'Engineered for municipal water mains and pressurized irrigation.', icon: 'Activity', order: 1 },
      { title: 'Flexible Long Coils', description: 'Follows terrain contours cleanly with fewer elbows.', icon: 'Wind', order: 2 },
    ],
    faqs: [
      { question: 'How are EcoFlow pipes joined?', answer: 'Supports both electro-fusion and butt-fusion welding.', order: 1, isActive: true },
    ],
    technicalDetails: {
      productType: 'HDPE Pipe',
      productVersion: 'PE-100',
      supportedPlatforms: ['Municipal Water', 'Agriculture'],
      pricingModel: 'One-time',
      price: 42,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
    },
    seo: {
      metaTitle: 'EcoFlow — HDPE Water Distribution Pipe',
      metaDescription: 'High-strength flexible HDPE piping for water mains and irrigation.',
      focusKeywords: ['demo', 'ecoflow', 'hdpe', 'pipeline'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'product',
    title: 'SmartDesk — Modern Office Furniture',
    slug: 'demo-smartdesk-modern-office-furniture',
    category: 'Smart Office & IoT',
    subcategory: 'Ergonomic Workstation Hardware',
    shortDescription:
      '[DEMO] Motorized sit-stand ergonomic workstation desk with memory height presets and integrated cable management.',
    fullDescription:
      '<h2>SmartDesk Pro Workstation</h2><p>Crafted for modern engineering and executive offices with dual silent lift motors, matte anti-scratch desktop surfaces, and hidden power cable trays.</p><ul><li>4 programmable height memory presets</li><li>Anti-collision sensor protection</li><li>Reinforced steel frame supporting up to 120 kg</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: false,
    order: 4,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Dual Silent Motors', description: 'Smooth height adjustment under 45 dB noise level.', icon: 'Sliders', order: 1 },
      { title: 'Integrated Cable Tray', description: 'Clean workspace routing for monitors and laptop docks.', icon: 'Layers', order: 2 },
    ],
    faqs: [
      { question: 'What is the height adjustment range?', answer: 'Adjusts smoothly from 65 cm seated to 128 cm standing.', order: 1, isActive: true },
    ],
    technicalDetails: {
      productType: 'Ergonomic Standing Desk',
      productVersion: 'Pro-2026',
      supportedPlatforms: ['Corporate Office', 'Home Studio'],
      pricingModel: 'One-time',
      price: 499,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
    },
    seo: {
      metaTitle: 'SmartDesk — Modern Office Furniture',
      metaDescription: 'Motorized ergonomic office desk with height memory presets and cable management.',
      focusKeywords: ['demo', 'smartdesk', 'office furniture', 'ergonomic'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
  {
    itemType: 'product',
    title: 'PowerGuard — Smart Home Energy Controller',
    slug: 'demo-powerguard-smart-home-energy-controller',
    category: 'Smart Office & IoT',
    subcategory: 'Energy & IoT Automation',
    shortDescription:
      '[DEMO] Wi-Fi connected smart energy controller providing circuit-level power telemetry, surge cutoff, and peak-load scheduling.',
    fullDescription:
      '<h2>PowerGuard Energy Controller</h2><p>Monitors real-time wattage, voltage stability, and appliance schedules across residential and small-business breaker panels with instant mobile and dashboard alerts.</p><ul><li>Real-time kWh usage analytics</li><li>Automated over-voltage and surge protection</li><li>Solar inverter & battery load prioritization</li></ul>',
    featuredImage: '',
    status: 'live',
    isFeatured: true,
    order: 5,
    internalVisibility: 'internal-only',
    features: [
      { title: 'Live Load Telemetry', description: 'Track per-circuit consumption and monthly energy forecasts.', icon: 'Zap', order: 1 },
      { title: 'Auto Surge Cutoff', description: 'Protects sensitive electronics during grid voltage spikes.', icon: 'Shield', order: 2 },
    ],
    faqs: [
      { question: 'Does PowerGuard integrate with solar setups?', answer: 'Yes, supports hybrid grid + solar load prioritization schedules.', order: 1, isActive: true },
    ],
    technicalDetails: {
      productType: 'Smart Energy Controller',
      productVersion: '2.1.0',
      supportedPlatforms: ['Web', 'iOS', 'Android', 'IoT Panel'],
      pricingModel: 'One-time',
      price: 149,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
    },
    seo: {
      metaTitle: 'PowerGuard — Smart Home Energy Controller',
      metaDescription: 'Intelligent IoT energy monitor, surge guard, and load scheduler.',
      focusKeywords: ['demo', 'powerguard', 'energy', 'smart home'],
      robotsIndex: false,
      robotsFollow: false,
    },
  },
];

const DEMO_CATEGORIES = [
  { name: 'Website Development', slug: 'website-development', icon: 'Code2', order: 1 },
  { name: 'E-commerce Solutions', slug: 'ecommerce-solutions', icon: 'ShoppingBag', order: 2 },
  { name: 'Custom ERP & CRM', slug: 'custom-erp-crm', icon: 'Layers', order: 4 },
  { name: 'Industrial & Water Solutions', slug: 'industrial-water-solutions', icon: 'Droplet', order: 7 },
  { name: 'Smart Office & IoT', slug: 'smart-office-iot', icon: 'Cpu', order: 8 },
];

/**
 * Safety guard ensuring demo items can NEVER be seeded into production or the main master_admin_cms database.
 */
export function assertIsolatedDevEnvironment() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('[DemoSeeder Guard] Refusing to run demo seeder when NODE_ENV=production.');
  }

  const dbName = mongoose.connection?.name || '';
  const dbHost = mongoose.connection?.host || '';
  const isLocalHost = dbHost === '127.0.0.1' || dbHost === 'localhost' || dbHost === '::1';
  const allowStagingRemote = process.env.ALLOW_STAGING_DEMO_SEED === 'true';

  if (dbName === 'master_admin_cms') {
    throw new Error(
      `[DemoSeeder Guard] Refusing to seed demo records into primary database '${dbName}'. Use an isolated dev/staging database name (e.g. master_admin_cms_dev).`
    );
  }

  if (!isLocalHost && !allowStagingRemote) {
    throw new Error(
      `[DemoSeeder Guard] Refusing to seed remote database host '${dbHost}' without ALLOW_STAGING_DEMO_SEED=true and isolated DB name.`
    );
  }
}

/**
 * Idempotently inserts the exact 5 demo projects and 5 demo products without overwriting existing records.
 */
export async function seedDemoPortfolio({ mongoUri } = {}) {
  await connectDB(mongoUri);
  assertIsolatedDevEnvironment();

  for (const cat of DEMO_CATEGORIES) {
    await PortfolioCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
  }

  let createdProjects = 0;
  let skippedProjects = 0;
  for (const proj of DEMO_PROJECTS) {
    const exists = await PortfolioItem.findOne({ slug: proj.slug }).lean();
    if (exists) {
      skippedProjects++;
    } else {
      await PortfolioItem.create(proj);
      createdProjects++;
    }
  }

  let createdProducts = 0;
  let skippedProducts = 0;
  for (const prod of DEMO_PRODUCTS) {
    const exists = await PortfolioItem.findOne({ slug: prod.slug }).lean();
    if (exists) {
      skippedProducts++;
    } else {
      await PortfolioItem.create(prod);
      createdProducts++;
    }
  }

  return {
    database: `${mongoose.connection.host}/${mongoose.connection.name}`,
    createdProjects,
    skippedProjects,
    createdProducts,
    skippedProducts,
  };
}

if (process.argv[1]?.endsWith('seedDemoPortfolio.js')) {
  seedDemoPortfolio()
    .then((summary) => {
      console.log('[DemoSeeder] Completed safely:', JSON.stringify(summary));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err.message || err);
      process.exit(1);
    });
}

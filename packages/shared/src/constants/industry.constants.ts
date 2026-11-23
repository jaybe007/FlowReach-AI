export interface MasterIndustryDefinition {
  code: string;
  name: string;
  description: string;
  icon: string;
  keywords: string[];
}

export const MASTER_INDUSTRIES: MasterIndustryDefinition[] = [
  {
    code: 'AGRICULTURE',
    name: 'Agriculture',
    description: 'Farming, agro-allied, livestock, machinery, and crop processing',
    icon: 'Wheat',
    keywords: ['farming', 'crop', 'livestock', 'poultry', 'grain', 'fertilizer', 'agritech', 'horticulture'],
  },
  {
    code: 'AUTOMOTIVE',
    name: 'Automotive',
    description: 'Auto sales, parts, repair, fleet management, and vehicle services',
    icon: 'Car',
    keywords: ['car dealership', 'auto repair', 'mechanic', 'car parts', 'fleet', 'towing', 'car wash'],
  },
  {
    code: 'CONSTRUCTION',
    name: 'Construction',
    description: 'Civil engineering, building, contracting, infrastructure, and heavy machinery',
    icon: 'HardHat',
    keywords: ['contractor', 'builder', 'civil engineering', 'renovation', 'roofing', 'scaffolding', 'plumbing'],
  },
  {
    code: 'EDUCATION',
    name: 'Education',
    description: 'Schools, colleges, e-learning platforms, vocational training, and academies',
    icon: 'GraduationCap',
    keywords: ['school', 'university', 'college', 'academy', 'tutoring', 'e-learning', 'vocational training'],
  },
  {
    code: 'ENERGY',
    name: 'Energy',
    description: 'Renewable energy, solar, oil & gas exploration, power utilities, and grid services',
    icon: 'Zap',
    keywords: ['solar', 'oil and gas', 'renewable energy', 'petroleum', 'electricity', 'power generator', 'wind power'],
  },
  {
    code: 'FINANCIAL_SERVICES',
    name: 'Financial Services',
    description: 'Banking, fintech, investment, accounting, insurance, and financial advisory',
    icon: 'DollarSign',
    keywords: ['accounting', 'audit', 'bank', 'fintech', 'insurance', 'tax advisory', 'wealth management', 'mortgage'],
  },
  {
    code: 'HEALTHCARE',
    name: 'Healthcare',
    description: 'Hospitals, pharmaceuticals, clinics, medtech, diagnostics, and dental care',
    icon: 'HeartPulse',
    keywords: ['hospital', 'clinic', 'pharmacy', 'dentist', 'laboratory', 'diagnostic', 'doctor', 'medical equipment'],
  },
  {
    code: 'HOSPITALITY',
    name: 'Hospitality',
    description: 'Hotels, resorts, event centers, catering, and guest houses',
    icon: 'Hotel',
    keywords: ['hotel', 'resort', 'motel', 'event center', 'banquet', 'catering', 'guest house', 'lodging'],
  },
  {
    code: 'INFORMATION_TECHNOLOGY',
    name: 'Information Technology',
    description: 'Software engineering, cloud hosting, cybersecurity, IT consulting, and SaaS',
    icon: 'Laptop',
    keywords: ['software', 'tech', 'software development', 'web design', 'cloud computing', 'cybersecurity', 'mobile apps', 'it support', 'ai', 'developer'],
  },
  {
    code: 'MANUFACTURING',
    name: 'Manufacturing',
    description: 'Industrial production, processing plants, assembly, and materials fabrication',
    icon: 'Factory',
    keywords: ['factory', 'plant', 'assembly', 'industrial', 'textile', 'packaging', 'machinery', 'fabrication'],
  },
  {
    code: 'MEDIA_ENTERTAINMENT',
    name: 'Media & Entertainment',
    description: 'Broadcasting, advertising agencies, gaming, cinema, press, and content production',
    icon: 'Film',
    keywords: ['advertising', 'marketing agency', 'video production', 'radio', 'broadcasting', 'studio', 'publisher'],
  },
  {
    code: 'PROFESSIONAL_SERVICES',
    name: 'Professional Services',
    description: 'Legal, business consulting, architectural design, surveying, and HR services',
    icon: 'Briefcase',
    keywords: ['law firm', 'lawyer', 'attorney', 'management consulting', 'architect', 'recruitment', 'hr agency'],
  },
  {
    code: 'REAL_ESTATE',
    name: 'Real Estate',
    description: 'Property development, estate agencies, facility management, and commercial leasing',
    icon: 'Home',
    keywords: ['real estate', 'property', 'realtor', 'property development', 'estate agent', 'facility management'],
  },
  {
    code: 'RETAIL',
    name: 'Retail',
    description: 'E-commerce, consumer goods, specialty boutiques, and department stores',
    icon: 'ShoppingBag',
    keywords: ['retail', 'shop', 'store', 'boutique', 'e-commerce', 'apparel', 'electronics store', 'furniture'],
  },
  {
    code: 'LOGISTICS_TRANSPORTATION',
    name: 'Logistics & Transportation',
    description: 'Freight forwarding, courier delivery, supply chain, shipping, and haulage',
    icon: 'Truck',
    keywords: ['logistics', 'freight', 'courier', 'shipping', 'haulage', 'cargo', 'warehousing', 'transport'],
  },
  {
    code: 'TELECOMMUNICATIONS',
    name: 'Telecommunications',
    description: 'Internet service providers, mobile network operators, fiber optics, and telecom infrastructure',
    icon: 'Radio',
    keywords: ['telecom', 'isp', 'internet provider', 'fiber optic', 'broadband', 'wireless', 'satellite'],
  },
  {
    code: 'TOURISM',
    name: 'Tourism',
    description: 'Travel agencies, safari operators, tour guides, and ticketing platforms',
    icon: 'Plane',
    keywords: ['travel agency', 'tour operator', 'safari', 'flight booking', 'vacation', 'sightseeing', 'travel agent'],
  },
  {
    code: 'WHOLESALE_DISTRIBUTION',
    name: 'Wholesale & Distribution',
    description: 'B2B distribution, bulk merchants, import/export, and commercial supply',
    icon: 'Package',
    keywords: ['wholesale', 'distributor', 'importer', 'exporter', 'b2b supply', 'bulk supplier', 'merchant'],
  },
  {
    code: 'BEAUTY_PERSONAL_CARE',
    name: 'Beauty & Personal Care',
    description: 'Cosmetics, hair salons, skincare spas, wellness, and aesthetic clinics',
    icon: 'Sparkles',
    keywords: ['salon', 'spa', 'barbershop', 'cosmetics', 'skincare', 'beauty parlour', 'wellness center', 'makeup'],
  },
  {
    code: 'FOOD_BEVERAGE',
    name: 'Food & Beverage',
    description: 'Restaurants, cafes, bakeries, food processing, bars, and food delivery',
    icon: 'Utensils',
    keywords: ['restaurant', 'cafe', 'bakery', 'bistro', 'coffee shop', 'bar', 'food delivery', 'diner', 'eatery'],
  },
];

export const SUPPORTED_COUNTRIES = [
  { code: 'NG', name: 'Nigeria', currency: 'NGN', phonePrefix: '+234', lat: 9.082, lng: 8.6753 },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', phonePrefix: '+44', lat: 55.3781, lng: -3.436 },
  { code: 'US', name: 'United States', currency: 'USD', phonePrefix: '+1', lat: 37.0902, lng: -95.7129 },
  { code: 'AU', name: 'Australia', currency: 'AUD', phonePrefix: '+61', lat: -25.2744, lng: 133.7751 },
  { code: 'CA', name: 'Canada', currency: 'CAD', phonePrefix: '+1', lat: 56.1304, lng: -106.3468 },
  { code: 'DE', name: 'Germany', currency: 'EUR', phonePrefix: '+49', lat: 51.1657, lng: 10.4515 },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', phonePrefix: '+971', lat: 23.4241, lng: 53.8478 },
  { code: 'ZA', name: 'South Africa', currency: 'ZAR', phonePrefix: '+27', lat: -30.5595, lng: 22.9375 },
];

export const PROVIDER_CODES = {
  GOOGLE_PLACES: 'google_places',
  OPENSTREETMAP: 'openstreetmap',
  MOCK_PROVIDER: 'mock_provider',
} as const;

export type ProviderCode = (typeof PROVIDER_CODES)[keyof typeof PROVIDER_CODES];

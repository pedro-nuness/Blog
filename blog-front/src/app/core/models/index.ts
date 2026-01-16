// Auth Models
export interface AuthRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

// Login Response (with 2FA support)
export type LoginStatus = 'SUCCESS' | 'TOTP_REQUIRED' | 'TOTP_SETUP_REQUIRED';

export interface LoginResponse {
  status: LoginStatus;
  // Success fields
  accessToken?: string;
  tokenType?: string;
  expiresIn?: number;
  user?: UserResponse;
  // TOTP required fields
  tempToken?: string;
  // TOTP setup fields
  setupToken?: string;
  qrCodeDataUrl?: string;
  manualEntryKey?: string;
  // Common
  email?: string;
}

export interface TotpVerifyRequest {
  code: string;
  tempToken: string;
}

export interface TotpSetupRequest {
  code: string;
  setupToken: string;
}

// User Models
export type UserRole = 'SUPER_ADMIN' | 'BLOG_ADMIN' | 'AUTHOR';

export interface UserResponse {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  active: boolean;
  assignedBlogSlugs: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  assignedBlogIds?: string[];
}

// Blog Models
export type BlogStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface BlogResponse {
  id: string;
  slug: string;
  name: string;
  baseUrl: string;
  themeConfig: Record<string, unknown>;
  status: BlogStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BlogConfigResponse {
  blogSlug: string;
  blogName: string;
  baseUrl: string;
  variables: Record<string, string>;
  themeConfig: Record<string, unknown>;
}

export interface CreateBlogRequest {
  slug: string;
  name: string;
  baseUrl: string;
}

export interface UpdateBlogRequest {
  name?: string;
  baseUrl?: string;
  status?: BlogStatus;
}

// Post Models
export type PostStatus = 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';

export interface PostResponse {
  id: string;
  blogSlug: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  status: PostStatus;
  publishedAt: string | null;
  seoMetadata: Record<string, unknown>;
  authorName: string;
  featuredImageId: string | null;
  viewCount: number;
  categories?: PostCategorySummary[];
  createdAt: string;
  updatedAt: string;
}

export interface PostCategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface PostSummaryResponse {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string;
  featuredImageId: string | null;
  authorName: string;
  categories?: string[];
  featured?: boolean;
  seoMetadata: Record<string, unknown>;
}

export interface CreatePostRequest {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  publishedAt?: string;
  seoMetadata?: Record<string, unknown>;
  featuredImageId?: string;
  categoryIds?: string[];
}

export interface UpdatePostRequest {
  title?: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  status?: PostStatus;
  publishedAt?: string;
  seoMetadata?: Record<string, unknown>;
  featuredImageId?: string;
  categoryIds?: string[];
}

// File Models
export interface FileResponse {
  fileId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
  createdAt: string;
}

// Variable Models
export type VariableScope = 'GLOBAL' | 'BLOG';

export interface VariableResponse {
  id: string;
  key: string;
  value: string;
  scope: VariableScope;
  blogId: string | null;
  blogSlug: string | null;
  description: string;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VariableRequest {
  id?: string;
  key: string;
  value: string;
  scope?: VariableScope;
  blogId?: string;
  description?: string;
}

// Page Response
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

// Store Models
export interface StoreResponse {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  baseUrl: string | null;
  color: string | null;
  active: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStoreRequest {
  slug: string;
  name: string;
  logoUrl?: string;
  baseUrl?: string;
  color?: string;
  active?: boolean;
  displayOrder?: number;
}

export interface UpdateStoreRequest {
  slug?: string;
  name?: string;
  logoUrl?: string;
  baseUrl?: string;
  color?: string;
  active?: boolean;
  displayOrder?: number;
}

// Product Link Models
export interface ProductLinkResponse {
  id: string;
  productId: string;
  store: StoreResponse;
  affiliateUrl: string;
  price: number | null;
  originalPrice: number | null;
  currency: string | null;
  active: boolean;
  isBestPrice: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductLinkRequest {
  storeId: string;
  affiliateUrl: string;
  price?: number;
  originalPrice?: number;
  currency?: string;
  active?: boolean;
  isBestPrice?: boolean;
}

export interface UpdateProductLinkRequest {
  storeId?: string;
  affiliateUrl?: string;
  price?: number;
  originalPrice?: number;
  currency?: string;
  active?: boolean;
  isBestPrice?: boolean;
}

// Product Models
export interface ProductCategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface ProductResponse {
  id: string;
  blogSlug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  imageId: string | null;
  brand: string | null;
  rating: number | null;
  reviewCount: number | null;
  attributes: Record<string, unknown>;
  active: boolean;
  links: ProductLinkResponse[];
  categories: ProductCategorySummary[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  imageUrl?: string;
  imageId?: string;
  brand?: string;
  categoryIds?: string[];
  rating?: number;
  reviewCount?: number;
  attributes?: Record<string, unknown>;
  links?: CreateProductLinkRequest[];
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  imageUrl?: string;
  imageId?: string;
  brand?: string;
  categoryIds?: string[];
  rating?: number;
  reviewCount?: number;
  attributes?: Record<string, unknown>;
  active?: boolean;
  removeImage?: boolean;
}

export interface PostProductResponse {
  id: string;
  productId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  imageId: string | null;
  brand: string | null;
  rating: number | null;
  reviewCount: number | null;
  position: number;
  featured: boolean;
  customTitle: string | null;
  customDescription: string | null;
  links: ProductLinkResponse[];
  createdAt: string;
}

export interface AddProductToPostRequest {
  productId: string;
  position?: number;
  featured?: boolean;
  customTitle?: string;
  customDescription?: string;
}

// Error Response
export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

// Analytics Request
export interface AnalyticsEventRequest {
  blogSlug: string;
  postSlug?: string;
  eventType: 'pageview' | 'click' | 'scroll' | 'time_on_page';
  referrer?: string;
  utmParams?: Record<string, string>;
  timeOnPage?: number;
  scrollPercentage?: number;
}

// Stats Models
export interface BlogStatsResponse {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalProducts: number;
  activeProducts: number;
  totalPageViews: number;
  totalUniqueVisitors: number;
  totalLinkClicks: number;
  avgTimeOnPage: number;
  topPosts: TopPostResponse[];
  topProducts: TopProductResponse[];
  dailyStats: DailyStatsResponse[];
}

export interface TopPostResponse {
  slug: string;
  title: string;
  views: number;
  uniqueVisitors: number;
  blogSlug?: string;
  postSlug?: string;
}

export interface TopProductResponse {
  productId: string;
  name: string;
  clicks: number;
  blogSlug?: string;
}

export interface DailyStatsResponse {
  date: string;
  pageViews: number;
  uniqueVisitors: number;
  linkClicks: number;
}

export interface BlogSummaryStats {
  slug: string;
  name: string;
  posts: number;
  products: number;
  pageViews: number;
  linkClicks: number;
}

export interface DashboardStatsResponse {
  totalBlogs: number;
  totalPosts: number;
  publishedPosts: number;
  totalProducts: number;
  activeProducts: number;
  totalPageViews: number;
  totalUniqueVisitors: number;
  totalLinkClicks: number;
  avgTimeOnPage: number;
  blogStats: BlogSummaryStats[];
  topPosts: TopPostResponse[];
  topProducts: TopProductResponse[];
  dailyStats: DailyStatsResponse[];
}

// Category Models
export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  imageId: string | null;
  imageUrl: string | null;
  displayOrder: number;
  active: boolean;
  featured: boolean;
  forPosts: boolean;
  forProducts: boolean;
  postCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  imageId?: string;
  displayOrder?: number;
  active?: boolean;
  featured?: boolean;
  forPosts?: boolean;
  forProducts?: boolean;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  imageId?: string;
  displayOrder?: number;
  active?: boolean;
  featured?: boolean;
  forPosts?: boolean;
  forProducts?: boolean;
}

// Contact Models
export interface ContactMessageRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactMessageResponse {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  ipAddress: string | null;
  adminNotes: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

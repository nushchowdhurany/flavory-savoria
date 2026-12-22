export enum OrderStatus {
  ORDER_PLACED = 'Order Placed',
  CONFIRMED = 'Confirmed',
  PREPARING = 'Preparing',
  READY_FOR_PICKUP = 'Ready for Pickup',
  OUT_FOR_DELIVERY = 'Out for Delivery',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled',
}

export enum ReservationStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  SEATED = 'Seated',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export interface SavedAddress {
  id: string;
  label: string;
  street: string;
  city: string;
  instructions?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  addresses?: SavedAddress[];
  wishlist?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image: string;
  itemCount?: number;
  displayOrder?: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductVariation {
  id: string;
  name: string;
  additionalPrice: number;
  image?: string;
  available: boolean;
  sku: string;
}

export interface CustomizationOption {
  id: string;
  label: string;
  additionalPrice: number;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  type: 'single' | 'multiple';
  required?: boolean;
  options: CustomizationOption[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  categoryId: string;
  categoryName: string;
  images: string[];
  price: number;
  discountPrice?: number | null;
  variations?: ProductVariation[];
  customizationGroups?: CustomizationGroup[];
  ingredients?: string[];
  allergens?: string[];
  preparationTime?: number;
  stock?: number;
  available: boolean;
  published: boolean;
  featured?: boolean;
  bestseller?: boolean;
  chefsSpecial?: boolean;
  vegetarian?: boolean;
  spicy?: boolean;
  rating?: number;
  reviewCount?: number;
  popularity?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface SelectedCustomization {
  groupId: string;
  groupTitle: string;
  optionId: string;
  label: string;
  additionalPrice: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  basePrice: number;
  selectedVariation?: ProductVariation | null;
  selectedCustomizations: SelectedCustomization[];
  specialInstructions?: string;
  quantity: number;
  unitPrice: number;
  additionalPrice: number;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  additionalPrice: number;
  variationName?: string;
  variationSku?: string;
  customizations: string[];
  specialInstructions?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerDetails: {
    fullName: string;
    email: string;
    phone: string;
  };
  items: OrderLineItem[];
  orderType: 'delivery' | 'pickup';
  deliveryAddress?: {
    street: string;
    city: string;
    instructions?: string;
  };
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: 'cod' | 'pickup_cash' | 'bkash' | 'sslcommerz' | 'card';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  paymentReference?: string;
  orderStatus: OrderStatus;
  estimatedPrepMinutes?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderNumber: string;
  orderStatus: OrderStatus;
  orderType: 'delivery' | 'pickup';
  estimatedPrepMinutes: number;
  itemCount: number;
  total: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Reservation {
  id: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  reservationDate: string;
  reservationTime: string;
  guestCount: number;
  specialRequests?: string;
  reservationStatus: ReservationStatus;
  tableNumber?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReservationSlot {
  date: string;
  timeSlot: string;
  bookedGuests: number;
  maxCapacity: number;
  blocked: boolean;
  updatedAt?: unknown;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount?: number;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Archived';
  createdAt?: unknown;
}

export interface RestaurantSettings {
  restaurantName: string;
  tagline?: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  tableCapacityPerSlot: number;
  availableTimeSlots: string[];
  updatedAt?: unknown;
}

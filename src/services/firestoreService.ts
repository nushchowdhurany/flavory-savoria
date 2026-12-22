import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase/config';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_COUPONS, SEED_PRODUCTS } from '../data/seedData';
import type {
  Category,
  ContactMessage,
  Coupon,
  Order,
  OrderStatus,
  OrderTracking,
  Product,
  ProductReview,
  Reservation,
  ReservationSlot,
  ReservationStatus,
  RestaurantSettings,
  UserProfile,
} from '../types/restaurant';

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

export async function seedInitialCatalogIfEmpty(): Promise<void> {
  try {
    const catSnap = await getDocs(collection(db, 'categories'));
    if (catSnap.empty) {
      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of SEED_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const coupon of SEED_COUPONS) {
        batch.set(doc(db, 'coupons', coupon.code), {
          ...coupon,
          createdAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'settings', 'restaurant'), {
        ...DEFAULT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      const prodSnap = await getDocs(collection(db, 'products'));
      const existingById = new Map(prodSnap.docs.map((d) => [d.id, d.data() as Product]));
      const fixedIds = new Set([
        'prod-wild-mushroom-pizza',
        'prod-prosciutto-fig-pizza',
        'prod-crispy-chicken-brioche',
        'prod-crispy-calamari',
        'prod-tuscan-half-chicken',
      ]);
      const toWrite = SEED_PRODUCTS.filter((p) => {
        if (prodSnap.size <= 35 && !existingById.has(p.id)) return true;
        if (fixedIds.has(p.id) && existingById.has(p.id)) {
          const cur = existingById.get(p.id);
          return cur?.images?.[0] !== p.images[0];
        }
        return false;
      });
      if (toWrite.length > 0) {
        const prodBatch = writeBatch(db);
        for (const prod of toWrite) {
          const existingDoc = existingById.get(prod.id);
          prodBatch.set(doc(db, 'products', prod.id), {
            ...prod,
            createdAt: existingDoc && 'createdAt' in existingDoc ? (existingDoc as { createdAt: unknown }).createdAt : serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await prodBatch.commit();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialCatalogIfEmpty');
  }
}

export async function fetchPublicCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchPublicProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('published', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  try {
    const snap = await getDocs(collection(db, 'products'));
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchRestaurantSettings(): Promise<RestaurantSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'restaurant'));
    if (!snap.exists()) return null;
    return snap.data() as RestaurantSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/restaurant');
  }
}

export async function upsertRestaurantSettings(settings: RestaurantSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'restaurant'), {
      restaurantName: settings.restaurantName.slice(0, 100),
      tagline: (settings.tagline || '').slice(0, 200),
      address: settings.address.slice(0, 240),
      phone: settings.phone.slice(0, 40),
      email: settings.email.slice(0, 180),
      openingHours: settings.openingHours.slice(0, 200),
      deliveryFee: Number(settings.deliveryFee),
      freeDeliveryThreshold: Number(settings.freeDeliveryThreshold),
      tableCapacityPerSlot: Math.max(1, Math.round(Number(settings.tableCapacityPerSlot))),
      availableTimeSlots: settings.availableTimeSlots.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/restaurant');
  }
}

export async function saveProduct(product: Product, isNew: boolean): Promise<void> {
  try {
    const cleanId = sanitizeId(product.id);
    const refDoc = doc(db, 'products', cleanId);
    const payload: Record<string, unknown> = {
      id: cleanId,
      name: product.name.trim().slice(0, 120),
      slug: product.slug.trim().slice(0, 120),
      description: (product.description || '').trim().slice(0, 1000),
      shortDescription: (product.shortDescription || '').trim().slice(0, 240),
      categoryId: product.categoryId.slice(0, 64),
      categoryName: (product.categoryName || '').slice(0, 80),
      images: product.images.slice(0, 8),
      price: Number(product.price),
      discountPrice: product.discountPrice !== undefined && product.discountPrice !== null ? Number(product.discountPrice) : null,
      variations: (product.variations || []).slice(0, 10),
      customizationGroups: (product.customizationGroups || []).slice(0, 6),
      ingredients: (product.ingredients || []).slice(0, 25),
      allergens: (product.allergens || []).slice(0, 15),
      preparationTime: Math.max(1, Math.round(Number(product.preparationTime || 15))),
      stock: Math.max(0, Math.round(Number(product.stock ?? 20))),
      available: Boolean(product.available),
      published: Boolean(product.published),
      featured: Boolean(product.featured),
      bestseller: Boolean(product.bestseller),
      chefsSpecial: Boolean(product.chefsSpecial),
      vegetarian: Boolean(product.vegetarian),
      spicy: Boolean(product.spicy),
      rating: Number(product.rating ?? 4.8),
      reviewCount: Math.max(0, Math.round(Number(product.reviewCount ?? 0))),
      popularity: Math.max(0, Math.round(Number(product.popularity ?? 50))),
      updatedAt: serverTimestamp(),
    };

    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(refDoc, payload);
    } else {
      const existingSnap = await getDoc(refDoc);
      payload.createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
      await setDoc(refDoc, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function deleteProductById(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', sanitizeId(productId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveCategory(category: Category, isNew: boolean): Promise<void> {
  try {
    const cleanId = sanitizeId(category.id);
    const refDoc = doc(db, 'categories', cleanId);
    const payload: Record<string, unknown> = {
      id: cleanId,
      name: category.name.trim().slice(0, 80),
      slug: category.slug.trim().slice(0, 80),
      description: (category.description || '').trim().slice(0, 400),
      image: category.image.slice(0, 500),
      itemCount: Math.max(0, Math.round(Number(category.itemCount ?? 0))),
      displayOrder: Math.max(0, Math.round(Number(category.displayOrder ?? 1))),
      active: Boolean(category.active),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      payload.createdAt = serverTimestamp();
    } else {
      const existingSnap = await getDoc(refDoc);
      payload.createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
    }
    await setDoc(refDoc, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${category.id}`);
  }
}

export async function deleteCategoryById(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', sanitizeId(categoryId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function uploadProductImage(file: File): Promise<string> {
  try {
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(storage, `products/${safeName}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  } catch {
    // Fallback if Firebase Storage bucket rules aren't provisioned in preview: convert small image to data URL
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.length <= 490) {
          resolve(reader.result);
        } else {
          reject(new Error('Storage upload unavailable and file exceeds inline URL size. Please enter an image URL.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }
}

export async function validateCouponCode(code: string, subtotal: number): Promise<Coupon> {
  const cleanCode = sanitizeId(code.trim().toUpperCase());
  try {
    const snap = await getDoc(doc(db, 'coupons', cleanCode));
    let coupon: Coupon | undefined;
    if (snap.exists()) {
      coupon = snap.data() as Coupon;
    } else {
      coupon = SEED_COUPONS.find((c) => c.code === cleanCode);
    }

    if (!coupon || !coupon.active) {
      throw new Error('Coupon code is invalid or inactive.');
    }
    if (coupon.expiryDate < new Date().toISOString().slice(0, 10)) {
      throw new Error('This coupon has expired.');
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new Error('This coupon has reached its usage limit.');
    }
    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      throw new Error(`Minimum order of $${coupon.minOrderAmount.toFixed(2)} required for this coupon.`);
    }
    return coupon;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `coupons/${cleanCode}`);
  }
}

export async function createOrderAtomic(orderInput: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
  const cleanOrderNumber = sanitizeId(orderInput.orderNumber);
  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', cleanOrderNumber);
  const trackingRef = doc(db, 'order_tracking', cleanOrderNumber);

  const orderDoc = {
    id: cleanOrderNumber,
    orderNumber: cleanOrderNumber,
    userId: orderInput.userId,
    customerDetails: {
      fullName: orderInput.customerDetails.fullName.trim().slice(0, 120),
      email: orderInput.customerDetails.email.trim().slice(0, 180),
      phone: orderInput.customerDetails.phone.trim().slice(0, 32),
    },
    items: orderInput.items.slice(0, 40),
    orderType: orderInput.orderType,
    deliveryAddress: orderInput.deliveryAddress || { street: 'Pickup at Restaurant', city: 'NY', instructions: '' },
    subtotal: Number(orderInput.subtotal.toFixed(2)),
    deliveryFee: Number(orderInput.deliveryFee.toFixed(2)),
    discount: Number(orderInput.discount.toFixed(2)),
    couponCode: (orderInput.couponCode || '').slice(0, 32),
    total: Number(orderInput.total.toFixed(2)),
    paymentMethod: orderInput.paymentMethod,
    paymentStatus: orderInput.paymentStatus,
    paymentReference: (orderInput.paymentReference || '').slice(0, 120),
    orderStatus: orderInput.orderStatus,
    estimatedPrepMinutes: Math.max(5, Math.min(240, orderInput.estimatedPrepMinutes || 30)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const totalItems = orderInput.items.reduce((acc, item) => acc + item.quantity, 0);
  const trackingDoc = {
    orderNumber: cleanOrderNumber,
    orderStatus: orderInput.orderStatus,
    orderType: orderInput.orderType,
    estimatedPrepMinutes: orderDoc.estimatedPrepMinutes,
    itemCount: Math.max(1, totalItems),
    total: orderDoc.total,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(orderRef, orderDoc);
  batch.set(trackingRef, trackingDoc);

  try {
    await batch.commit();
    return {
      ...orderDoc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${cleanOrderNumber}`);
  }
}

export async function lookupOrderTracking(orderNumber: string): Promise<OrderTracking | null> {
  const cleanCode = sanitizeId(orderNumber.trim().toUpperCase());
  if (!cleanCode) return null;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', cleanCode));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `order_tracking/${cleanCode}`);
  }
}

export async function updateOrderStatusAdmin(orderId: string, newStatus: OrderStatus): Promise<void> {
  const cleanId = sanitizeId(orderId);
  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', cleanId);
  const trackingRef = doc(db, 'order_tracking', cleanId);
  batch.update(orderRef, {
    orderStatus: newStatus,
    updatedAt: serverTimestamp(),
  });
  const trackSnap = await getDoc(trackingRef);
  if (trackSnap.exists()) {
    batch.update(trackingRef, {
      orderStatus: newStatus,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${cleanId}`);
  }
}

export function subscribeCustomerOrders(
  userId: string,
  onData: (orders: Order[]) => void
): () => void {
  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Order);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
  );
}

export function subscribeAllOrdersAdmin(onData: (orders: Order[]) => void): () => void {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Order));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'orders')
  );
}

export function buildSlotId(date: string, timeSlot: string): string {
  return sanitizeId(`${date}_${timeSlot.replace(/[:\s]/g, '-')}`);
}

export async function fetchReservationSlotsForDate(date: string): Promise<Record<string, ReservationSlot>> {
  try {
    const q = query(collection(db, 'reservation_slots'), where('date', '==', date));
    const snap = await getDocs(q);
    const map: Record<string, ReservationSlot> = {};
    snap.docs.forEach((d) => {
      const slot = d.data() as ReservationSlot;
      map[slot.timeSlot] = slot;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservation_slots');
  }
}

export async function createReservationWithAvailabilityCheck(
  input: Omit<Reservation, 'id' | 'reservationStatus' | 'createdAt' | 'updatedAt'>,
  maxCapacity: number
): Promise<Reservation> {
  const slotId = buildSlotId(input.reservationDate, input.reservationTime);
  const slotRef = doc(db, 'reservation_slots', slotId);
  const resId = sanitizeId(`RES-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  const resRef = doc(db, 'reservations', resId);

  try {
    const slotSnap = await getDoc(slotRef);
    const currentSlot = slotSnap.exists() ? (slotSnap.data() as ReservationSlot) : null;
    if (currentSlot?.blocked) {
      throw new Error('This time slot has been closed by the restaurant.');
    }
    const existingGuests = currentSlot?.bookedGuests ?? 0;
    const cap = currentSlot?.maxCapacity ?? maxCapacity;
    if (existingGuests + input.guestCount > cap) {
      throw new Error(
        `Not enough seating available for ${input.guestCount} guests at ${input.reservationTime}. Remaining capacity: ${Math.max(0, cap - existingGuests)}.`
      );
    }

    const batch = writeBatch(db);
    const reservationDoc = {
      id: resId,
      userId: input.userId || 'guest',
      customerName: input.customerName.trim().slice(0, 120),
      email: input.email.trim().slice(0, 180),
      phone: input.phone.trim().slice(0, 32),
      reservationDate: input.reservationDate,
      reservationTime: input.reservationTime,
      guestCount: Math.max(1, Math.min(24, input.guestCount)),
      specialRequests: (input.specialRequests || '').trim().slice(0, 500),
      reservationStatus: 'Pending' as ReservationStatus,
      tableNumber: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (currentSlot) {
      batch.update(slotRef, {
        bookedGuests: existingGuests + input.guestCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(slotRef, {
        date: input.reservationDate,
        timeSlot: input.reservationTime,
        bookedGuests: input.guestCount,
        maxCapacity: cap,
        blocked: false,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(resRef, reservationDoc);
    await batch.commit();

    return {
      ...reservationDoc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `reservations/${resId}`);
  }
}

export async function updateReservationAdmin(
  reservationId: string,
  status: ReservationStatus,
  tableNumber?: string
): Promise<void> {
  const cleanId = sanitizeId(reservationId);
  try {
    await updateDoc(doc(db, 'reservations', cleanId), {
      reservationStatus: status,
      ...(tableNumber !== undefined ? { tableNumber: tableNumber.slice(0, 20) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reservations/${cleanId}`);
  }
}

export async function toggleReservationSlotBlockAdmin(
  date: string,
  timeSlot: string,
  blocked: boolean,
  maxCapacity: number
): Promise<void> {
  const slotId = buildSlotId(date, timeSlot);
  const slotRef = doc(db, 'reservation_slots', slotId);
  try {
    const snap = await getDoc(slotRef);
    if (snap.exists()) {
      await updateDoc(slotRef, { blocked, maxCapacity, updatedAt: serverTimestamp() });
    } else {
      await setDoc(slotRef, {
        date,
        timeSlot,
        bookedGuests: 0,
        maxCapacity,
        blocked,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reservation_slots/${slotId}`);
  }
}

export function subscribeCustomerReservations(
  userId: string,
  onData: (items: Reservation[]) => void
): () => void {
  const q = query(collection(db, 'reservations'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as Reservation)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'reservations')
  );
}

export function subscribeAllReservationsAdmin(onData: (items: Reservation[]) => void): () => void {
  const q = query(collection(db, 'reservations'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as Reservation)),
    (error) => handleFirestoreError(error, OperationType.LIST, 'reservations')
  );
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 180);
  const subId = sanitizeId(cleanEmail.replace(/[@.]/g, '_'));
  try {
    await setDoc(doc(db, 'newsletter', subId), {
      email: cleanEmail,
      subscribedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `newsletter/${subId}`);
  }
}

export async function submitContactMessage(msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>): Promise<void> {
  const id = sanitizeId(`MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      id,
      name: msg.name.trim().slice(0, 120),
      email: msg.email.trim().slice(0, 180),
      phone: (msg.phone || '').trim().slice(0, 32),
      subject: msg.subject.trim().slice(0, 160),
      message: msg.message.trim().slice(0, 1500),
      status: 'New',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contact_messages/${id}`);
  }
}

export async function fetchCouponsAdmin(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(collection(db, 'coupons'));
    return snap.docs.map((d) => d.data() as Coupon);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function saveCouponAdmin(coupon: Coupon): Promise<void> {
  const cleanCode = sanitizeId(coupon.code.trim().toUpperCase());
  try {
    await setDoc(doc(db, 'coupons', cleanCode), {
      code: cleanCode,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minOrderAmount: Number(coupon.minOrderAmount ?? 0),
      expiryDate: coupon.expiryDate,
      usageLimit: Math.max(1, Math.round(Number(coupon.usageLimit))),
      usedCount: Math.max(0, Math.round(Number(coupon.usedCount ?? 0))),
      active: Boolean(coupon.active),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${cleanCode}`);
  }
}

export async function deleteCouponAdmin(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', sanitizeId(code)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${code}`);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchNewsletterAdmin(): Promise<{ email: string; subscribedAt?: unknown }[]> {
  try {
    const snap = await getDocs(collection(db, 'newsletter'));
    return snap.docs.map((d) => d.data() as { email: string; subscribedAt?: unknown });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletter');
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  const cleanPid = sanitizeId(productId);
  try {
    const q = query(collection(db, 'products', cleanPid, 'reviews'), where('productId', '==', cleanPid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductReview);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `products/${cleanPid}/reviews`);
  }
}

export async function submitProductReview(
  productId: string,
  review: Omit<ProductReview, 'id' | 'productId' | 'createdAt'>
): Promise<ProductReview> {
  const cleanPid = sanitizeId(productId);
  const id = sanitizeId(`REV-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const docData = {
    id,
    productId: cleanPid,
    userId: review.userId,
    authorName: review.authorName.trim().slice(0, 100),
    rating: Math.max(1, Math.min(5, Math.round(review.rating))),
    comment: review.comment.trim().slice(0, 800),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'products', cleanPid, 'reviews', id), docData);
    return { ...docData, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${cleanPid}/reviews/${id}`);
  }
}

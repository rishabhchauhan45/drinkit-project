export interface SavedDeliveryAddress {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  pincode: string;
  landmark?: string;
  isDefault: boolean;
}

export const ADDRESSES_STORAGE_KEY = 'drinkit_addresses';
export const LOCATION_STORAGE_KEY = 'drinkit_location';

export function formatFullAddress(addr: SavedDeliveryAddress): string {
  const parts = [addr.street, addr.landmark, addr.city].filter(Boolean);
  return addr.pincode ? `${parts.join(', ')} - ${addr.pincode}` : parts.join(', ');
}

export function formatNavbarLocation(addr: SavedDeliveryAddress): string {
  const shortStreet = addr.street.split(',')[0]?.trim() || addr.city;
  return `${addr.label}: ${shortStreet}${addr.city ? `, ${addr.city}` : ''}`;
}

export function loadSavedAddresses(user?: { name?: string; phone?: string; addresses?: any[] } | null): SavedDeliveryAddress[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = localStorage.getItem(ADDRESSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage
  }

  if (user?.addresses && Array.isArray(user.addresses) && user.addresses.length > 0) {
    const seeded: SavedDeliveryAddress[] = user.addresses.map((a: any, idx: number) => ({
      id: a.id || a._id || `addr-${idx}`,
      label: (a.label as 'Home' | 'Work' | 'Other') || (idx === 0 ? 'Home' : 'Other'),
      recipientName: a.recipientName || user?.name || 'DrinkIt Member',
      phone: a.phone || user?.phone || '+91 98765 43210',
      street: a.street || a.address || '123, Tech Park, Cyber City',
      city: a.city || 'Bengaluru',
      pincode: a.pincode || '560001',
      landmark: a.landmark || '',
      isDefault: Boolean(a.isDefault ?? idx === 0),
    }));
    saveAddresses(seeded);
    return seeded;
  }

  const fallback: SavedDeliveryAddress[] = [
    {
      id: 'default-home',
      label: 'Home',
      recipientName: user?.name || 'DrinkIt Member',
      phone: user?.phone || '+91 98765 43210',
      street: '123, Tech Park, Cyber City',
      city: 'Bengaluru',
      pincode: '560001',
      landmark: 'Near Metro Gate 2',
      isDefault: true,
    },
  ];
  saveAddresses(fallback);
  return fallback;
}

export function saveAddresses(addresses: SavedDeliveryAddress[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(addresses));
    const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
    if (defaultAddr) {
      localStorage.setItem(LOCATION_STORAGE_KEY, formatNavbarLocation(defaultAddr));
      window.dispatchEvent(new Event('drinkit:location-updated'));
    }
  } catch {
    // ignore storage quota errors
  }
}

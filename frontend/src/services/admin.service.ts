import api from '@/lib/api';
import type { ApiResponse } from '@/types';

export interface DashboardStats {
  metrics: {
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    deliveredOrders: number;
    totalRevenue: number;
    activeUsers: number;
  };
  recentOrders: Array<{
    id: string;
    customer: string;
    amount: number;
    status: string;
    time: string;
  }>;
}

export interface AdminOrder {
  id: string;
  userId: string;
  user: { name: string; email: string; phone: string; };
  products: any;
  totalAmount: number;
  deliveryFee?: number;
  tax?: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'USER' | 'ADMIN' | 'DELIVERY_PARTNER';
  age: number;
  isVerified: boolean;
  aadhaarLast4?: string;
  kycMethod?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
  deliveryProfile?: {
    isOnline: boolean;
    vehicleType: string;
    vehicleNumber: string;
  } | null;
}

export interface InventoryItem {
  _id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  stockStatus: string;
}

export interface StatePolicy {
  id: string;
  stateCode: string;
  stateName: string;
  minDrinkingAge: number;
  openHour: number;
  closeHour: number;
  isDeliveryAllowed: boolean;
  dryDays?: DryDay[];
  createdAt: string;
  updatedAt: string;
}

export interface DryDay {
  id: string;
  date: string;
  stateCode?: string | null;
  reason: string;
}

export interface AnalyticsData {
  kpi: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    cancellationRate: number;
  };
  revenueTimeSeries: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  categorySales: Array<{
    name: string;
    value: number;
  }>;
  lowStockAlerts: Array<{
    id: string;
    name: string;
    category: string;
    brand: string;
    price: number;
    stock: number;
    image: string;
  }>;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  details: any;
  createdAt: string;
}

export const adminService = {
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await api.get<ApiResponse<DashboardStats>>('/admin/dashboard');
    return response.data.data;
  },

  async getOrders(params?: any): Promise<{ data: AdminOrder[], total: number, page: number }> {
    const response = await api.get('/admin/orders', { params });
    return response.data;
  },

  async getInventory(params?: any): Promise<{ data: InventoryItem[], total: number, page: number }> {
    const response = await api.get('/admin/inventory', { params });
    return response.data;
  },

  async updateInventoryStock(productId: string, stock: number): Promise<InventoryItem> {
    const response = await api.put(`/admin/inventory/${productId}`, { stock });
    return response.data.data;
  },
  
  async updateOrderStatus(orderId: string, status: string): Promise<any> {
    const response = await api.put(`/orders/${orderId}/status`, { status });
    return response.data.data;
  },

  async getDeliveryPartners(): Promise<any[]> {
    const response = await api.get('/admin/delivery-partners');
    return response.data.data;
  },

  async assignDeliveryPartner(orderId: string, partnerId: string): Promise<any> {
    const response = await api.post(`/admin/orders/${orderId}/assign`, { partnerId });
    return response.data.data;
  },

  async seedAiData(): Promise<{ productsSeeded: number, ordersSeeded: number }> {
    const response = await api.post('/admin/seed-ai-data');
    return response.data.data;
  },

  // --- State Excise Compliance ---
  async getStatePolicies(): Promise<StatePolicy[]> {
    const response = await api.get<ApiResponse<StatePolicy[]>>('/admin/compliance/policies');
    return response.data.data;
  },

  async updateStatePolicy(id: string, data: Partial<StatePolicy>): Promise<StatePolicy> {
    const response = await api.patch<ApiResponse<StatePolicy>>(`/admin/compliance/policies/${id}`, data);
    return response.data.data;
  },

  async getDryDays(): Promise<DryDay[]> {
    const response = await api.get<ApiResponse<DryDay[]>>('/admin/compliance/dry-days');
    return response.data.data;
  },

  async createDryDay(data: { date: string; reason: string; stateCode?: string | null }): Promise<DryDay> {
    const response = await api.post<ApiResponse<DryDay>>('/admin/compliance/dry-days', data);
    return response.data.data;
  },

  async deleteDryDay(id: string): Promise<void> {
    await api.delete(`/admin/compliance/dry-days/${id}`);
  },

  async getAuditLogs(params?: any): Promise<{ data: AuditLog[], pagination: { total: number, page: number, limit: number, totalPages: number } }> {
    const response = await api.get('/admin/audit-logs', { params });
    return response.data;
  },

  async getAnalytics(range: '7d' | '30d' = '7d'): Promise<AnalyticsData> {
    const response = await api.get<ApiResponse<AnalyticsData>>('/admin/analytics', {
      params: { range }
    });
    return response.data.data;
  },

  async getAllUsers(params?: { search?: string; role?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: AdminUser[]; pagination: { total: number; page: number; pages: number } }> {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  async toggleUserVerification(userId: string, isVerified?: boolean): Promise<AdminUser> {
    const response = await api.patch<ApiResponse<AdminUser>>(`/admin/users/${userId}/verify`, { isVerified });
    return response.data.data;
  }
};

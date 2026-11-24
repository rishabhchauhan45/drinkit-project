import api from '@/lib/api';
import type { ApiResponse, Order, CreateOrderRequest } from '@/types';

export const orderService = {
  async previewOrder(data: any): Promise<any> {
    const response = await api.post<ApiResponse<any>>('/orders/preview', data);
    return response.data.data;
  },

  async createOrder(data: CreateOrderRequest): Promise<Order> {
    const response = await api.post<ApiResponse<Order>>('/orders', data);
    return response.data.data;
  },

  async getOrderById(id: string): Promise<Order> {
    const response = await api.get<ApiResponse<Order>>(`/orders/${id}`);
    return response.data.data;
  },

  async getUserOrders(userId: string): Promise<Order[]> {
    const response = await api.get<ApiResponse<Order[]>>(`/orders/user/${userId}`);
    return response.data.data;
  },

  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const response = await api.put<ApiResponse<Order>>(`/orders/${id}/status`, { status });
    return response.data.data;
  },

  async downloadInvoice(orderId: string): Promise<void> {
    const response = await api.get(`/orders/${orderId}/invoice`, {
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DrinkIt-Invoice-${orderId.slice(-6).toUpperCase()}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
};
